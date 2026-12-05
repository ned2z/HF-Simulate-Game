import { buildOptionQuote } from "./black-scholes";
import { COMMODITIES, COMMODITY_ORDER } from "./commodities";
import {
  calculateHedgeFundMetrics,
  evaluateOptionMark,
} from "./hedge-fund-metrics";
import {
  buildTemplateSimulatedLegs,
  STRATEGY_GUIDELINES,
} from "./strategy-guidelines";
import {
  AssetMoveSummary,
  CommodityCode,
  DailySettlementSummary,
  MarketSystemState,
  OptionPosition,
  PerpPosition,
  PortfolioState,
  TradeOrderPayload,
} from "./types";

export interface TradeAuditEntry {
  instrumentType: "SPOT" | "PERP" | "OPTION" | "STRATEGY";
  asset: CommodityCode;
  action: string;
  strategyTag: string;
  quantity: number;
  priceUsd: number;
  notionalUsd: number;
  realizedPnlUsd: number;
  notes: string;
}

export interface OrderExecutionResult {
  ok: boolean;
  error?: string;
  cashUsd: number;
  portfolio: PortfolioState;
  logs: TradeAuditEntry[];
  summaryMessageTh: string;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function createInitialPortfolioState(
  initialCapital: number
): PortfolioState {
  return {
    spots: [],
    perps: [],
    options: [],
    realizedSpotPnl: 0,
    realizedPerpPnl: 0,
    realizedOptionPnl: 0,
    cumulativeFundingUsd: 0,
    cumulativeFeesUsd: 0,
    totalTradesCount: 0,
    winningClosesCount: 0,
    losingClosesCount: 0,
    grossProfitUsd: 0,
    grossLossUsd: 0,
    navHistory: [
      {
        day: 0,
        navUsd: initialCapital,
        cashUsd: initialCapital,
        drawdownPct: 0,
        dailyReturnPct: 0,
        spotExposureUsd: 0,
        perpNotionalUsd: 0,
        optionNetValueUsd: 0,
        benchmarkNavUsd: initialCapital,
      },
    ],
  };
}

function recordRealizedCloseStats(p: PortfolioState, realizedPnl: number) {
  if (realizedPnl > 0.01) {
    p.winningClosesCount += 1;
    p.grossProfitUsd = round2(p.grossProfitUsd + realizedPnl);
  } else if (realizedPnl < -0.01) {
    p.losingClosesCount += 1;
    p.grossLossUsd = round2(p.grossLossUsd + Math.abs(realizedPnl));
  }
}

export function executeTradeOrder(params: {
  order: TradeOrderPayload;
  cashUsd: number;
  portfolio: PortfolioState;
  market: MarketSystemState;
  currentDay: number;
  feeDiscountRatio?: number; // 0..0.35 from trader discipline stat
}): OrderExecutionResult {
  const {
    order,
    market,
    currentDay,
    feeDiscountRatio = 0,
  } = params;

  let cash = params.cashUsd;
  const p: PortfolioState = {
    ...params.portfolio,
    spots: params.portfolio.spots.map((s) => ({ ...s })),
    perps: params.portfolio.perps.map((pp) => ({ ...pp })),
    options: params.portfolio.options.map((op) => ({ ...op })),
    navHistory: [...params.portfolio.navHistory],
  };

  const logs: TradeAuditEntry[] = [];
  const feeMult = Math.max(0.65, 1 - feeDiscountRatio);

  // ---------------------------------------------------------------------------
  // 1. SPOT ORDER
  // ---------------------------------------------------------------------------
  if (order.orderType === "SPOT") {
    const qty = Number(order.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        error: "จำนวนหน่วยที่สั่งซื้อขายต้องมากกว่า 0",
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: "",
      };
    }

    const feed = market.feeds[order.asset];
    const px = feed.spotPrice;
    const notional = round2(qty * px);
    const fee = round2(notional * 0.0006 * feeMult);

    if (order.side === "BUY") {
      if (cash < notional + fee) {
        return {
          ok: false,
          error: `เงินสดไม่เพียงพอ (ต้องการ $${(notional + fee).toFixed(
            2
          )} แต่มีเงินสดว่าง $${cash.toFixed(2)})`,
          cashUsd: cash,
          portfolio: p,
          logs,
          summaryMessageTh: "",
        };
      }

      cash = round2(cash - notional - fee);
      p.cumulativeFeesUsd = round2(p.cumulativeFeesUsd + fee);
      p.totalTradesCount += 1;

      const existing = p.spots.find(
        (s) =>
          s.asset === order.asset &&
          (order.strategyGroupId
            ? s.strategyGroupId === order.strategyGroupId
            : !s.strategyGroupId)
      );
      if (existing) {
        const totalQty = existing.quantity + qty;
        existing.avgEntryPrice = round2(
          (existing.avgEntryPrice * existing.quantity + px * qty) / totalQty
        );
        existing.quantity = round2(totalQty);
      } else {
        p.spots.push({
          id: makeId("SPOT"),
          asset: order.asset,
          quantity: round2(qty),
          avgEntryPrice: px,
          openedDay: currentDay,
          strategyTag: order.strategyTag ?? "SPOT_HOLDING",
          strategyGroupId: order.strategyGroupId,
          strategyTemplateId: order.strategyTemplateId,
          strategyNameTh: order.strategyNameTh,
          entryUnderlyingPrice: px,
          entryImpliedVol: feed.impliedVol,
        });
      }

      logs.push({
        instrumentType: "SPOT",
        asset: order.asset,
        action: "BUY_SPOT",
        strategyTag: order.strategyTag ?? "SPOT_HOLDING",
        quantity: qty,
        priceUsd: px,
        notionalUsd: notional,
        realizedPnlUsd: 0,
        notes: `ซื้อ Spot ${order.asset} ${qty} หน่วย @ $${px.toFixed(2)}`,
      });

      return {
        ok: true,
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: `ซื้อ Spot ${order.asset} จำนวน ${qty} หน่วย ที่ราคา $${px.toFixed(
          2
        )} สำเร็จ`,
      };
    } else {
      // SELL SPOT (supports specific positionId or across matching asset lots, prioritizing ungrouped first)
      const matchingLots = order.positionId
        ? p.spots.filter((s) => s.id === order.positionId)
        : [
            ...p.spots.filter((s) => s.asset === order.asset && !s.strategyGroupId),
            ...p.spots.filter((s) => s.asset === order.asset && !!s.strategyGroupId),
          ];

      const totalAvailable = matchingLots.reduce((sum, s) => sum + s.quantity, 0);
      if (totalAvailable < qty - 0.0001) {
        return {
          ok: false,
          error: `ไม่มีสถานะ Spot ${order.asset} เพียงพอให้ขาย (หากต้องการเก็งขาลงโดยไม่มีของ ให้ใช้ PERP SHORT หรือซื้อ PUT Option)`,
          cashUsd: cash,
          portfolio: p,
          logs,
          summaryMessageTh: "",
        };
      }

      let remainingToSell = qty;
      let totalProceeds = 0;
      let totalSellFee = 0;
      let totalRealized = 0;
      let primaryTag = "SPOT_HOLDING";

      for (const lot of matchingLots) {
        if (remainingToSell <= 0.0001) break;
        const sellFromLot = Math.min(lot.quantity, remainingToSell);
        const proceeds = round2(sellFromLot * px);
        const sellFee = round2(proceeds * 0.0006 * feeMult);
        const realized = round2(
          (px - lot.avgEntryPrice) * sellFromLot - sellFee
        );
        primaryTag = lot.strategyTag;

        totalProceeds = round2(totalProceeds + proceeds);
        totalSellFee = round2(totalSellFee + sellFee);
        totalRealized = round2(totalRealized + realized);
        remainingToSell = round2(remainingToSell - sellFromLot);

        const idxInPortfolio = p.spots.findIndex((s) => s.id === lot.id);
        if (idxInPortfolio !== -1) {
          if (p.spots[idxInPortfolio].quantity - sellFromLot <= 0.0001) {
            p.spots.splice(idxInPortfolio, 1);
          } else {
            p.spots[idxInPortfolio].quantity = round2(
              p.spots[idxInPortfolio].quantity - sellFromLot
            );
          }
        }
      }

      const sellQty = qty;
      const proceeds = totalProceeds;
      const realized = totalRealized;
      const existing = { strategyTag: primaryTag };

      cash = round2(cash + totalProceeds - totalSellFee);
      p.realizedSpotPnl = round2(p.realizedSpotPnl + totalRealized);
      p.cumulativeFeesUsd = round2(p.cumulativeFeesUsd + totalSellFee);
      p.totalTradesCount += 1;
      recordRealizedCloseStats(p, totalRealized);

      logs.push({
        instrumentType: "SPOT",
        asset: order.asset,
        action: "SELL_SPOT",
        strategyTag: existing.strategyTag,
        quantity: sellQty,
        priceUsd: px,
        notionalUsd: proceeds,
        realizedPnlUsd: realized,
        notes: `ขาย Spot ${order.asset} ${sellQty} หน่วย รับรู้กำไร/ขาดทุน ${
          realized >= 0 ? "+" : ""
        }$${realized.toFixed(2)}`,
      });

      return {
        ok: true,
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: `ขาย Spot ${order.asset} ${sellQty} หน่วย สำเร็จ (P&L: ${
          realized >= 0 ? "+" : ""
        }$${realized.toFixed(2)})`,
      };
    }
  }

