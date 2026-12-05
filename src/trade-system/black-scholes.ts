import { COMMODITIES } from "./commodities";
import {
  CommodityCode,
  OptionGreeks,
  OptionQuote,
  OptionRight,
  PositionSide,
} from "./types";

const SQRT_2PI = Math.sqrt(2 * Math.PI);
const TRADING_DAYS_PER_YEAR = 252;

export function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / SQRT_2PI;
}

/**
 * Abramowitz & Stegun high-precision Cumulative Standard Normal Distribution N(x)
 */
export function normCdf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const z = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * z);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf =
    1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);
  return 0.5 * (1 + sign * erf);
}

export interface BSPriceAndGreeks extends OptionGreeks {
  fairPrice: number;
  intrinsicValue: number;
  timeValue: number;
}

/**
 * Calculates fair option price & Greeks using Black-Scholes-Merton
 * @param spot Current underlying spot price (USD)
 * @param strike Option strike price (USD)
 * @param daysToExpiry Trading days remaining (0 = expiration settlement)
 * @param annualVol Implied volatility (e.g. 0.24 = 24%)
 * @param riskFreeRate Annualized risk-free USD rate (e.g. 0.045)
 * @param right "CALL" | "PUT"
 */
export function calculateBlackScholes(
  spot: number,
  strike: number,
  daysToExpiry: number,
  annualVol: number,
  riskFreeRate: number,
  right: OptionRight
): BSPriceAndGreeks {
  const S = Math.max(0.01, spot);
  const K = Math.max(0.01, strike);
  const intrinsic =
    right === "CALL" ? Math.max(0, S - K) : Math.max(0, K - S);

  if (daysToExpiry <= 0) {
    return {
      fairPrice: round4(intrinsic),
      intrinsicValue: round4(intrinsic),
      timeValue: 0,
      delta:
        right === "CALL"
          ? S > K
            ? 1
            : S === K
            ? 0.5
            : 0
          : S < K
          ? -1
          : S === K
          ? -0.5
          : 0,
      gamma: 0,
      theta: 0,
      vega: 0,
    };
  }

  const T = Math.max(1 / (TRADING_DAYS_PER_YEAR * 4), daysToExpiry / TRADING_DAYS_PER_YEAR);
  const sigma = Math.max(0.05, Math.min(2.5, annualVol));
  const r = riskFreeRate;
  const sqrtT = Math.sqrt(T);

  const d1 =
    (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;

  const nd1 = normPdf(d1);
  const discountK = K * Math.exp(-r * T);

  let fairPrice = 0;
  let delta = 0;
  let annualTheta = 0;

  if (right === "CALL") {
    const Nd1 = normCdf(d1);
    const Nd2 = normCdf(d2);
    fairPrice = S * Nd1 - discountK * Nd2;
    delta = Nd1;
    annualTheta =
      -(S * nd1 * sigma) / (2 * sqrtT) - r * discountK * Nd2;
  } else {
    const Nmd1 = normCdf(-d1);
    const Nmd2 = normCdf(-d2);
    fairPrice = discountK * Nmd2 - S * Nmd1;
    delta = normCdf(d1) - 1;
    annualTheta =
      -(S * nd1 * sigma) / (2 * sqrtT) + r * discountK * Nmd2;
  }

  fairPrice = Math.max(intrinsic, fairPrice);
  const gamma = nd1 / (S * sigma * sqrtT);
  // Theta per 1 trading day
  const dailyTheta = annualTheta / TRADING_DAYS_PER_YEAR;
  // Vega per +1% (+0.01) change in IV
  const vegaPerPct = S * nd1 * sqrtT * 0.01;

  return {
    fairPrice: round4(fairPrice),
    intrinsicValue: round4(intrinsic),
    timeValue: round4(Math.max(0, fairPrice - intrinsic)),
    delta: round4(delta),
    gamma: round4(gamma),
    theta: round4(dailyTheta),
    vega: round4(vegaPerPct),
  };
}

/**
 * Generates clean institutional strike intervals scaled to the asset's spot price
 */
export function getStrikeStep(spot: number): number {
  if (spot >= 800) return 25; // e.g., GOLD $1,000 -> 925, 950, 975, 1000, 1025, 1050, 1075
  if (spot >= 350) return 15; // e.g., RICE $450, COPPER $400, COCOA $750
  if (spot >= 180) return 10; // e.g., CORN $220, WHEAT $260, COFFEE $310
  if (spot >= 60) return 4; // e.g., OIL $80, SILVER $120
  return 2; // e.g., NATGAS $40
}

export function roundToStrike(price: number, step: number): number {
  return Math.max(step, Math.round(price / step) * step);
}

/**
 * Applies realistic commodity volatility smile/skew (wings carry slightly higher IV)
 */
export function getStrikeSkewedVol(
  baseIv: number,
  spot: number,
  strike: number
): number {
  const moneynessLog = Math.abs(Math.log(strike / Math.max(0.01, spot)));
  const wingBump = 0.32 * moneynessLog * moneynessLog + 0.04 * moneynessLog;
  return Math.min(2.2, Math.max(0.06, baseIv * (1 + wingBump)));
}

export function buildOptionQuote(params: {
  asset: CommodityCode;
  spotPrice: number;
  baseIv: number;
  riskFreeRate: number;
  currentDay: number;
  daysToExpiry: number;
  strike: number;
  right: OptionRight;
}): OptionQuote {
  const {
    asset,
    spotPrice,
    baseIv,
    riskFreeRate,
    currentDay,
    daysToExpiry,
    strike,
    right,
  } = params;

  const skewedIv = getStrikeSkewedVol(baseIv, spotPrice, strike);
  const bs = calculateBlackScholes(
    spotPrice,
    strike,
    daysToExpiry,
    skewedIv,
    riskFreeRate,
    right
  );

  // Tight institutional bid/ask spread (~1.2% of fair value or minimum $0.05)
  const halfSpread = Math.max(0.03, bs.fairPrice * 0.008);
  const bidPrice = round2(Math.max(0.01, bs.fairPrice - halfSpread));
  const askPrice = round2(Math.max(bidPrice + 0.02, bs.fairPrice + halfSpread));

  const pctDiff = (strike - spotPrice) / spotPrice;
  let moneynessLabel: "ITM" | "ATM" | "OTM" = "OTM";
  if (Math.abs(pctDiff) <= 0.015) {
    moneynessLabel = "ATM";
  } else if (
    (right === "CALL" && strike < spotPrice) ||
    (right === "PUT" && strike > spotPrice)
  ) {
    moneynessLabel = "ITM";
  }

  return {
    asset,
    right,
    strike,
    daysToExpiry,
    expiryDay: currentDay + daysToExpiry,
    spotPrice: round2(spotPrice),
    impliedVol: round4(skewedIv),
    fairPrice: round2(bs.fairPrice),
    bidPrice,
    askPrice,
    intrinsicValue: round2(bs.intrinsicValue),
    timeValue: round2(bs.timeValue),
    delta: bs.delta,
    gamma: bs.gamma,
    theta: bs.theta,
    vega: bs.vega,
    moneynessLabel,
  };
}

export function generateOptionChainForAsset(params: {
  asset: CommodityCode;
  spotPrice: number;
  baseIv: number;
  riskFreeRate: number;
  currentDay: number;
  daysToExpiry: number;
}): { strikes: number[]; calls: OptionQuote[]; puts: OptionQuote[] } {
  const { asset, spotPrice, baseIv, riskFreeRate, currentDay, daysToExpiry } =
    params;
  const step = getStrikeStep(spotPrice);
  const atm = roundToStrike(spotPrice, step);
  const offsets = [-3, -2, -1, 0, 1, 2, 3];
  const strikes = Array.from(
    new Set(offsets.map((k) => Math.max(step, atm + k * step)))
  ).sort((a, b) => a - b);

  const calls = strikes.map((strike) =>
    buildOptionQuote({
      asset,
      spotPrice,
      baseIv,
      riskFreeRate,
      currentDay,
      daysToExpiry,
      strike,
      right: "CALL",
    })
  );

  const puts = strikes.map((strike) =>
    buildOptionQuote({
      asset,
      spotPrice,
      baseIv,
      riskFreeRate,
      currentDay,
      daysToExpiry,
      strike,
      right: "PUT",
    })
  );

  return { strikes, calls, puts };
}

export interface SimulatedLeg {
  kind: "SPOT" | "OPTION";
  side: PositionSide; // LONG = buy, SHORT = sell/write
  right?: OptionRight;
  strike?: number;
  daysToExpiry?: number;
  quantity: number;
  entryPrice: number; // spot entry or option premium per unit
}

export interface PayoffCurvePoint {
  underlyingPrice: number;
  pctMove: number;
  expiryPnl: number;
  midLifePnl: number;
}

export interface PayoffAnalysisResult {
  points: PayoffCurvePoint[];
  breakevenPrices: number[];
  maxProfit: number | "UNLIMITED";
  maxLoss: number | "UNLIMITED";
  netUpfrontCashflow: number; // negative = net debit paid, positive = net credit received
  netGreeks: OptionGreeks;
}

/**
 * Computes interactive Payoff Diagram across [-30% ... +30%] underlying price range
 */
export function simulatePayoffDiagram(params: {
  asset: CommodityCode;
  spotPrice: number;
  impliedVol: number;
  riskFreeRate: number;
  legs: SimulatedLeg[];
}): PayoffAnalysisResult {
  const { asset, spotPrice, impliedVol, riskFreeRate, legs } = params;
  const spec = COMMODITIES[asset];
  const baseVol = impliedVol || spec.baseAnnualVol;

  const numSteps = 60;
  const minP = spotPrice * 0.7;
  const maxP = spotPrice * 1.3;
  const stepP = (maxP - minP) / numSteps;

  let netUpfrontCashflow = 0;
  const netGreeks: OptionGreeks = { delta: 0, gamma: 0, theta: 0, vega: 0 };

  for (const leg of legs) {
    const dir = leg.side === "LONG" ? 1 : -1;
    if (leg.kind === "SPOT") {
      netUpfrontCashflow += -dir * leg.entryPrice * leg.quantity;
      netGreeks.delta += dir * leg.quantity;
    } else if (leg.kind === "OPTION" && leg.right && leg.strike) {
      netUpfrontCashflow += -dir * leg.entryPrice * leg.quantity;
      const bs = calculateBlackScholes(
        spotPrice,
        leg.strike,
        leg.daysToExpiry ?? 10,
        getStrikeSkewedVol(baseVol, spotPrice, leg.strike),
        riskFreeRate,
        leg.right
      );
      netGreeks.delta += dir * bs.delta * leg.quantity;
      netGreeks.gamma += dir * bs.gamma * leg.quantity;
      netGreeks.theta += dir * bs.theta * leg.quantity;
      netGreeks.vega += dir * bs.vega * leg.quantity;
    }
  }

  const points: PayoffCurvePoint[] = [];
  for (let i = 0; i <= numSteps; i++) {
    const px = round2(minP + i * stepP);
    let expiryPnl = 0;
    let midLifePnl = 0;

    for (const leg of legs) {
      const dir = leg.side === "LONG" ? 1 : -1;
      if (leg.kind === "SPOT") {
        const pnl = dir * (px - leg.entryPrice) * leg.quantity;
        expiryPnl += pnl;
        midLifePnl += pnl;
      } else if (leg.kind === "OPTION" && leg.right && leg.strike) {
        const intrinsic =
          leg.right === "CALL"
            ? Math.max(0, px - leg.strike)
            : Math.max(0, leg.strike - px);
        expiryPnl += dir * (intrinsic - leg.entryPrice) * leg.quantity;

        const halfDte = Math.max(1, Math.round((leg.daysToExpiry ?? 10) * 0.5));
        const midBs = calculateBlackScholes(
          px,
          leg.strike,
          halfDte,
          getStrikeSkewedVol(baseVol, spotPrice, leg.strike),
          riskFreeRate,
          leg.right
        );
        midLifePnl += dir * (midBs.fairPrice - leg.entryPrice) * leg.quantity;
      }
    }

    points.push({
      underlyingPrice: px,
      pctMove: round2(((px - spotPrice) / spotPrice) * 100),
      expiryPnl: round2(expiryPnl),
      midLifePnl: round2(midLifePnl),
    });
  }

  // Detect zero crossings for breakeven prices
  const breakevenPrices: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if (
      (prev.expiryPnl <= 0 && curr.expiryPnl > 0) ||
      (prev.expiryPnl >= 0 && curr.expiryPnl < 0)
    ) {
      const denom = Math.abs(curr.expiryPnl - prev.expiryPnl);
      const ratio = denom > 0 ? Math.abs(prev.expiryPnl) / denom : 0.5;
      const be = prev.underlyingPrice + ratio * (curr.underlyingPrice - prev.underlyingPrice);
      breakevenPrices.push(round2(be));
    }
  }

  // Check asymptotic slopes at high price & zero price to detect unlimited upside/downside
  let highSlope = 0;
  for (const leg of legs) {
    const dir = leg.side === "LONG" ? 1 : -1;
    if (leg.kind === "SPOT") highSlope += dir * leg.quantity;
    if (leg.kind === "OPTION" && leg.right === "CALL") highSlope += dir * leg.quantity;
  }

  const maxSample = Math.max(...points.map((p) => p.expiryPnl));
  const minSample = Math.min(...points.map((p) => p.expiryPnl));

  const maxProfit: number | "UNLIMITED" =
    highSlope > 0.0001 ? "UNLIMITED" : round2(maxSample);
  const maxLoss: number | "UNLIMITED" =
    highSlope < -0.0001 ? "UNLIMITED" : round2(minSample);

  return {
    points,
    breakevenPrices,
    maxProfit,
    maxLoss,
    netUpfrontCashflow: round2(netUpfrontCashflow),
    netGreeks: {
      delta: round4(netGreeks.delta),
      gamma: round4(netGreeks.gamma),
      theta: round4(netGreeks.theta),
      vega: round4(netGreeks.vega),
    },
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
