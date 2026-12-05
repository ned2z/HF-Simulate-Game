"use client";

import { PayoffChart } from "@/components/terminal/PayoffChart";
import {
  calculateBlackScholes,
  getStrikeSkewedVol,
  SimulatedLeg,
  simulatePayoffDiagram,
} from "@/trade-system/black-scholes";
import {
  ASSET_VISUAL_COLORS,
  COMMODITIES,
} from "@/trade-system/commodities";
import { evaluateOptionMark } from "@/trade-system/hedge-fund-metrics";
import {
  CommodityCode,
  MarketSystemState,
  OptionPosition,
  PerpPosition,
  SpotPosition,
  TradeOrderPayload,
} from "@/trade-system/types";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";

export interface InspectableOrderBundle {
  titleTh: string;
  subtitleTh: string;
  asset: CommodityCode;
  openedDay: number;
  entrySpotPrice: number;
  entryImpliedVol: number;
  strategyGroupId?: string;
  spots: SpotPosition[];
  perps: PerpPosition[];
  options: OptionPosition[];
}

interface OrderOutcomeInspectorModalProps {
  bundle: InspectableOrderBundle | null;
  market: MarketSystemState;
  currentDay: number;
  canTrade: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onExecuteOrder: (order: TradeOrderPayload) => Promise<void>;
}

/**
 * Outer guard component ensures hooks inside OrderOutcomeInspectorInner
 * always execute in a deterministic order (fixes React Rules of Hooks crash).
 */
export function OrderOutcomeInspectorModal(
  props: OrderOutcomeInspectorModalProps
) {
  if (!props.bundle) return null;
  const feed = props.market?.feeds?.[props.bundle.asset];
  if (!feed) return null;

  const instanceKey =
    props.bundle.strategyGroupId ||
    `${props.bundle.asset}_${props.bundle.openedDay}_${props.bundle.titleTh}`;

  return (
    <OrderOutcomeInspectorInner
      key={instanceKey}
      bundle={props.bundle}
      market={props.market}
      currentDay={props.currentDay}
      canTrade={props.canTrade}
      isSubmitting={props.isSubmitting}
      onClose={props.onClose}
      onExecuteOrder={props.onExecuteOrder}
    />
  );
}

interface InnerProps {
  bundle: InspectableOrderBundle;
  market: MarketSystemState;
  currentDay: number;
  canTrade: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onExecuteOrder: (order: TradeOrderPayload) => Promise<void>;
}