  // ---------------------------------------------------------------------------
  // 2. PERP OPEN
  // ---------------------------------------------------------------------------
  if (order.orderType === "PERP_OPEN") {
    const qty = Number(order.quantity);
    const lev = Math.max(1, Math.min(10, Math.round(order.leverage)));
    if (!Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        error: "จำนวนหน่วยสัญญา Perp ต้องมากกว่า 0",
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: "",
      };
    }

    const px = market.feeds[order.asset].spotPrice;
    const notional = round2(qty * px);
    const marginUsd = round2(notional / lev);
    const fee = round2(notional * 0.0006 * feeMult);

    if (cash < marginUsd + fee) {
      return {
        ok: false,
        error: `หลักประกันเงินสดไม่พอ (ต้องการ Margin $${marginUsd.toFixed(
          2
        )} + ค่าธรรมเนียม $${fee.toFixed(2)})`,
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: "",
      };
    }

    // Liquidation triggers when 88% of isolated margin is eroded
    const maxAdverseMoveRatio = 0.88 / lev;
    const liquidationPrice =
      order.side === "LONG"
        ? round2(px * (1 - maxAdverseMoveRatio))
        : round2(px * (1 + maxAdverseMoveRatio));

    cash = round2(cash - marginUsd - fee);
    p.cumulativeFeesUsd = round2(p.cumulativeFeesUsd + fee);
    p.totalTradesCount += 1;

