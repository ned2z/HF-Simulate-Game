import {
  calculateBlackScholes,
  getStrikeSkewedVol,
} from "./black-scholes";
import { COMMODITIES, COMMODITY_ORDER } from "./commodities";
import {
  CommodityCode,
  HedgeFundMetrics,
  MarketSystemState,
  OptionPosition,
  PortfolioGreeksSummary,
  PortfolioState,
} from "./types";

export function evaluateOptionMark(
  opt: OptionPosition,
  market: MarketSystemState,
  currentDay: number
) {
  const feed = market.feeds[opt.asset];
  const dte = Math.max(0, opt.expiryDay - currentDay);
  const skewedIv = getStrikeSkewedVol(
    feed.impliedVol,
    feed.spotPrice,
    opt.strike
  );
  const bs = calculateBlackScholes(
    feed.spotPrice,
    opt.strike,
    dte,
    skewedIv,
    market.riskFreeRate,
    opt.right
  );

  const dir = opt.side === "LONG" ? 1 : -1;
  const markPrice = bs.fairPrice;
  const unrealizedPnl = dir * (markPrice - opt.entryPremium) * opt.quantity;
  // Equity value held inside this option record (for LONG: mark value; for SHORT: locked collateral minus buyback liability)
  const netPositionEquity =
    opt.side === "LONG"
      ? markPrice * opt.quantity
      : opt.collateralLockedUsd - markPrice * opt.quantity;

  return {
    dte,
    markPrice,
    unrealizedPnl,
    netPositionEquity,
    delta: dir * bs.delta * opt.quantity,
    gamma: dir * bs.gamma * opt.quantity,
    theta: dir * bs.theta * opt.quantity,
    vega: dir * bs.vega * opt.quantity,
  };
}