function OrderOutcomeInspectorInner({
  bundle,
  market,
  currentDay,
  canTrade,
  isSubmitting,
  onClose,
  onExecuteOrder,
}: InnerProps) {
  const [simMovePct, setSimMovePct] = useState<number>(0);
  const [simHorizon, setSimHorizon] = useState<"TODAY" | "HALF" | "EXPIRY">(
    "EXPIRY"
  );
  const [simIvShift, setSimIvShift] = useState<number>(0); // -0.10, 0, +0.10

  const asset = bundle.asset;
  const spec = COMMODITIES[asset] ?? COMMODITIES.GOLD;
  const theme = ASSET_VISUAL_COLORS[asset] ?? ASSET_VISUAL_COLORS.GOLD;
  const feed = market.feeds[asset];
  const currentSpot = Math.max(0.01, feed?.spotPrice ?? spec.initialPriceUsd);
  const currentIv = Math.max(0.06, feed?.impliedVol ?? spec.baseAnnualVol);
  const riskFreeRate = market.riskFreeRate ?? 0.045;

  const entrySpot = Math.max(0.01, bundle.entrySpotPrice || currentSpot);
  const entryIv = Math.max(0.06, bundle.entryImpliedVol || spec.baseAnnualVol);
  const spotMoveSinceEntryPct = ((currentSpot - entrySpot) / entrySpot) * 100;
  const ivDiffPts = (currentIv - entryIv) * 100;
  const daysHeld = Math.max(0, currentDay - bundle.openedDay);

  const simulatedPrice = Math.max(
    0.05,
    Number((currentSpot * (1 + simMovePct / 100)).toFixed(2))
  );
  const effectiveSimIv = Math.max(0.06, Math.min(2.0, currentIv + simIvShift));

  const minRemainingDte =
    bundle.options.length > 0
      ? Math.max(
          0,
          Math.min(...bundle.options.map((o) => o.expiryDay - currentDay))
        )
      : 10;

  // Evaluate single price/horizon/IV P&L across a leg
  const calcOptionPnlAt = (
    op: OptionPosition,
    targetPrice: number,
    horizon: "TODAY" | "HALF" | "EXPIRY",
    baseIv: number
  ) => {
    const fullDte = Math.max(0, op.expiryDay - currentDay);
    const simDte =
      horizon === "EXPIRY"
        ? 0
        : horizon === "HALF"
        ? Math.max(0, Math.round(fullDte * 0.5))
        : fullDte;
    const dir = op.side === "LONG" ? 1 : -1;
    if (simDte <= 0) {
      const intrinsic =
        op.right === "CALL"
          ? Math.max(0, targetPrice - op.strike)
          : Math.max(0, op.strike - targetPrice);
      return {
        markPx: intrinsic,
        pnl: Math.round(dir * (intrinsic - op.entryPremium) * op.quantity * 100) / 100,
      };
    }
    const bs = calculateBlackScholes(
      targetPrice,
      op.strike,
      simDte,
      getStrikeSkewedVol(baseIv, currentSpot, op.strike),
      riskFreeRate,
      op.right
    );
    return {
      markPx: bs.fairPrice,
      pnl: Math.round(dir * (bs.fairPrice - op.entryPremium) * op.quantity * 100) / 100,
    };
  };

  // Evaluate every leg's current live P&L, simulated future P&L & Greeks
  const legEvaluations = useMemo(() => {
    const items: Array<{
      id: string;
      labelTh: string;
      typeBadge: string;
      badgeColor: string;
      entryPx: number;
      markPx: number;
      simMarkPx: number;
      qty: number;
      pnlUsd: number;
      simPnlUsd: number;
      delta: number;
      theta: number;
      roleExplanationTh: string;
      isLiquidatedAtSim?: boolean;
    }> = [];

    for (const sp of bundle.spots) {
      const pnl = (currentSpot - sp.avgEntryPrice) * sp.quantity;
      const simPnl = (simulatedPrice - sp.avgEntryPrice) * sp.quantity;
      items.push({
        id: sp.id,
        labelTh: `ถือครอง ${sp.asset} Spot × ${sp.quantity}`,
        typeBadge: "SPOT 1x",
        badgeColor: "#10B981",
        entryPx: sp.avgEntryPrice,
        markPx: currentSpot,
        simMarkPx: simulatedPrice,
        qty: sp.quantity,
        pnlUsd: pnl,
        simPnlUsd: simPnl,
        delta: sp.quantity,
        theta: 0,
        roleExplanationTh:
          "รับผลได้-เสียตามราคาตลาดจริงแบบ 1 ต่อ 1 ไม่มีวันหมดอายุและไม่โดนล้างพอร์ต",
      });
    }

    for (const pp of bundle.perps) {
      const dir = pp.side === "LONG" ? 1 : -1;
      const pnl = dir * (currentSpot - pp.entryPrice) * pp.quantity;
      const rawSim = dir * (simulatedPrice - pp.entryPrice) * pp.quantity;
      const isLiq =
        (pp.side === "LONG" && simulatedPrice <= pp.liquidationPrice) ||
        (pp.side === "SHORT" && simulatedPrice >= pp.liquidationPrice);
      const simPnl = isLiq ? -pp.marginUsd : Math.max(-pp.marginUsd, rawSim);

      items.push({
        id: pp.id,
        labelTh: `${pp.side} PERP ${pp.asset} (${pp.leverage}x) × ${pp.quantity}`,
        typeBadge: `PERP ${pp.leverage}x`,
        badgeColor: pp.side === "LONG" ? "#00E676" : "#FF4766",
        entryPx: pp.entryPrice,
        markPx: currentSpot,
        simMarkPx: simulatedPrice,
        qty: pp.quantity,
        pnlUsd: pnl,
        simPnlUsd: simPnl,
        delta: dir * pp.quantity,
        theta: 0,
        isLiquidatedAtSim: isLiq,
        roleExplanationTh:
          pp.side === "LONG"
            ? `กำไรเมื่อกราฟขึ้น (⚠️ จุดบังคับล้างพอร์ต $${pp.liquidationPrice.toFixed(
                2
              )})`
            : `กำไรเมื่อกราฟลง (⚠️ จุดบังคับล้างพอร์ต $${pp.liquidationPrice.toFixed(
                2
              )})`,
      });
    }

    for (const op of bundle.options) {
      const ev = evaluateOptionMark(op, market, currentDay);
      const simEval = calcOptionPnlAt(
        op,
        simulatedPrice,
        simHorizon,
        effectiveSimIv
      );

      let role = "";
      if (op.side === "LONG" && op.right === "PUT") {
        role = `🛡️ เกราะประกันขาลง! ยิ่งกราฟร่วงต่ำกว่า $${op.strike} ขานี้ยิ่งบวกแรงช่วยพยุงพอร์ต`;
      } else if (op.side === "LONG" && op.right === "CALL") {
        role = `🚀 หัวหอกขาขึ้น! ยิ่งกราฟพุ่งเหนือ $${op.strike} กำไรยิ่งโตโดยจำกัดขาดทุนแค่ค่าพรีเมียม`;
      } else if (op.side === "SHORT" && op.right === "CALL") {
        role = `💰 ขาขายรับพรีเมียมช่วยลดต้นทุน (แต่ล็อกเพดานกำไรขาขึ้นไว้แถว $${op.strike})`;
      } else {
        role = `💰 ขาขายรับพรีเมียมเมื่อราคายืนเหนือ $${op.strike} (ช่วยลดต้นทุน Spread)`;
      }

      items.push({
        id: op.id,
        labelTh: `${op.side} ${op.right} Strike $${op.strike} × ${op.quantity} (เหลือ ${ev.dte}d)`,
        typeBadge: `${op.side} ${op.right}`,
        badgeColor: op.side === "LONG" ? "#00D4FF" : "#FF9900",
        entryPx: op.entryPremium,
        markPx: ev.markPrice,
        simMarkPx: simEval.markPx,
        qty: op.quantity,
        pnlUsd: ev.unrealizedPnl,
        simPnlUsd: simEval.pnl,
        delta: ev.delta,
        theta: ev.theta,
        roleExplanationTh: role,
      });
    }

    return items;
  }, [
    bundle,
    currentSpot,
    simulatedPrice,
    simHorizon,
    effectiveSimIv,
    market,
    currentDay,
  ]);

  const totalCurrentPnl = legEvaluations.reduce((s, l) => s + l.pnlUsd, 0);
  const totalSimulatedPnl = legEvaluations.reduce((s, l) => s + l.simPnlUsd, 0);
  const simulatedDeltaVsNow = totalSimulatedPnl - totalCurrentPnl;
  const netDelta = legEvaluations.reduce((s, l) => s + l.delta, 0);
  const netTheta = legEvaluations.reduce((s, l) => s + l.theta, 0);
  const anyLiquidatedAtSim = legEvaluations.some((l) => l.isLiquidatedAtSim);

  // Helper to evaluate total bundle P&L for the 5 quick scenario cards
  const evaluateBundleAtPrice = (
    targetPrice: number,
    horizon: "TODAY" | "HALF" | "EXPIRY",
    baseIv: number
  ): number => {
    let pnl = 0;
    for (const sp of bundle.spots) {
      pnl += (targetPrice - sp.avgEntryPrice) * sp.quantity;
    }
    for (const pp of bundle.perps) {
      const dir = pp.side === "LONG" ? 1 : -1;
      const isLiq =
        (pp.side === "LONG" && targetPrice <= pp.liquidationPrice) ||
        (pp.side === "SHORT" && targetPrice >= pp.liquidationPrice);
      const raw = dir * (targetPrice - pp.entryPrice) * pp.quantity;
      pnl += isLiq ? -pp.marginUsd : Math.max(-pp.marginUsd, raw);
    }
    for (const op of bundle.options) {
      pnl += calcOptionPnlAt(op, targetPrice, horizon, baseIv).pnl;
    }
    return Math.round(pnl * 100) / 100;
  };

  // Build PayoffChart curve using ACTUAL entry prices
  const payoffAnalysis = useMemo(() => {
    const simLegs: SimulatedLeg[] = [];
    for (const sp of bundle.spots) {
      simLegs.push({
        kind: "SPOT",
        side: "LONG",
        quantity: sp.quantity,
        entryPrice: sp.avgEntryPrice,
      });
    }
    for (const pp of bundle.perps) {
      simLegs.push({
        kind: "SPOT",
        side: pp.side,
        quantity: pp.quantity,
        entryPrice: pp.entryPrice,
      });
    }
    for (const op of bundle.options) {
      simLegs.push({
        kind: "OPTION",
        side: op.side,
        right: op.right,
        strike: op.strike,
        daysToExpiry: Math.max(1, op.expiryDay - currentDay),
        quantity: op.quantity,
        entryPrice: op.entryPremium,
      });
    }
    if (simLegs.length === 0) return null;
    return simulatePayoffDiagram({
      asset,
      spotPrice: currentSpot,
      impliedVol: effectiveSimIv,
      riskFreeRate,
      legs: simLegs,
    });
  }, [bundle, asset, currentSpot, effectiveSimIv, riskFreeRate, currentDay]);

  // 5 Beginner-Friendly Direction Cards
  const fiveScenarios = useMemo(() => {
    const defs = [
      {
        labelTh: "ดิ่งหนัก -12%",
        pct: -12,
        icon: "📉",
        descTh: "เกิดวิกฤต / ข่าวร้ายทุบราคา",
      },
      {
        labelTh: "ย่อตัว -5%",
        pct: -5,
        icon: "↘️",
        descTh: "แรงขายทำกำไรระยะสั้น",
      },
      {
        labelTh: "นิ่งที่เดิม 0%",
        pct: 0,
        icon: "➡️",
        descTh: "กราฟออกข้าง (วัดผลค่าเวลา)",
      },
      {
        labelTh: "ปรับขึ้น +5%",
        pct: 5,
        icon: "↗️",
        descTh: "ขยับขึ้นตามกรอบเป้าหมาย",
      },
      {
        labelTh: "พุ่งแรง +12%",
        pct: 12,
        icon: "🚀",
        descTh: "ข่าวดีหนุนแรงทะลุแนวต้าน",
      },
    ];
    return defs.map((sc) => {
      const px = Math.max(
        0.05,
        Number((currentSpot * (1 + sc.pct / 100)).toFixed(2))
      );
      const pnl = evaluateBundleAtPrice(px, simHorizon, effectiveSimIv);
      return { ...sc, targetPx: px, simPnl: pnl };
    });
  }, [currentSpot, simHorizon, effectiveSimIv, bundle]);

  // Historical Price Bars Since Entry (with context bars before openedDay)
  const journeyBars = useMemo(() => {
    const hist = feed?.history ?? [];
    if (hist.length === 0) {
      return [{ day: currentDay, close: currentSpot }];
    }
    const startFromDay = bundle.openedDay - 4;
    const filtered = hist.filter((b) => b.day >= startFromDay);
    const chosen = filtered.length >= 3 ? filtered : hist.slice(-10);
    return chosen.map((b) => ({ day: b.day, close: b.close }));
  }, [feed?.history, bundle.openedDay, currentDay, currentSpot]);

  // Plain-language Direction Impact Summary
  const directionInsightTh = useMemo(() => {
    const upPnl = fiveScenarios[4]?.simPnl ?? 0;
    const flatPnl = fiveScenarios[2]?.simPnl ?? 0;
    const downPnl = fiveScenarios[0]?.simPnl ?? 0;

    if (upPnl > 0 && downPnl > 0 && flatPnl < 0) {
      return "กลยุทธ์นี้ทำกำไรเมื่อกราฟ 'ระเบิดแรง' ไปทางใดก็ได้ (ทั้งขึ้นหรือลง) แต่จะค่อยๆ เสียค่าเวลาหากราคานิ่งอยู่ที่เดิม";
    }
    if (flatPnl > 0 && upPnl < 0 && downPnl < 0) {
      return "กลยุทธ์นี้ทำกำไรเมื่อกราฟ 'แกว่งสงบอยู่ในกรอบ' เพื่อกินค่าเสื่อมเวลา (Theta) และจะเริ่มเสียเปรียบหากราคาพุ่งหรือดิ่งหลุดกรอบแรง";
    }
    if (upPnl > downPnl) {
      const protectedDown =
        bundle.options.some((o) => o.side === "LONG" && o.right === "PUT") ||
        bundle.spots.length === 0;
      return protectedDown
        ? `กลยุทธ์นี้ได้เปรียบเมื่อกราฟ ${asset} ปรับตัว 'ขาขึ้น' พร้อมมีเกราะจำกัดขาดทุนฝั่งขาลงเอาไว้แล้ว!`
        : `ออเดอร์นี้ได้เปรียบเมื่อกราฟ ${asset} ปรับตัว 'ขาขึ้น' แต่ยังไม่มีประกันขาลง (หากราคาร่วงแรงจะขาดทุนตามจริง)`;
    }
    return `กลยุทธ์นี้ได้เปรียบเมื่อกราฟ ${asset} ปรับตัว 'ขาลง' (กำไรเพิ่มเมื่อราคาลดลงจาก $${currentSpot.toFixed(
      1
    )})`;
  }, [fiveScenarios, asset, currentSpot, bundle.options, bundle.spots.length]);

  // Automated Tactical Verdict
  const tacticalVerdict = useMemo(() => {
    const activeImpacts = (market.activeNewsToday ?? []).flatMap((n) =>
      n.directImpacts.filter((i) => i.asset === asset)
    );
    const newsDrift = activeImpacts.reduce(
      (sum, i) => sum + i.priceDriftPct,
      0
    );

    if (totalCurrentPnl >= 25 && minRemainingDte <= 3) {
      return {
        badge: "✅ แนะนำ: TAKE PROFIT (ขายล็อกกำไร)",
        color: "#00E676",
        reasonTh: `ออเดอร์ชุดนี้มีกำไรสะสม +$${totalCurrentPnl.toFixed(
          2
        )} และเหลือเวลาอีกเพียง ${minRemainingDte} วันก่อนหมดอายุ แนะนำล็อกกำไรเข้าพอร์ตตอนนี้เพื่อป้องกันความเสี่ยงราคากลับตัววันท้ายๆ`,
      };
    }
    if (
      (netDelta > 0.15 && newsDrift <= -2.5) ||
      (netDelta < -0.15 && newsDrift >= 2.5)
    ) {
      return {
        badge:
          totalCurrentPnl >= 0
            ? "💰 แนะนำ: TAKE PROFIT ก่อนข่าวสวนทางทำงาน!"
            : "✂️ แนะนำ: CUT LOSS / ปรับกลยุทธ์ด่วน!",
        color: totalCurrentPnl >= 0 ? "#00E676" : "#FF4766",
        reasonTh: `สถานะของคุณอยู่ฝั่ง ${
          netDelta > 0 ? "ขาขึ้น (+Delta)" : "ขาลง (-Delta)"
        } แต่ข่าวด่วนประจำวันนี้ส่งแรงกดดันสวนทาง การปิดเก็บเงินสดหรือจำกัดความเสียหายก่อนกดปิดตลาดวันนี้เป็นวินัยสำคัญของกองทุน Hedge Fund!`,
      };
    }
    if (totalCurrentPnl <= -45 && bundle.perps.length > 0) {
      return {
        badge: "✂️ แนะนำ: CUT LOSS ลดความเสี่ยงล้างพอร์ต",
        color: "#FF4766",
        reasonTh: `สัญญา Perp ขาดทุนสะสม $${totalCurrentPnl.toFixed(
          2
        )} ควรพิจารณาตัดขาดทุนเพื่อรักษาเงินต้น แล้วเปลี่ยนมาใช้กลยุทธ์ Option Spread ที่จำกัดเพดานขาดทุนแทน`,
      };
    }
    return {
      badge: "🛡️ แนะนำ: HOLD / ถือรันตามแผนกลยุทธ์",
      color: "#00D4FF",
      reasonTh:
        totalCurrentPnl >= 0
          ? `ขณะนี้พอร์ตบวกอยู่ +$${totalCurrentPnl.toFixed(
              2
            )} โครงสร้างกลยุทธ์ยังทำงานได้ดีและมีเวลาเหลืออีก ${minRemainingDte} วัน สามารถกดปุ่ม 'ถัดไป' เพื่อข้ามเวลาดูผลเฉลยจากข่าวต่อได้`
          : `ขณะนี้พอร์ตย่อตัวเล็กน้อย $${totalCurrentPnl.toFixed(
              2
            )} แต่ความเสี่ยงยังอยู่ภายใต้กรอบที่วางไว้ ลองลากสไลเดอร์ด้านบนดูจุดคุ้มทุนเพื่อวางแผน Take Profit / Cut Loss`,
    };
  }, [
    market.activeNewsToday,
    asset,
    totalCurrentPnl,
    minRemainingDte,
    netDelta,
    bundle.perps.length,
  ]);

  const handleCloseEntireBundle = async () => {
    if (bundle.strategyGroupId) {
      await onExecuteOrder({
        orderType: "STRATEGY_CLOSE",
        strategyGroupId: bundle.strategyGroupId,
        keepSpotLeg: false,
      });
      onClose();
      return;
    }
    if (bundle.options[0]) {
      await onExecuteOrder({
        orderType: "OPTION_CLOSE",
        positionId: bundle.options[0].id,
      });
    } else if (bundle.perps[0]) {
      await onExecuteOrder({
        orderType: "PERP_CLOSE",
        positionId: bundle.perps[0].id,
      });
    } else if (bundle.spots[0]) {
      await onExecuteOrder({
        orderType: "SPOT",
        asset: bundle.spots[0].asset,
        side: "SELL",
        quantity: bundle.spots[0].quantity,
        positionId: bundle.spots[0].id,
      });
    }
    onClose();
  };

  // Trajectory + Projected Future Dotted Line SVG Geometry
  const trajW = 600;
  const trajH = 165;
  const padL = 46;
  const padR = 54;
  const histSpanW = (trajW - padL - padR) * 0.72; // 72% actual history, 28% future projection cone!
  const projEndX = trajW - padR;

  const allTrajPrices = [
    ...journeyBars.map((b) => b.close),
    entrySpot,
    currentSpot,
    simulatedPrice,
    ...bundle.options.map((o) => o.strike),
    ...bundle.perps.map((p) => p.liquidationPrice),
  ].filter((v) => Number.isFinite(v) && v > 0);

  const rawMinP = Math.min(...allTrajPrices);
  const rawMaxP = Math.max(...allTrajPrices);
  const pPad = Math.max(currentSpot * 0.02, (rawMaxP - rawMinP) * 0.14);
  const minTrajP = Math.max(0.01, rawMinP - pPad);
  const maxTrajP = rawMaxP + pPad;

  const toTrajX = (i: number) =>
    journeyBars.length <= 1
      ? padL + histSpanW
      : padL + (i / (journeyBars.length - 1)) * histSpanW;

  const toTrajY = (p: number) =>
    18 +
    (trajH - 40) -
    ((p - minTrajP) / Math.max(0.01, maxTrajP - minTrajP)) * (trajH - 40);

  const histPoints = journeyBars
    .map((b, i) => `${toTrajX(i).toFixed(1)},${toTrajY(b.close).toFixed(1)}`)
    .join(" ");
  const nowX = padL + histSpanW;
  const nowY = toTrajY(currentSpot);
  const projY = toTrajY(simulatedPrice);

  const modalContent = (
    <div
      className="fixed inset-0 z-[70] bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl border-2 shadow-2xl flex flex-col overflow-hidden animate-game-window"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: theme.hex,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER */}
        <div
          className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: "var(--bbg-panel-alt)",
            borderColor: "var(--bbg-border)",
          }}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="px-3 py-1 rounded-lg font-mono-num text-sm font-extrabold"
              style={{
                backgroundColor: theme.bgSoft,
                color: theme.hex,
                border: `1.5px solid ${theme.hex}`,
              }}
            >
              {theme.emoji} {asset}
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">
                {bundle.titleTh}
              </h3>
              <p
                className="text-xs font-mono-num"
                style={{ color: "var(--bbg-muted)" }}
              >
                {bundle.subtitleTh} • เปิด Day {bundle.openedDay} → ปัจจุบัน Day{" "}
                {currentDay} (ถือมาแล้ว {daysHeld} วัน)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl border text-sm font-bold flex items-center gap-1.5 cursor-pointer hover:bg-rose-500/20"
            style={{ borderColor: "var(--bbg-border)" }}
          >
            <X className="w-4 h-4" /> ปิดหน้าต่างวิเคราะห์
          </button>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* QUICK DIRECTION INSIGHT STRIP */}
          <div
            className="rounded-xl border px-4 py-3 flex items-start gap-2.5 text-sm"
            style={{
              backgroundColor: theme.bgSoft,
              borderColor: theme.borderSoft,
            }}
          >
            <Compass
              className="w-5 h-5 shrink-0 mt-0.5"
              style={{ color: theme.hex }}
            />
            <div>
              <strong style={{ color: theme.hex }}>
                สรุปธรรมชาติของออเดอร์นี้:{" "}
              </strong>
              <span>{directionInsightTh}</span>
            </div>
          </div>

          {/* SECTION 1: ACTUAL PATH SINCE ENTRY + FUTURE PROJECTION CONE */}
          <div
            className="rounded-xl border p-4 space-y-4"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5" style={{ color: theme.hex }} />
                <h4 className="font-bold text-base">
                  1. เส้นทางกราฟจริง (Entry → วันนี้) & เส้นจำลองอนาคต (Projected Path)
                </h4>
              </div>

              <div className="flex items-center gap-2.5 font-mono-num text-sm">
                <span>
                  จุดเปิด: <strong>${entrySpot.toFixed(2)}</strong>
                </span>
                <ArrowRight
                  className="w-4 h-4"
                  style={{ color: "var(--bbg-muted)" }}
                />
                <span>
                  วันนี้: <strong>${currentSpot.toFixed(2)}</strong> (
                  <strong
                    style={{
                      color:
                        spotMoveSinceEntryPct >= 0
                          ? "var(--bbg-up)"
                          : "var(--bbg-down)",
                    }}
                  >
                    {spotMoveSinceEntryPct >= 0 ? "+" : ""}
                    {spotMoveSinceEntryPct.toFixed(2)}%
                  </strong>
                  )
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              {/* Trajectory + Future Projection SVG */}
              <div
                className="lg:col-span-7 rounded-xl border p-2.5"
                style={{
                  backgroundColor: "var(--bbg-panel-solid)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <svg viewBox={`0 0 ${trajW} ${trajH}`} className="w-full h-auto">
                  {/* Future Simulation Zone Tint */}
                  <rect
                    x={nowX}
                    y={12}
                    width={projEndX - nowX}
                    height={trajH - 34}
                    fill="rgba(0, 212, 255, 0.06)"
                  />
                  <line
                    x1={nowX}
                    y1={12}
                    x2={nowX}
                    y2={trajH - 22}
                    stroke="#334155"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />
                  <text
                    x={(nowX + projEndX) / 2}
                    y={24}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#38BDF8"
                    className="font-mono-num font-bold"
                  >
                    โซนจำลองอนาคต
                  </text>

                  {/* Entry Spot Horizontal Line */}
                  <line
                    x1={padL}
                    y1={toTrajY(entrySpot)}
                    x2={projEndX}
                    y2={toTrajY(entrySpot)}
                    stroke="#94A3B8"
                    strokeDasharray="4 3"
                    strokeWidth={1}
                  />
                  <text
                    x={padL + 3}
                    y={Math.max(14, toTrajY(entrySpot) - 4)}
                    fontSize="9.5"
                    fill="#94A3B8"
                    className="font-mono-num"
                  >
                    เปิด ${entrySpot.toFixed(1)}
                  </text>

                  {/* Option Strikes Reference Lines */}
                  {bundle.options.slice(0, 4).map((op) => (
                    <g key={op.id}>
                      <line
                        x1={padL}
                        y1={toTrajY(op.strike)}
                        x2={projEndX}
                        y2={toTrajY(op.strike)}
                        stroke={op.right === "PUT" ? "#F59E0B" : "#38BDF8"}
                        strokeDasharray="2 3"
                        strokeWidth={1}
                      />
                      <text
                        x={projEndX + 4}
                        y={toTrajY(op.strike) + 3}
                        fontSize="9"
                        fill={op.right === "PUT" ? "#F59E0B" : "#38BDF8"}
                        className="font-mono-num"
                      >
                        K${op.strike}
                      </text>
                    </g>
                  ))}

                  {/* Perp Liquidation Line */}
                  {bundle.perps.map((pp) => (
                    <g key={pp.id}>
                      <line
                        x1={padL}
                        y1={toTrajY(pp.liquidationPrice)}
                        x2={projEndX}
                        y2={toTrajY(pp.liquidationPrice)}
                        stroke="#FF4766"
                        strokeDasharray="2 2"
                        strokeWidth={1.3}
                      />
                      <text
                        x={projEndX + 4}
                        y={toTrajY(pp.liquidationPrice) + 3}
                        fontSize="9"
                        fill="#FF4766"
                        className="font-mono-num font-bold"
                      >
                        LIQ
                      </text>
                    </g>
                  ))}

                  {/* Actual Historical Price Path */}
                  {journeyBars.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={theme.hex}
                      strokeWidth={2.5}
                      points={histPoints}
                    />
                  )}

                  {/* Dashed Projected Future Path (Now -> Simulated Target Price!) */}
                  <line
                    x1={nowX}
                    y1={nowY}
                    x2={projEndX}
                    y2={projY}
                    stroke={
                      totalSimulatedPnl >= 0 ? "#00E676" : "#FF4766"
                    }
                    strokeWidth={2.6}
                    strokeDasharray="6 4"
                  />

                  {/* Mark Opened Day Dot */}
                  {journeyBars.map((b, i) => {
                    if (b.day !== bundle.openedDay) return null;
                    return (
                      <g key={`open_${i}`}>
                        <circle
                          cx={toTrajX(i)}
                          cy={toTrajY(b.close)}
                          r={5}
                          fill="#FF9900"
                          stroke="#05080F"
                          strokeWidth={1.5}
                        />
                        <text
                          x={toTrajX(i)}
                          y={trajH - 6}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#FF9900"
                          className="font-mono-num font-bold"
                        >
                          เปิด D{b.day}
                        </text>
                      </g>
                    );
                  })}

                  {/* Current Live Price Dot */}
                  <circle
                    cx={nowX}
                    cy={nowY}
                    r={5.5}
                    fill="#F8FAFC"
                    stroke={theme.hex}
                    strokeWidth={2}
                  />
                  <text
                    x={nowX}
                    y={trajH - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#F8FAFC"
                    className="font-mono-num font-bold"
                  >
                    วันนี้ D{currentDay}
                  </text>

                  {/* Projected Target Dot */}
                  <circle
                    cx={projEndX}
                    cy={projY}
                    r={6}
                    fill={totalSimulatedPnl >= 0 ? "#00E676" : "#FF4766"}
                    stroke="#05080F"
                    strokeWidth={1.5}
                  />
                  <text
                    x={projEndX}
                    y={trajH - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#38BDF8"
                    className="font-mono-num font-bold"
                  >
                    เป้า ${simulatedPrice.toFixed(0)}
                  </text>

                  {/* Y-axis Left Labels */}
                  <text
                    x={padL - 5}
                    y={22}
                    textAnchor="end"
                    fontSize="9"
                    fill="#94A3B8"
                    className="font-mono-num"
                  >
                    ${maxTrajP.toFixed(0)}
                  </text>
                  <text
                    x={padL - 5}
                    y={trajH - 22}
                    textAnchor="end"
                    fontSize="9"
                    fill="#94A3B8"
                    className="font-mono-num"
                  >
                    ${minTrajP.toFixed(0)}
                  </text>
                </svg>
              </div>

              {/* Plain-Thai Status Cards */}
              <div className="lg:col-span-5 space-y-2.5 text-sm">
                <div
                  className="rounded-xl border p-3 flex items-center justify-between font-mono-num"
                  style={{
                    backgroundColor: "var(--bbg-panel-solid)",
                    borderColor:
                      totalCurrentPnl >= 0 ? "var(--bbg-up)" : "var(--bbg-down)",
                  }}
                >
                  <span className="font-sans text-xs sm:text-sm">
                    กำไร/ขาดทุนจริงตอนนี้:
                  </span>
                  <span
                    className="text-lg font-extrabold"
                    style={{
                      color:
                        totalCurrentPnl >= 0
                          ? "var(--bbg-up)"
                          : "var(--bbg-down)",
                    }}
                  >
                    {totalCurrentPnl >= 0 ? "+" : ""}$
                    {totalCurrentPnl.toFixed(2)}
                  </span>
                </div>

                <div
                  className="rounded-xl border p-3 flex items-center justify-between font-mono-num"
                  style={{
                    backgroundColor: "var(--bbg-panel-solid)",
                    borderColor: "var(--bbg-secondary)",
                  }}
                >
                  <div className="font-sans text-xs sm:text-sm">
                    <div>
                      ผลจำลองหากราคาไปที่{" "}
                      <strong>${simulatedPrice.toFixed(1)}</strong>:
                    </div>
                    <div
                      className="text-[11px] font-mono-num"
                      style={{ color: "var(--bbg-muted)" }}
                    >
                      ({simMovePct >= 0 ? "+" : ""}
                      {simMovePct}% • {simHorizon === "EXPIRY" ? "วันหมดอายุ" : simHorizon === "HALF" ? "กลางอายุ" : "วันนี้"})
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className="text-lg font-extrabold"
                      style={{
                        color:
                          totalSimulatedPnl >= 0
                            ? "var(--bbg-up)"
                            : "var(--bbg-down)",
                      }}
                    >
                      {totalSimulatedPnl >= 0 ? "+" : ""}$
                      {totalSimulatedPnl.toFixed(2)}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{
                        color:
                          simulatedDeltaVsNow >= 0
                            ? "var(--bbg-up)"
                            : "var(--bbg-down)",
                      }}
                    >
                      เทียบตอนนี้: {simulatedDeltaVsNow >= 0 ? "+" : ""}$
                      {simulatedDeltaVsNow.toFixed(1)}
                    </div>
                  </div>
                </div>

                <div className="space-y-1 text-xs leading-relaxed pt-0.5">
                  <div className="flex items-start gap-1.5">
                    {spotMoveSinceEntryPct >= 0 ? (
                      <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <span>
                      <strong>Net Delta:</strong> {netDelta.toFixed(2)}{" "}
                      {netDelta > 0.1
                        ? "(บวกเมื่อกราฟขึ้น)"
                        : netDelta < -0.1
                        ? "(บวกเมื่อกราฟลง)"
                        : "(สมดุลสองทาง)"}
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>IV ปัจจุบัน:</strong> {(currentIv * 100).toFixed(1)}% (
                      {ivDiffPts >= 0 ? `+${ivDiffPts.toFixed(1)}` : ivDiffPts.toFixed(1)}
                      % จากตอนเปิด) • <strong>Theta:</strong>{" "}
                      {netTheta >= 0 ? "+" : ""}${netTheta.toFixed(2)}/วัน
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: INTERACTIVE WHAT-IF FUTURE DIRECTION SIMULATOR */}
          <div
            className="rounded-xl border-2 p-4 space-y-4"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-secondary)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass
                  className="w-5 h-5"
                  style={{ color: "var(--bbg-secondary)" }}
                />
                <h4 className="font-bold text-base">
                  2. ทดลองลากราคาในอนาคต (What-If Direction & IV Simulator)
                </h4>
              </div>

              {bundle.options.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: "TODAY", label: "วันนี้" },
                        { id: "HALF", label: "กลางอายุ" },
                        { id: "EXPIRY", label: "วันหมดอายุ" },
                      ] as const
                    ).map((hz) => (
                      <button
                        key={hz.id}
                        type="button"
                        onClick={() => setSimHorizon(hz.id)}
                        className="px-2.5 py-1 rounded border font-bold cursor-pointer"
                        style={{
                          borderColor:
                            simHorizon === hz.id
                              ? "var(--bbg-secondary)"
                              : "var(--bbg-border)",
                          backgroundColor:
                            simHorizon === hz.id
                              ? "rgba(0,212,255,0.18)"
                              : "var(--bbg-panel-solid)",
                          color:
                            simHorizon === hz.id
                              ? "var(--bbg-secondary)"
                              : "var(--bbg-text)",
                        }}
                      >
                        {hz.label}
                      </button>
                    ))}
                  </div>

                  {simHorizon !== "EXPIRY" && (
                    <div className="flex items-center gap-1">
                      {[
                        { val: -0.1, lbl: "IV -10% (Crush)" },
                        { val: 0, lbl: "IV เดิม" },
                        { val: 0.1, lbl: "IV +10% (ข่าวแรง)" },
                      ].map((ivs) => (
                        <button
                          key={ivs.val}
                          type="button"
                          onClick={() => setSimIvShift(ivs.val)}
                          className="px-2 py-1 rounded border font-bold cursor-pointer"
                          style={{
                            borderColor:
                              simIvShift === ivs.val
                                ? "var(--bbg-accent)"
                                : "var(--bbg-border)",
                            color:
                              simIvShift === ivs.val
                                ? "var(--bbg-accent)"
                                : "var(--bbg-muted)",
                          }}
                        >
                          {ivs.lbl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Price Slider */}
            <div
              className="rounded-xl border p-3.5 space-y-2.5"
              style={{
                backgroundColor: "var(--bbg-panel-solid)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-mono-num">
                <span>
                  ลากปรับราคาจำลอง {asset}:{" "}
                  <strong style={{ color: theme.hex }}>
                    ${simulatedPrice.toFixed(2)}
                  </strong>{" "}
                  ({simMovePct >= 0 ? "+" : ""}
                  {simMovePct}%)
                </span>
                <span className="text-base">
                  กำไร/ขาดทุนรวมที่ราคานี้:{" "}
                  <strong
                    className="text-xl"
                    style={{
                      color:
                        totalSimulatedPnl >= 0
                          ? "var(--bbg-up)"
                          : "var(--bbg-down)",
                    }}
                  >
                    {totalSimulatedPnl >= 0 ? "+" : ""}$
                    {totalSimulatedPnl.toFixed(2)} USD
                  </strong>
                  {anyLiquidatedAtSim && (
                    <span className="ml-2 px-2 py-0.5 rounded bg-rose-500 text-white text-xs font-sans font-bold">
                      ⚠️ โดนบังคับล้างพอร์ต!
                    </span>
                  )}
                </span>
              </div>
              <input
                type="range"
                min={-25}
                max={25}
                step={1}
                value={simMovePct}
                onChange={(e) => setSimMovePct(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <div
                className="flex justify-between text-xs font-mono-num"
                style={{ color: "var(--bbg-muted)" }}
              >
                <span>-25% (${(currentSpot * 0.75).toFixed(0)})</span>
                <span>-12%</span>
                <span>วันนี้ (${currentSpot.toFixed(0)})</span>
                <span>+12%</span>
                <span>+25% (${(currentSpot * 1.25).toFixed(0)})</span>
              </div>
            </div>

            {/* 5-Direction Instant Scenario Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {fiveScenarios.map((sc) => {
                const isPos = sc.simPnl >= 0;
                const active = simMovePct === sc.pct;
                return (
                  <button
                    key={sc.pct}
                    type="button"
                    onClick={() => setSimMovePct(sc.pct)}
                    className="rounded-xl border-2 p-3 text-left space-y-1 transition cursor-pointer hover:brightness-110"
                    style={{
                      backgroundColor: active
                        ? "rgba(0, 212, 255, 0.14)"
                        : "var(--bbg-panel-solid)",
                      borderColor: active
                        ? "var(--bbg-secondary)"
                        : "var(--bbg-border)",
                    }}
                  >
                    <div className="text-xs font-bold">
                      {sc.icon} {sc.labelTh}
                    </div>
                    <div
                      className="text-xs font-mono-num"
                      style={{ color: "var(--bbg-muted)" }}
                    >
                      ราคา ${sc.targetPx.toFixed(1)}
                    </div>
                    <div
                      className="text-base font-mono-num font-extrabold pt-0.5"
                      style={{
                        color: isPos ? "var(--bbg-up)" : "var(--bbg-down)",
                      }}
                    >
                      {isPos ? "+" : ""}${sc.simPnl.toFixed(1)}
                    </div>
                    <div
                      className="text-[11px] leading-snug"
                      style={{ color: "var(--bbg-muted)" }}
                    >
                      {sc.descTh}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Leg-by-Leg Comparison (NOW vs AT SIMULATED PRICE!) */}
            <div className="space-y-2">
              <div
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--bbg-muted)" }}
              >
                ผลกระทบแยกทีละขา (สังเกตวิธีที่ขา Option ช่วยกันความเสี่ยงเมื่อราคาเปลี่ยนไปที่ ${simulatedPrice.toFixed(1)}):
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {legEvaluations.map((leg) => (
                  <div
                    key={leg.id}
                    className="rounded-xl border p-3 text-xs space-y-1.5"
                    style={{
                      backgroundColor: "var(--bbg-panel-solid)",
                      borderColor: leg.isLiquidatedAtSim
                        ? "var(--bbg-down)"
                        : "var(--bbg-border)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2 py-0.5 rounded font-mono-num text-[11px] font-extrabold text-slate-950"
                        style={{ backgroundColor: leg.badgeColor }}
                      >
                        {leg.typeBadge}
                      </span>
                      <span className="font-bold text-sm truncate flex-1">
                        {leg.labelTh}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono-num pt-1">
                      <div
                        className="rounded p-1.5"
                        style={{ backgroundColor: "var(--bbg-panel-alt)" }}
                      >
                        <div style={{ color: "var(--bbg-muted)" }}>
                          P&L จริงตอนนี้:
                        </div>
                        <div
                          className="font-extrabold text-sm"
                          style={{
                            color:
                              leg.pnlUsd >= 0
                                ? "var(--bbg-up)"
                                : "var(--bbg-down)",
                          }}
                        >
                          {leg.pnlUsd >= 0 ? "+" : ""}${leg.pnlUsd.toFixed(2)}
                        </div>
                      </div>
                      <div
                        className="rounded p-1.5"
                        style={{ backgroundColor: "var(--bbg-panel-alt)" }}
                      >
                        <div style={{ color: "var(--bbg-secondary)" }}>
                          P&L ที่ ${simulatedPrice.toFixed(1)}:
                        </div>
                        <div
                          className="font-extrabold text-sm"
                          style={{
                            color:
                              leg.simPnlUsd >= 0
                                ? "var(--bbg-up)"
                                : "var(--bbg-down)",
                          }}
                        >
                          {leg.simPnlUsd >= 0 ? "+" : ""}$
                          {leg.simPnlUsd.toFixed(2)}
                          {leg.isLiquidatedAtSim ? " (LIQ!)" : ""}
                        </div>
                      </div>
                    </div>

                    <div style={{ color: "var(--bbg-muted)" }}>
                      {leg.roleExplanationTh}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Full Payoff Diagram */}
            {payoffAnalysis && (
              <PayoffChart
                analysis={payoffAnalysis}
                spotPrice={currentSpot}
                assetCode={`${asset} (กราฟ Payoff ออเดอร์จริงของคุณ)`}
              />
            )}
          </div>

          {/* SECTION 3: TACTICAL VERDICT & 1-CLICK ACTION */}
          <div
            className="rounded-xl border-2 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: tacticalVerdict.color,
            }}
          >
            <div className="space-y-1.5">
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold text-slate-950"
                style={{ backgroundColor: tacticalVerdict.color }}
              >
                <HelpCircle className="w-4 h-4" />
                {tacticalVerdict.badge}
              </div>
              <p className="text-sm leading-relaxed">
                {tacticalVerdict.reasonTh}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer"
                style={{ borderColor: "var(--bbg-border)" }}
              >
                ถือสถานะต่อ (Hold)
              </button>
              <button
                type="button"
                disabled={!canTrade || isSubmitting}
                onClick={handleCloseEntireBundle}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-45 text-slate-950 flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor:
                    totalCurrentPnl >= 0 ? "var(--bbg-up)" : "var(--bbg-down)",
                }}
              >
                <CheckCircle2 className="w-4 h-4" />
                {totalCurrentPnl >= 0
                  ? `Take Profit (+$${totalCurrentPnl.toFixed(1)})`
                  : `Cut Loss ($${totalCurrentPnl.toFixed(1)})`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