    const newPerp: PerpPosition = {
      id: makeId("PERP"),
      asset: order.asset,
      side: order.side,
      quantity: round2(qty),
      entryPrice: px,
      leverage: lev,
      marginUsd,
      liquidationPrice,
      cumulativeFundingUsd: 0,
      openedDay: currentDay,
      strategyTag: order.strategyTag ?? `PERP_${order.side}_${lev}X`,
      entryUnderlyingPrice: px,
      entryImpliedVol: market.feeds[order.asset].impliedVol,
    };
    p.perps.push(newPerp);

    logs.push({
      instrumentType: "PERP",
      asset: order.asset,
      action: `OPEN_PERP_${order.side}`,
      strategyTag: newPerp.strategyTag,
      quantity: qty,
      priceUsd: px,
      notionalUsd: notional,
      realizedPnlUsd: 0,
      notes: `เปิด ${order.side} PERP ${order.asset} ${lev}x (Margin $${marginUsd.toFixed(
        2
      )}, Liq @ $${liquidationPrice.toFixed(2)})`,
    });

    return {
      ok: true,
      cashUsd: cash,
      portfolio: p,
      logs,
      summaryMessageTh: `เปิดสัญญา ${order.side} PERP ${order.asset} (${lev}x) สำเร็จ จุดระวังล้างพอร์ต $${liquidationPrice.toFixed(
        2
      )}`,
    };
  }

  // ---------------------------------------------------------------------------
  // 3. PERP CLOSE
  // ---------------------------------------------------------------------------
  if (order.orderType === "PERP_CLOSE") {
    const idx = p.perps.findIndex((pp) => pp.id === order.positionId);
    if (idx === -1) {
      return {
        ok: false,
        error: "ไม่พบสถานะสัญญา Perp ที่ต้องการปิด",
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: "",
      };
    }

    const pos = p.perps[idx];
    const px = market.feeds[pos.asset].spotPrice;
    const dir = pos.side === "LONG" ? 1 : -1;
    const rawPnl = dir * (px - pos.entryPrice) * pos.quantity;
    const closeFee = round2(pos.quantity * px * 0.0006 * feeMult);
    const realized = round2(rawPnl - closeFee);
    const returnedCash = round2(Math.max(0, pos.marginUsd + realized));

    cash = round2(cash + returnedCash);
    p.realizedPerpPnl = round2(p.realizedPerpPnl + realized);
    p.cumulativeFeesUsd = round2(p.cumulativeFeesUsd + closeFee);
    p.totalTradesCount += 1;
    recordRealizedCloseStats(p, realized);
    p.perps.splice(idx, 1);

    logs.push({
      instrumentType: "PERP",
      asset: pos.asset,
      action: `CLOSE_PERP_${pos.side}`,
      strategyTag: pos.strategyTag,
      quantity: pos.quantity,
      priceUsd: px,
      notionalUsd: round2(pos.quantity * px),
      realizedPnlUsd: realized,
      notes: `ปิด ${pos.side} PERP ${pos.asset} @ $${px.toFixed(2)} (P&L ${
        realized >= 0 ? "+" : ""
      }$${realized.toFixed(2)})`,
    });

    return {
      ok: true,
      cashUsd: cash,
      portfolio: p,
      logs,
      summaryMessageTh: `ปิดสัญญา ${pos.side} PERP ${pos.asset} สำเร็จ รับรู้ผลกำไร/ขาดทุน ${
        realized >= 0 ? "+" : ""
      }$${realized.toFixed(2)}`,
    };
  }

  // ---------------------------------------------------------------------------
  // 4. SINGLE-LEG OPTION OPEN
  // ---------------------------------------------------------------------------
  if (order.orderType === "OPTION_OPEN") {
    const qty = Number(order.quantity);
    const dte = Math.max(1, Math.min(30, Math.round(order.daysToExpiry)));
    if (!Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        error: "จำนวนสัญญา Option ต้องมากกว่า 0",
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: "",
      };
    }

    const feed = market.feeds[order.asset];
    const quote = buildOptionQuote({
      asset: order.asset,
      spotPrice: feed.spotPrice,
      baseIv: feed.impliedVol,
      riskFreeRate: market.riskFreeRate,
      currentDay,
      daysToExpiry: dte,
      strike: order.strike,
      right: order.right,
    });

    const execPremium =
      order.side === "LONG" ? quote.askPrice : quote.bidPrice;
    const totalPremium = round2(execPremium * qty);
    const fee = round2(Math.max(0.25, totalPremium * 0.008 * feeMult));

    if (order.side === "LONG") {
      if (cash < totalPremium + fee) {
        return {
          ok: false,
          error: `เงินสดไม่เพียงพอจ่ายค่าพรีเมียม Option ($${(
            totalPremium + fee
          ).toFixed(2)})`,
          cashUsd: cash,
          portfolio: p,
          logs,
          summaryMessageTh: "",
        };
      }

      cash = round2(cash - totalPremium - fee);
      p.cumulativeFeesUsd = round2(p.cumulativeFeesUsd + fee);
      p.totalTradesCount += 1;

      p.options.push({
        id: makeId("OPT"),
        asset: order.asset,
        right: order.right,
        side: "LONG",
        strike: order.strike,
        expiryDay: currentDay + dte,
        openedDay: currentDay,
        quantity: round2(qty),
        entryPremium: execPremium,
        collateralLockedUsd: 0,
        strategyTag: order.strategyTag ?? `LONG_${order.right}`,
        strategyGroupId: order.strategyGroupId,
        strategyTemplateId: order.strategyTemplateId,
        strategyNameTh: order.strategyNameTh,
        entryUnderlyingPrice: feed.spotPrice,
        entryImpliedVol: feed.impliedVol,
      });

      logs.push({
        instrumentType: "OPTION",
        asset: order.asset,
        action: `BUY_${order.right}`,
        strategyTag: order.strategyTag ?? `LONG_${order.right}`,
        quantity: qty,
        priceUsd: execPremium,
        notionalUsd: totalPremium,
        realizedPnlUsd: 0,
        notes: `ซื้อ ${order.right} ${order.asset} Strike $${order.strike} (DTE ${dte}d) พรีเมียม $${execPremium.toFixed(
          2
        )}/หน่วย`,
      });

      return {
        ok: true,
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: `ซื้อ LONG ${order.right} ${order.asset} Strike $${order.strike} (หมดอายุ Day ${
          currentDay + dte
        }) จ่ายพรีเมียมรวม $${totalPremium.toFixed(2)}`,
      };
    } else {
      // SHORT (WRITE) OPTION
      // Check if covered by existing Spot (for Short Call) to grant reduced collateral!
      const spotHeld = p.spots
        .filter((s) => s.asset === order.asset)
        .reduce((sum, s) => sum + s.quantity, 0);
      const isCoveredCall =
        order.right === "CALL" && spotHeld >= qty - 0.0001;
      const collateralRate = isCoveredCall ? 0.05 : 0.25;
      const collateralRequired = round2(order.strike * qty * collateralRate);
      const netCashNeeded = collateralRequired + fee - totalPremium;

      if (cash < netCashNeeded) {
        return {
          ok: false,
          error: `เงินสดไม่พอวางหลักประกันฝั่งขาย Option (ต้องการหลักประกันสุทธิ $${netCashNeeded.toFixed(
            2
          )})`,
          cashUsd: cash,
          portfolio: p,
          logs,
          summaryMessageTh: "",
        };
      }

      cash = round2(cash + totalPremium - collateralRequired - fee);
      p.cumulativeFeesUsd = round2(p.cumulativeFeesUsd + fee);
      p.totalTradesCount += 1;

      p.options.push({
        id: makeId("OPT"),
        asset: order.asset,
        right: order.right,
        side: "SHORT",
        strike: order.strike,
        expiryDay: currentDay + dte,
        openedDay: currentDay,
        quantity: round2(qty),
        entryPremium: execPremium,
        collateralLockedUsd: collateralRequired,
        strategyTag:
          order.strategyTag ??
          (isCoveredCall ? "COVERED_CALL" : `SHORT_${order.right}`),
        strategyGroupId: order.strategyGroupId,
        strategyTemplateId: order.strategyTemplateId,
        strategyNameTh: order.strategyNameTh,
        entryUnderlyingPrice: feed.spotPrice,
        entryImpliedVol: feed.impliedVol,
      });

      logs.push({
        instrumentType: "OPTION",
        asset: order.asset,
        action: `WRITE_${order.right}`,
        strategyTag:
          order.strategyTag ??
          (isCoveredCall ? "COVERED_CALL" : `SHORT_${order.right}`),
        quantity: qty,
        priceUsd: execPremium,
        notionalUsd: totalPremium,
        realizedPnlUsd: 0,
        notes: `ขาย (Write) ${order.right} ${order.asset} Strike $${order.strike} รับพรีเมียม +$${totalPremium.toFixed(
          2
        )} (ล็อกหลักประกัน $${collateralRequired.toFixed(2)})`,
      });

      return {
        ok: true,
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: `ขาย SHORT ${order.right} ${order.asset} Strike $${order.strike} รับพรีเมียม $${totalPremium.toFixed(
          2
        )} สำเร็จ`,
      };
    }
  }

  // ---------------------------------------------------------------------------
  // 5. OPTION CLOSE (EARLY EXIT AT LIVE BLACK-SCHOLES MARK)
  // ---------------------------------------------------------------------------
  if (order.orderType === "OPTION_CLOSE") {
    const idx = p.options.findIndex((op) => op.id === order.positionId);
    if (idx === -1) {
      return {
        ok: false,
        error: "ไม่พบสัญญา Option ที่ต้องการปิด",
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: "",
      };
    }

    const opt = p.options[idx];
    const evalOpt = evaluateOptionMark(opt, market, currentDay);
    const closePx = evalOpt.markPrice;
    const fee = round2(Math.max(0.2, closePx * opt.quantity * 0.008 * feeMult));

    let realized = 0;
    if (opt.side === "LONG") {
      const proceeds = round2(closePx * opt.quantity);
      realized = round2(
        (closePx - opt.entryPremium) * opt.quantity - fee
      );
      cash = round2(cash + proceeds - fee);
    } else {
      const buybackCost = round2(closePx * opt.quantity);
      realized = round2(
        (opt.entryPremium - closePx) * opt.quantity - fee
      );
      cash = round2(cash + opt.collateralLockedUsd - buybackCost - fee);
    }

    p.realizedOptionPnl = round2(p.realizedOptionPnl + realized);
    p.cumulativeFeesUsd = round2(p.cumulativeFeesUsd + fee);
    p.totalTradesCount += 1;
    recordRealizedCloseStats(p, realized);
    p.options.splice(idx, 1);

    logs.push({
      instrumentType: "OPTION",
      asset: opt.asset,
      action: `CLOSE_${opt.side}_${opt.right}`,
      strategyTag: opt.strategyTag,
      quantity: opt.quantity,
      priceUsd: closePx,
      notionalUsd: round2(closePx * opt.quantity),
      realizedPnlUsd: realized,
      notes: `ปิดสถานะ ${opt.side} ${opt.right} ${opt.asset} Strike $${opt.strike} @ $${closePx.toFixed(
        2
      )} (P&L ${realized >= 0 ? "+" : ""}$${realized.toFixed(2)})`,
    });

    return {
      ok: true,
      cashUsd: cash,
      portfolio: p,
      logs,
      summaryMessageTh: `ปิดสัญญา ${opt.side} ${opt.right} ${opt.asset} ($${opt.strike}) สำเร็จ P&L: ${
        realized >= 0 ? "+" : ""
      }$${realized.toFixed(2)}`,
    };
  }

  // ---------------------------------------------------------------------------
  // 6. 1-CLICK MULTI-LEG STRATEGY TEMPLATE EXECUTION (WITH LINKED GROUP ID)
  // ---------------------------------------------------------------------------
  if (order.orderType === "STRATEGY_TEMPLATE") {
    const qty = Number(order.quantity);
    const dte = Math.max(2, Math.min(30, Math.round(order.daysToExpiry)));
    if (!Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        error: "จำนวนหน่วยของกลยุทธ์ต้องมากกว่า 0",
        cashUsd: cash,
        portfolio: p,
        logs,
        summaryMessageTh: "",
      };
    }

    const guide = STRATEGY_GUIDELINES[order.templateId];
    const strategyGroupId = makeId("SGRP");
    const strategyNameTh =
      order.customStrategyNameTh?.trim() ||
      `[${guide.code}] ${guide.nameTh}`;

    const feed = market.feeds[order.asset];

    // Check ungrouped Spot holdings so we can bind them directly into this Strategy Group!
    const ungroupedSpotLots = p.spots.filter(
      (s) => s.asset === order.asset && !s.strategyGroupId
    );
    const existingUngroupedQty = ungroupedSpotLots.reduce(
      (sum, s) => sum + s.quantity,
      0
    );

    const needsSpotCover =
      order.templateId === "PROTECTIVE_PUT" ||
      order.templateId === "COLLAR" ||
      order.templateId === "COVERED_CALL";

    const bindFromExistingQty = needsSpotCover
      ? Math.min(qty, existingUngroupedQty)
      : 0;
    const missingSpotQty = needsSpotCover
      ? Math.max(0, round2(qty - bindFromExistingQty))
      : 0;

    const optionOnlyLegs = buildTemplateSimulatedLegs({
      templateId: order.templateId,
      asset: order.asset,
      spotPrice: feed.spotPrice,
      baseIv: feed.impliedVol,
      riskFreeRate: market.riskFreeRate,
      currentDay,
      daysToExpiry: dte,
      quantity: qty,
      includeUnderlyingSpot: false,
    });

    // Execute sequentially on a sandbox copy so execution is 100% atomic!
    let workingCash = cash;
    let workingPortfolio: PortfolioState = {
      ...p,
      spots: p.spots.map((s) => ({ ...s })),
      perps: p.perps.map((pp) => ({ ...pp })),
      options: p.options.map((op) => ({ ...op })),
    };
    const subLogs: TradeAuditEntry[] = [];

    // Bind existing ungrouped Spot units into this Strategy Group so they link visually in Order Book!
    if (bindFromExistingQty > 0) {
      let toBind = bindFromExistingQty;
      let weightedCostSum = 0;
      let earliestDay = currentDay;

      for (let i = workingPortfolio.spots.length - 1; i >= 0; i--) {
        const lot = workingPortfolio.spots[i];
        if (lot.asset !== order.asset || lot.strategyGroupId) continue;
        if (toBind <= 0.0001) break;

        const take = Math.min(lot.quantity, toBind);
        weightedCostSum += take * lot.avgEntryPrice;
        earliestDay = Math.min(earliestDay, lot.openedDay);
        toBind = round2(toBind - take);

        if (lot.quantity - take <= 0.0001) {
          workingPortfolio.spots.splice(i, 1);
        } else {
          lot.quantity = round2(lot.quantity - take);
        }
      }

      workingPortfolio.spots.push({
        id: makeId("SPOT"),
        asset: order.asset,
        quantity: round2(bindFromExistingQty),
        avgEntryPrice: round2(weightedCostSum / bindFromExistingQty),
        openedDay: earliestDay,
        strategyTag: order.templateId,
        strategyGroupId,
        strategyTemplateId: order.templateId,
        strategyNameTh,
        entryUnderlyingPrice: feed.spotPrice,
        entryImpliedVol: feed.impliedVol,
      });
    }

    if (missingSpotQty > 0) {
      const spotRes = executeTradeOrder({
        order: {
          orderType: "SPOT",
          asset: order.asset,
          side: "BUY",
          quantity: missingSpotQty,
          strategyTag: order.templateId,
          strategyGroupId,
          strategyTemplateId: order.templateId,
          strategyNameTh,
        },
        cashUsd: workingCash,
        portfolio: workingPortfolio,
        market,
        currentDay,
        feeDiscountRatio,
      });
      if (!spotRes.ok) {
        return spotRes;
      }
      workingCash = spotRes.cashUsd;
      workingPortfolio = spotRes.portfolio;
      subLogs.push(...spotRes.logs);
    }

    const sortedLegs = [...optionOnlyLegs].sort((a, b) =>
      a.side === "LONG" && b.side === "SHORT" ? -1 : 1
    );

    for (const leg of sortedLegs) {
      if (leg.kind === "OPTION" && leg.right && leg.strike) {
        const legRes = executeTradeOrder({
          order: {
            orderType: "OPTION_OPEN",
            asset: order.asset,
            right: leg.right,
            side: leg.side,
            strike: leg.strike,
            daysToExpiry: dte,
            quantity: leg.quantity,
            strategyTag: order.templateId,
            strategyGroupId,
            strategyTemplateId: order.templateId,
            strategyNameTh,
          },
          cashUsd: workingCash,
          portfolio: workingPortfolio,
          market,
          currentDay,
          feeDiscountRatio,
        });
        if (!legRes.ok) {
          return {
            ok: false,
            error: `งบประมาณไม่พอสำหรับกลยุทธ์ ${guide.nameTh}: ${legRes.error}`,
            cashUsd: cash,
            portfolio: p,
            logs: [],
            summaryMessageTh: "",
          };
        }
        workingCash = legRes.cashUsd;
        workingPortfolio = legRes.portfolio;
        subLogs.push(...legRes.logs);
      }
    }

    const usedExistingNote =
      needsSpotCover && bindFromExistingQty > 0
        ? ` (ผูกเข้ากับ Spot ${order.asset} ในพอร์ตเป็นชุดเดียวกันเรียบร้อย!)`
        : "";

    return {
      ok: true,
      cashUsd: workingCash,
      portfolio: workingPortfolio,
      logs: subLogs,
      summaryMessageTh: `เปิดกลยุทธ์ ${strategyNameTh} บน ${order.asset} (${qty} หน่วย) สำเร็จ${usedExistingNote}`,
    };
  }

  // ---------------------------------------------------------------------------
  // 7. CLOSE ENTIRE LINKED STRATEGY GROUP (1-CLICK TAKE PROFIT / CUT LOSS)
  // ---------------------------------------------------------------------------
  if (order.orderType === "STRATEGY_CLOSE") {
    const grpOptions = p.options.filter(
      (op) => op.strategyGroupId === order.strategyGroupId
    );
    const grpSpots = p.spots.filter(
      (sp) => sp.strategyGroupId === order.strategyGroupId
    );

    if (grpOptions.length === 0 && grpSpots.length === 0) {
      return {
        ok: false,
        error: "ไม่พบชุดกลยุทธ์ที่ต้องการปิด",
        cashUsd: cash,
        portfolio: p,
        logs: [],
        summaryMessageTh: "",
      };
    }

    let workingCash = cash;
    let workingPortfolio = p;
    const allLogs: TradeAuditEntry[] = [];
    const labelName =
      grpOptions[0]?.strategyNameTh ||
      grpSpots[0]?.strategyNameTh ||
      "ชุดกลยุทธ์ Option";

    // Close SHORT options first or LONG options? Closing SHORT first releases collateral cleanly, or close all options sequentially
    const optionsToClose = [...grpOptions].sort((a, b) =>
      a.side === "SHORT" && b.side === "LONG" ? -1 : 1
    );

    for (const op of optionsToClose) {
      const res = executeTradeOrder({
        order: { orderType: "OPTION_CLOSE", positionId: op.id },
        cashUsd: workingCash,
        portfolio: workingPortfolio,
        market,
        currentDay,
        feeDiscountRatio,
      });
      if (res.ok) {
        workingCash = res.cashUsd;
        workingPortfolio = res.portfolio;
        allLogs.push(...res.logs);
      }
    }

    if (!order.keepSpotLeg) {
      for (const sp of grpSpots) {
        const res = executeTradeOrder({
          order: {
            orderType: "SPOT",
            asset: sp.asset,
            side: "SELL",
            quantity: sp.quantity,
            positionId: sp.id,
          },
          cashUsd: workingCash,
          portfolio: workingPortfolio,
          market,
          currentDay,
          feeDiscountRatio,
        });
        if (res.ok) {
          workingCash = res.cashUsd;
          workingPortfolio = res.portfolio;
          allLogs.push(...res.logs);
        }
      }
    } else {
      // Unlink kept Spot back to normal Spot holding
      for (const sp of workingPortfolio.spots) {
        if (sp.strategyGroupId === order.strategyGroupId) {
          sp.strategyGroupId = undefined;
          sp.strategyTemplateId = undefined;
          sp.strategyNameTh = undefined;
          sp.strategyTag = "SPOT_HOLDING";
        }
      }
    }

    const netRealized = round2(
      allLogs.reduce((acc, l) => acc + l.realizedPnlUsd, 0)
    );

    return {
      ok: true,
      cashUsd: workingCash,
      portfolio: workingPortfolio,
      logs: allLogs,
      summaryMessageTh: `ปิดชุดกลยุทธ์ ${labelName} สำเร็จ! รับรู้ผลกำไร/ขาดทุนรวม ${
        netRealized >= 0 ? "+" : ""
      }$${netRealized.toFixed(2)} USD`,
    };
  }

  return {
    ok: false,
    error: "คำสั่งไม่ถูกต้อง",
    cashUsd: cash,
    portfolio: p,
    logs,
    summaryMessageTh: "",
  };
}