export function calculateHedgeFundMetrics(params: {
  cashUsd: number;
  initialCapital: number;
  highWaterMark: number;
  recordedMaxDrawdownPct: number;
  currentDay: number;
  market: MarketSystemState;
  portfolio: PortfolioState;
}): HedgeFundMetrics {
  const {
    cashUsd,
    initialCapital,
    highWaterMark,
    recordedMaxDrawdownPct,
    currentDay,
    market,
    portfolio,
  } = params;

  let spotMarketValue = 0;
  let unrealizedSpotPnl = 0;
  let perpNetEquity = 0;
  let unrealizedPerpPnl = 0;
  let lockedMarginUsd = 0;
  let optionNetEquity = 0;
  let unrealizedOptionPnl = 0;

  const byAssetDeltaUnits: Partial<Record<CommodityCode, number>> = {};
  let netDeltaUsd = 0;
  let totalGamma = 0;
  let totalThetaPerDayUsd = 0;
  let totalVegaPerVolPtUsd = 0;

  // 1. Spot Positions
  for (const sp of portfolio.spots) {
    const spotPx = market.feeds[sp.asset].spotPrice;
    const mktVal = sp.quantity * spotPx;
    spotMarketValue += mktVal;
    unrealizedSpotPnl += (spotPx - sp.avgEntryPrice) * sp.quantity;

    byAssetDeltaUnits[sp.asset] = (byAssetDeltaUnits[sp.asset] ?? 0) + sp.quantity;
    netDeltaUsd += mktVal;
  }

  // 2. Perpetual Futures Positions
  for (const pp of portfolio.perps) {
    const spotPx = market.feeds[pp.asset].spotPrice;
    const dir = pp.side === "LONG" ? 1 : -1;
    const uPnl = dir * (spotPx - pp.entryPrice) * pp.quantity;
    const eq = Math.max(0, pp.marginUsd + uPnl);
    perpNetEquity += eq;
    unrealizedPerpPnl += uPnl;
    lockedMarginUsd += pp.marginUsd;

    byAssetDeltaUnits[pp.asset] =
      (byAssetDeltaUnits[pp.asset] ?? 0) + dir * pp.quantity;
    netDeltaUsd += dir * pp.quantity * spotPx;
  }

  // 3. Option Positions
  for (const op of portfolio.options) {
    const spotPx = market.feeds[op.asset].spotPrice;
    const evalOpt = evaluateOptionMark(op, market, currentDay);
    optionNetEquity += evalOpt.netPositionEquity;
    unrealizedOptionPnl += evalOpt.unrealizedPnl;
    lockedMarginUsd += op.collateralLockedUsd;

    byAssetDeltaUnits[op.asset] =
      (byAssetDeltaUnits[op.asset] ?? 0) + evalOpt.delta;
    netDeltaUsd += evalOpt.delta * spotPx;
    totalGamma += evalOpt.gamma;
    totalThetaPerDayUsd += evalOpt.theta;
    totalVegaPerVolPtUsd += evalOpt.vega;
  }

  const navUsd = round2(
    Math.max(0, cashUsd + spotMarketValue + perpNetEquity + optionNetEquity)
  );
  const updatedHwm = Math.max(highWaterMark, navUsd, initialCapital);
  const currentDrawdownPct =
    updatedHwm > 0
      ? round2(Math.max(0, ((updatedHwm - navUsd) / updatedHwm) * 100))
      : 0;
  const maxDrawdownPct = round2(
    Math.max(recordedMaxDrawdownPct, currentDrawdownPct)
  );

  const totalReturnUsd = round2(navUsd - initialCapital);
  const totalReturnPct = round2(((navUsd - initialCapital) / initialCapital) * 100);

  // Daily returns array for Sharpe & Sortino
  const dailyRets = portfolio.navHistory
    .slice(1)
    .map((snap) => snap.dailyReturnPct / 100);

  let sharpeRatio = 0;
  let sortinoRatio = 0;

  if (dailyRets.length >= 2) {
    const rfDaily = market.riskFreeRate / 252;
    const excess = dailyRets.map((r) => r - rfDaily);
    const meanExcess =
      excess.reduce((acc, v) => acc + v, 0) / excess.length;
    const variance =
      excess.reduce((acc, v) => acc + Math.pow(v - meanExcess, 2), 0) /
      Math.max(1, excess.length - 1);
    const stdDev = Math.sqrt(variance);

    if (stdDev > 0.00001) {
      sharpeRatio = round2((meanExcess / stdDev) * Math.sqrt(252));
    }

    const downsideSq =
      excess
        .filter((v) => v < 0)
        .reduce((acc, v) => acc + v * v, 0) / excess.length;
    const downsideDev = Math.sqrt(downsideSq);
    if (downsideDev > 0.00001) {
      sortinoRatio = round2((meanExcess / downsideDev) * Math.sqrt(252));
    } else if (meanExcess > 0) {
      sortinoRatio = round2(Math.min(5.0, sharpeRatio * 1.45));
    }
  }

  const calmarRatio =
    maxDrawdownPct > 0.1
      ? round2(totalReturnPct / maxDrawdownPct)
      : totalReturnPct > 0
      ? round2(totalReturnPct)
      : 0;

  const closedTotal =
    portfolio.winningClosesCount + portfolio.losingClosesCount;
  const winRatePct =
    closedTotal > 0
      ? round2((portfolio.winningClosesCount / closedTotal) * 100)
      : 0;
  const profitFactor =
    portfolio.grossLossUsd > 0.01
      ? round2(portfolio.grossProfitUsd / portfolio.grossLossUsd)
      : portfolio.grossProfitUsd > 0
      ? 9.99
      : 0;

  // Parametric 95% 1-Day VaR across asset delta exposures
  let dailyVarianceUsd = 0;
  for (const code of COMMODITY_ORDER) {
    const deltaUnits = byAssetDeltaUnits[code] ?? 0;
    if (Math.abs(deltaUnits) < 0.0001) continue;
    const feed = market.feeds[code];
    const dailyVol = (feed?.impliedVol ?? COMMODITIES[code].baseAnnualVol) / Math.sqrt(252);
    const assetDollarExposure = deltaUnits * feed.spotPrice;
    dailyVarianceUsd += Math.pow(assetDollarExposure * dailyVol, 2);
  }
  const var95DailyUsd = round2(1.645 * Math.sqrt(dailyVarianceUsd));

  const totalCapitalPool = Math.max(1, navUsd);
  const marginUsagePct = round2(
    Math.min(100, (lockedMarginUsd / totalCapitalPool) * 100)
  );

  const greeks: PortfolioGreeksSummary = {
    netDeltaUsd: round2(netDeltaUsd),
    byAssetDeltaUnits,
    totalGamma: round4(totalGamma),
    totalThetaPerDayUsd: round2(totalThetaPerDayUsd),
    totalVegaPerVolPtUsd: round2(totalVegaPerVolPtUsd),
  };

  return {
    navUsd,
    cashUsd: round2(cashUsd),
    lockedMarginUsd: round2(lockedMarginUsd),
    freeCollateralUsd: round2(Math.max(0, cashUsd)),
    marginUsagePct,
    totalReturnUsd,
    totalReturnPct,
    unrealizedSpotPnl: round2(unrealizedSpotPnl),
    unrealizedPerpPnl: round2(unrealizedPerpPnl),
    unrealizedOptionPnl: round2(unrealizedOptionPnl),
    currentDrawdownPct,
    maxDrawdownPct,
    highWaterMarkUsd: round2(updatedHwm),
    sharpeRatio,
    sortinoRatio,
    calmarRatio,
    winRatePct,
    profitFactor,
    var95DailyUsd,
    greeks,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