/**
 * Settles End-of-Day (POST_CLOSE) Portfolio Impacts:
 * 1. Perp Liquidations & Daily Funding Rate settlement
 * 2. Option Expiration ITM Cash Settlement
 * 3. Appends Daily NAV & Drawdown Snapshot + Attribution Tear Sheet
 */
export function settlePortfolioAtMarketClose(params: {
  day: number;
  cashUsd: number;
  initialCapital: number;
  highWaterMark: number;
  maxDrawdownPct: number;
  marketBefore: MarketSystemState;
  marketAfter: MarketSystemState;
  assetMoves: AssetMoveSummary[];
  portfolio: PortfolioState;
}): {
  cashUsd: number;
  highWaterMark: number;
  maxDrawdownPct: number;
  portfolio: PortfolioState;
  settlementSummary: DailySettlementSummary;
  settlementLogs: TradeAuditEntry[];
} {
  const {
    day,
    initialCapital,
    marketBefore,
    marketAfter,
    assetMoves,
  } = params;

  const metricsBefore = calculateHedgeFundMetrics({
    cashUsd: params.cashUsd,
    initialCapital,
    highWaterMark: params.highWaterMark,
    recordedMaxDrawdownPct: params.maxDrawdownPct,
    currentDay: day - 1,
    market: marketBefore,
    portfolio: params.portfolio,
  });

  let cash = params.cashUsd;
  const p: PortfolioState = {
    ...params.portfolio,
    spots: params.portfolio.spots.map((s) => ({ ...s })),
    perps: params.portfolio.perps.map((pp) => ({ ...pp })),
    options: params.portfolio.options.map((op) => ({ ...op })),
    navHistory: [...params.portfolio.navHistory],
  };
  const settlementLogs: TradeAuditEntry[] = [];

  // 1. Settle Perp Funding & Check Liquidations against Day's High/Low/Close
  let fundingNetUsd = 0;
  let liquidatedPerpsCount = 0;
  const survivingPerps: PerpPosition[] = [];

  for (const pp of p.perps) {
    const feedAfter = marketAfter.feeds[pp.asset];
    const lastBar = feedAfter.history[feedAfter.history.length - 1];
    const breachedLong =
      pp.side === "LONG" &&
      (lastBar.low <= pp.liquidationPrice ||
        feedAfter.spotPrice <= pp.liquidationPrice);
    const breachedShort =
      pp.side === "SHORT" &&
      (lastBar.high >= pp.liquidationPrice ||
        feedAfter.spotPrice >= pp.liquidationPrice);

    if (breachedLong || breachedShort) {
      liquidatedPerpsCount += 1;
      const loss = -pp.marginUsd;
      p.realizedPerpPnl = round2(p.realizedPerpPnl + loss);
      recordRealizedCloseStats(p, loss);
      settlementLogs.push({
        instrumentType: "PERP",
        asset: pp.asset,
        action: "LIQUIDATED",
        strategyTag: pp.strategyTag,
        quantity: pp.quantity,
        priceUsd: pp.liquidationPrice,
        notionalUsd: round2(pp.quantity * pp.liquidationPrice),
        realizedPnlUsd: loss,
        notes: `ถูกบังคับล้างพอร์ต (Liquidation) ${pp.side} PERP ${pp.asset} (${pp.leverage}x) สูญเสีย Margin -$${pp.marginUsd.toFixed(
          2
        )}`,
      });
    } else {
      const notional = pp.quantity * feedAfter.spotPrice;
      const dir = pp.side === "LONG" ? 1 : -1;
      // Positive funding rate -> Long pays Short; Negative -> Short pays Long
      const fundingCashflow = round2(
        -dir * notional * feedAfter.fundingRateDaily
      );
      cash = round2(cash + fundingCashflow);
      pp.cumulativeFundingUsd = round2(
        pp.cumulativeFundingUsd + fundingCashflow
      );
      p.cumulativeFundingUsd = round2(
        p.cumulativeFundingUsd + fundingCashflow
      );
      fundingNetUsd = round2(fundingNetUsd + fundingCashflow);
      survivingPerps.push(pp);
    }
  }
  p.perps = survivingPerps;

  // 2. Settle Expiring Options (expiryDay <= day) via Cash Settlement
  let expiredOptionsCount = 0;
  const survivingOptions: OptionPosition[] = [];

  for (const op of p.options) {
    if (op.expiryDay <= day) {
      expiredOptionsCount += 1;
      const settleSpot = marketAfter.feeds[op.asset].spotPrice;
      const intrinsic =
        op.right === "CALL"
          ? Math.max(0, settleSpot - op.strike)
          : Math.max(0, op.strike - settleSpot);

      let realized = 0;
      if (op.side === "LONG") {
        const payout = round2(intrinsic * op.quantity);
        realized = round2((intrinsic - op.entryPremium) * op.quantity);
        cash = round2(cash + payout);
      } else {
        const liability = round2(intrinsic * op.quantity);
        realized = round2((op.entryPremium - intrinsic) * op.quantity);
        cash = round2(cash + op.collateralLockedUsd - liability);
      }

      p.realizedOptionPnl = round2(p.realizedOptionPnl + realized);
      recordRealizedCloseStats(p, realized);

      settlementLogs.push({
        instrumentType: "OPTION",
        asset: op.asset,
        action: intrinsic > 0 ? "EXPIRE_ITM_SETTLE" : "EXPIRE_WORTHLESS",
        strategyTag: op.strategyTag,
        quantity: op.quantity,
        priceUsd: round2(intrinsic),
        notionalUsd: round2(intrinsic * op.quantity),
        realizedPnlUsd: realized,
        notes: `หมดอายุสัญญา ${op.side} ${op.right} ${op.asset} Strike $${op.strike} (ราคาปิด $${settleSpot.toFixed(
          2
        )}) สรุป P&L ${realized >= 0 ? "+" : ""}$${realized.toFixed(2)}`,
      });
    } else {
      survivingOptions.push(op);
    }
  }
  p.options = survivingOptions;

  // 3. Recompute Hedge Fund Metrics After Close
  const metricsAfter = calculateHedgeFundMetrics({
    cashUsd: cash,
    initialCapital,
    highWaterMark: params.highWaterMark,
    recordedMaxDrawdownPct: params.maxDrawdownPct,
    currentDay: day,
    market: marketAfter,
    portfolio: p,
  });

  const prevNav = metricsBefore.navUsd;
  const dailyPnlUsd = round2(metricsAfter.navUsd - prevNav);
  const dailyPnlPct =
    prevNav > 0 ? round2((dailyPnlUsd / prevNav) * 100) : 0;

  // Equal-weight 10-commodity benchmark index
  let avgAssetCumRet = 0;
  for (const code of COMMODITY_ORDER) {
    const cur = marketAfter.feeds[code].spotPrice;
    const init = COMMODITIES[code].initialPriceUsd;
    avgAssetCumRet += (cur - init) / init;
  }
  avgAssetCumRet /= COMMODITY_ORDER.length;
  const benchmarkNavUsd = round2(initialCapital * (1 + avgAssetCumRet));

  const spotExposureUsd = round2(
    p.spots.reduce(
      (sum, s) => sum + s.quantity * marketAfter.feeds[s.asset].spotPrice,
      0
    )
  );
  const perpNotionalUsd = round2(
    p.perps.reduce(
      (sum, pp) => sum + pp.quantity * marketAfter.feeds[pp.asset].spotPrice,
      0
    )
  );
  const optionNetValueUsd = round2(metricsAfter.unrealizedOptionPnl);

  p.navHistory.push({
    day,
    navUsd: metricsAfter.navUsd,
    cashUsd: cash,
    drawdownPct: metricsAfter.currentDrawdownPct,
    dailyReturnPct: dailyPnlPct,
    spotExposureUsd,
    perpNotionalUsd,
    optionNetValueUsd,
    benchmarkNavUsd,
  });

  const spotPnlChange = round2(
    metricsAfter.unrealizedSpotPnl +
      p.realizedSpotPnl -
      (metricsBefore.unrealizedSpotPnl + params.portfolio.realizedSpotPnl)
  );
  const perpPnlChange = round2(
    metricsAfter.unrealizedPerpPnl +
      p.realizedPerpPnl -
      (metricsBefore.unrealizedPerpPnl + params.portfolio.realizedPerpPnl)
  );
  const optionPnlChange = round2(
    metricsAfter.unrealizedOptionPnl +
      p.realizedOptionPnl -
      (metricsBefore.unrealizedOptionPnl + params.portfolio.realizedOptionPnl)
  );

  // Pick biggest mover for educational takeaway
  const sortedMoves = [...assetMoves].sort(
    (a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)
  );
  const topMover = sortedMoves[0];
  let keyTakeawayTh = `ตลาดเคลื่อนไหวผันผวนนำโดย ${topMover.asset} (${
    topMover.changePct >= 0 ? "+" : ""
  }${topMover.changePct.toFixed(2)}%) `;
  if (liquidatedPerpsCount > 0) {
    keyTakeawayTh += `— วันนี้พอร์ตถูกบังคับชำระบัญชี Perp ${liquidatedPerpsCount} สัญญา! การใช้ Option Spread จะช่วยป้องกันไม่ให้ถูกล้างพอร์ตกลางทาง`;
  } else if (dailyPnlUsd > 0) {
    keyTakeawayTh += `— พอร์ตทำกำไรสุทธิ +$${dailyPnlUsd.toFixed(
      2
    )} รักษาวินัยการจำกัด Max Drawdown ต่อไป!`;
  } else if (dailyPnlUsd < 0) {
    keyTakeawayTh += `— พอร์ตย่อตัว $${dailyPnlUsd.toFixed(
      2
    )} ตรวจสอบค่า Delta และพิจารณาใช้ Protective Put หรือ Collar หากถือสินทรัพย์ข้ามคืน`;
  } else {
    keyTakeawayTh += `— พอร์ตถือเงินสดปลอดภัย เตรียมวิเคราะห์ข่าวเช้าวันพรุ่งนี้เพื่อวางกลยุทธ์ที่ได้เปรียบ`;
  }

  const settlementSummary: DailySettlementSummary = {
    day,
    navBefore: prevNav,
    navAfter: metricsAfter.navUsd,
    dailyPnlUsd,
    dailyPnlPct,
    spotPnlChange,
    perpPnlChange,
    fundingNetUsd,
    optionPnlChange,
    expiredOptionsCount,
    liquidatedPerpsCount,
    assetMoves,
    keyTakeawayTh,
  };

  return {
    cashUsd: cash,
    highWaterMark: metricsAfter.highWaterMarkUsd,
    maxDrawdownPct: metricsAfter.maxDrawdownPct,
    portfolio: p,
    settlementSummary,
    settlementLogs,
  };
}
