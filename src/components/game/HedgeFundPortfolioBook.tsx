"use client";

import { EquityDrawdownChart } from "@/components/terminal/EquityDrawdownChart";
import { HydratedSessionPayload } from "@/game-engine/session-service";
import {
  ASSET_VISUAL_COLORS,
  COMMODITIES,
  COMMODITY_ORDER,
} from "@/trade-system/commodities";
import { evaluateOptionMark } from "@/trade-system/hedge-fund-metrics";
import { STRATEGY_GUIDELINES } from "@/trade-system/strategy-guidelines";
import {
  CommodityCode,
  OptionPosition,
  PerpPosition,
  SpotPosition,
  StrategyTemplateId,
  TradeOrderPayload,
} from "@/trade-system/types";
import {
  Activity,
  BarChart2,
  Compass,
  FileSpreadsheet,
  GitBranch,
  Layers,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import {
  InspectableOrderBundle,
  OrderOutcomeInspectorModal,
} from "./OrderOutcomeInspectorModal";

interface HedgeFundPortfolioBookProps {
  session: HydratedSessionPayload;
  canTrade: boolean;
  isSubmitting: boolean;
  onExecuteOrder: (order: TradeOrderPayload) => Promise<void>;
  onJumpToTradeAsset?: (asset: CommodityCode) => void;
}

interface LinkedStrategyBookGroup {
  groupId: string;
  strategyNameTh: string;
  strategyCode: string;
  asset: CommodityCode;
  openedDay: number;
  entrySpotPrice: number;
  entryImpliedVol: number;
  isGenuineGroupId: boolean;
  spots: SpotPosition[];
  options: OptionPosition[];
  totalUnrealizedPnl: number;
  totalCapitalCommitted: number;
  netDelta: number;
  netTheta: number;
  netVega: number;
  minDte: number;
}

export function HedgeFundPortfolioBook({
  session,
  canTrade,
  isSubmitting,
  onExecuteOrder,
  onJumpToTradeAsset,
}: HedgeFundPortfolioBookProps) {
  const [subTab, setSubTab] = useState<"ORDER_BOOK" | "ANALYTICS" | "BLOTTER">(
    "ORDER_BOOK"
  );
  const [assetFilter, setAssetFilter] = useState<CommodityCode | "ALL">("ALL");
  const [inspectedBundle, setInspectedBundle] =
    useState<InspectableOrderBundle | null>(null);

  const { market, portfolio, metrics: m, currentDay } = session;

  // ---------------------------------------------------------------------------
  // 1. MULTI-ASSET CAPITAL & EXPOSURE BREAKDOWN (COLOR-CODED BY ASSET)
  // ---------------------------------------------------------------------------
  const assetAllocationSlices = useMemo(() => {
    const map: Partial<Record<CommodityCode, number>> = {};

    for (const sp of portfolio.spots) {
      const val = sp.quantity * market.feeds[sp.asset].spotPrice;
      map[sp.asset] = (map[sp.asset] ?? 0) + val;
    }
    for (const pp of portfolio.perps) {
      map[pp.asset] = (map[pp.asset] ?? 0) + pp.marginUsd;
    }
    for (const op of portfolio.options) {
      const ev = evaluateOptionMark(op, market, currentDay);
      const eq =
        op.side === "LONG"
          ? Math.max(op.entryPremium * op.quantity, ev.netPositionEquity)
          : op.collateralLockedUsd;
      map[op.asset] = (map[op.asset] ?? 0) + Math.max(0, eq);
    }

    const totalPool = Math.max(1, m.navUsd);
    const slices = COMMODITY_ORDER.filter((c) => (map[c] ?? 0) > 0.5).map(
      (c) => {
        const usd = map[c] ?? 0;
        return {
          asset: c,
          usd,
          pctOfNav: Math.min(100, (usd / totalPool) * 100),
        };
      }
    );

    const allocatedSum = slices.reduce((s, x) => s + x.usd, 0);
    const cashReservePct = Math.max(
      0,
      ((totalPool - allocatedSum) / totalPool) * 100
    );

    return { slices, cashReservePct };
  }, [portfolio, market, currentDay, m.navUsd]);

  // ---------------------------------------------------------------------------
  // 2. SEPARATE LINKED STRATEGY GROUPS VS STANDALONE SINGLE ORDERS
  // ---------------------------------------------------------------------------
  const { strategyGroups, standaloneSpots, standalonePerps, standaloneOptions } =
    useMemo(() => {
      const groupBuckets = new Map<
        string,
        {
          isGenuine: boolean;
          asset: CommodityCode;
          nameTh: string;
          code: string;
          openedDay: number;
          entrySpot: number;
          entryIv: number;
          spots: SpotPosition[];
          options: OptionPosition[];
        }
      >();

      const soloSpots: SpotPosition[] = [];
      const soloOptions: OptionPosition[] = [];

      // Process Spots
      for (const sp of portfolio.spots) {
        const isKnownTemplate = sp.strategyTag in STRATEGY_GUIDELINES;
        const key = sp.strategyGroupId
          ? sp.strategyGroupId
          : isKnownTemplate
          ? `LEGACY_${sp.asset}_${sp.strategyTag}_${sp.openedDay}`
          : null;

        if (key) {
          const tpl =
            sp.strategyTemplateId ??
            (isKnownTemplate ? (sp.strategyTag as StrategyTemplateId) : undefined);
          const guide = tpl ? STRATEGY_GUIDELINES[tpl] : undefined;
          const existing = groupBuckets.get(key);
          if (existing) {
            existing.spots.push(sp);
          } else {
            groupBuckets.set(key, {
              isGenuine: !!sp.strategyGroupId,
              asset: sp.asset,
              nameTh:
                sp.strategyNameTh ||
                (guide ? `[${guide.code}] ${guide.nameTh}` : sp.strategyTag),
              code: guide?.code || "STRAT",
              openedDay: sp.openedDay,
              entrySpot: sp.entryUnderlyingPrice ?? sp.avgEntryPrice,
              entryIv:
                sp.entryImpliedVol ?? COMMODITIES[sp.asset].baseAnnualVol,
              spots: [sp],
              options: [],
            });
          }
        } else {
          soloSpots.push(sp);
        }
      }

      // Process Options
      for (const op of portfolio.options) {
        const isKnownTemplate = op.strategyTag in STRATEGY_GUIDELINES;
        const key = op.strategyGroupId
          ? op.strategyGroupId
          : isKnownTemplate
          ? `LEGACY_${op.asset}_${op.strategyTag}_${op.openedDay}`
          : null;

        if (key) {
          const tpl =
            op.strategyTemplateId ??
            (isKnownTemplate ? (op.strategyTag as StrategyTemplateId) : undefined);
          const guide = tpl ? STRATEGY_GUIDELINES[tpl] : undefined;
          const existing = groupBuckets.get(key);
          if (existing) {
            existing.options.push(op);
          } else {
            groupBuckets.set(key, {
              isGenuine: !!op.strategyGroupId,
              asset: op.asset,
              nameTh:
                op.strategyNameTh ||
                (guide ? `[${guide.code}] ${guide.nameTh}` : op.strategyTag),
              code: guide?.code || "STRAT",
              openedDay: op.openedDay,
              entrySpot:
                op.entryUnderlyingPrice ?? market.feeds[op.asset].spotPrice,
              entryIv:
                op.entryImpliedVol ?? COMMODITIES[op.asset].baseAnnualVol,
              spots: [],
              options: [op],
            });
          }
        } else {
          soloOptions.push(op);
        }
      }

      const builtGroups: LinkedStrategyBookGroup[] = [];
      for (const [groupId, g] of groupBuckets.entries()) {
        const curSpot = market.feeds[g.asset].spotPrice;
        let uPnl = 0;
        let committed = 0;
        let netDelta = 0;
        let netTheta = 0;
        let netVega = 0;
        let minDte = 999;

        for (const sp of g.spots) {
          uPnl += (curSpot - sp.avgEntryPrice) * sp.quantity;
          committed += sp.avgEntryPrice * sp.quantity;
          netDelta += sp.quantity;
        }
        for (const op of g.options) {
          const ev = evaluateOptionMark(op, market, currentDay);
          uPnl += ev.unrealizedPnl;
          committed +=
            op.side === "LONG"
              ? op.entryPremium * op.quantity
              : op.collateralLockedUsd;
          netDelta += ev.delta;
          netTheta += ev.theta;
          netVega += ev.vega;
          minDte = Math.min(minDte, ev.dte);
        }

        builtGroups.push({
          groupId,
          strategyNameTh: g.nameTh,
          strategyCode: g.code,
          asset: g.asset,
          openedDay: g.openedDay,
          entrySpotPrice: g.entrySpot,
          entryImpliedVol: g.entryIv,
          isGenuineGroupId: g.isGenuine,
          spots: g.spots,
          options: g.options,
          totalUnrealizedPnl: uPnl,
          totalCapitalCommitted: Math.max(1, committed),
          netDelta,
          netTheta,
          netVega,
          minDte: minDte === 999 ? 0 : minDte,
        });
      }

      const filterFn = <T extends { asset: CommodityCode }>(arr: T[]) =>
        assetFilter === "ALL"
          ? arr
          : arr.filter((item) => item.asset === assetFilter);

      return {
        strategyGroups: filterFn(builtGroups),
        standaloneSpots: filterFn(soloSpots),
        standalonePerps: filterFn(portfolio.perps),
        standaloneOptions: filterFn(soloOptions),
      };
    }, [portfolio, market, currentDay, assetFilter]);

  const totalFilteredCount =
    strategyGroups.length +
    standaloneSpots.length +
    standalonePerps.length +
    standaloneOptions.length;

  return (
    <div className="space-y-5">
      {/* =================================================================== */}
      {/* TOP EXECUTIVE HEDGE FUND KPI BAR & COLOR-CODED ASSET ALLOCATION     */}
      {/* =================================================================== */}
      <div
        className="rounded-2xl border-2 p-4 space-y-4"
        style={{
          backgroundColor: "var(--bbg-panel-alt)",
          borderColor: "var(--bbg-border)",
        }}
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 font-mono-num">
          {[
            {
              label: "Net Asset Value (NAV)",
              val: `$${m.navUsd.toLocaleString("en-US", {
                maximumFractionDigits: 0,
              })}`,
              color: "var(--bbg-text)",
            },
            {
              label: "Total Return",
              val: `${m.totalReturnPct >= 0 ? "+" : ""}${m.totalReturnPct.toFixed(
                2
              )}%`,
              color: m.totalReturnPct >= 0 ? "var(--bbg-up)" : "var(--bbg-down)",
            },
            {
              label: "Free Cash (USD)",
              val: `$${m.cashUsd.toLocaleString("en-US", {
                maximumFractionDigits: 0,
              })}`,
              color: "var(--bbg-secondary)",
            },
            {
              label: "Locked Margin",
              val: `$${m.lockedMarginUsd.toFixed(0)} (${m.marginUsagePct.toFixed(
                0
              )}%)`,
              color: "var(--bbg-accent)",
            },
            {
              label: "Max Drawdown",
              val: `-${m.maxDrawdownPct.toFixed(2)}%`,
              color: "var(--bbg-down)",
            },
            {
              label: "Sharpe / Sortino",
              val: `${m.sharpeRatio.toFixed(2)} / ${m.sortinoRatio.toFixed(2)}`,
              color: "var(--bbg-secondary)",
            },
            {
              label: "Net Dollar Delta",
              val: `${m.greeks.netDeltaUsd >= 0 ? "+" : ""}$${m.greeks.netDeltaUsd.toFixed(
                0
              )}`,
              color: "var(--bbg-text)",
            },
            {
              label: "95% Daily VaR",
              val: `$${m.var95DailyUsd.toFixed(0)}`,
              color: "var(--bbg-accent)",
            },
          ].map((k, idx) => (
            <div
              key={idx}
              className="rounded-xl border p-2.5"
              style={{
                backgroundColor: "var(--bbg-panel-solid)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="text-[11px]" style={{ color: "var(--bbg-muted)" }}>
                {k.label}
              </div>
              <div
                className="text-sm sm:text-base font-extrabold mt-0.5"
                style={{ color: k.color }}
              >
                {k.val}
              </div>
            </div>
          ))}
        </div>

        {/* Color-Coded Multi-Asset Capital Allocation Bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
            <span className="font-bold" style={{ color: "var(--bbg-muted)" }}>
              สัดส่วนการกระจายเงินทุนแยกสีตามสินค้า (Asset Allocation Breakdown):
            </span>
            <span style={{ color: "var(--bbg-muted)" }}>
              เงินสดสำรองว่าง {assetAllocationSlices.cashReservePct.toFixed(1)}%
            </span>
          </div>

          <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-800/80 border border-slate-700">
            {assetAllocationSlices.slices.map((sl) => (
              <div
                key={sl.asset}
                title={`${sl.asset}: $${sl.usd.toFixed(0)} (${sl.pctOfNav.toFixed(
                  1
                )}%)`}
                style={{
                  width: `${Math.max(2, sl.pctOfNav)}%`,
                  backgroundColor: ASSET_VISUAL_COLORS[sl.asset].hex,
                }}
                className="h-full transition-all"
              />
            ))}
          </div>

          {/* Asset Filter Pills with Signature Colors */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setAssetFilter("ALL")}
              className="px-3 py-1 rounded-lg border text-xs font-mono-num font-bold cursor-pointer"
              style={{
                backgroundColor:
                  assetFilter === "ALL"
                    ? "var(--bbg-accent)"
                    : "var(--bbg-panel-solid)",
                borderColor:
                  assetFilter === "ALL"
                    ? "var(--bbg-accent)"
                    : "var(--bbg-border)",
                color: assetFilter === "ALL" ? "#05080F" : "var(--bbg-text)",
              }}
            >
              ทุกสินทรัพย์ (ALL)
            </button>
            {COMMODITY_ORDER.map((c) => {
              const th = ASSET_VISUAL_COLORS[c];
              const active = assetFilter === c;
              const hasExposure = assetAllocationSlices.slices.some(
                (s) => s.asset === c
              );
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAssetFilter(c)}
                  className="px-2.5 py-1 rounded-lg border text-xs font-mono-num font-bold flex items-center gap-1.5 cursor-pointer transition"
                  style={{
                    backgroundColor: active
                      ? th.bgSoft
                      : "var(--bbg-panel-solid)",
                    borderColor: active
                      ? th.hex
                      : hasExposure
                      ? th.borderSoft
                      : "var(--bbg-border)",
                    color: active || hasExposure ? th.hex : "var(--bbg-muted)",
                  }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: th.hex }}
                  />
                  <span>{c}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-NAVIGATION TABS                                                 */}
      {/* =================================================================== */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: "ORDER_BOOK" as const,
            label: "สมุดคำสั่ง & ชุดกลยุทธ์เชื่อมโยง (Hedge Fund Order Book)",
            icon: GitBranch,
          },
          {
            id: "ANALYTICS" as const,
            label: "กราฟ NAV, Drawdown & โครงสร้างกำไร",
            icon: BarChart2,
          },
          {
            id: "BLOTTER" as const,
            label: `ประวัติธุรกรรมย้อนหลัง (${session.recentLogs.length})`,
            icon: FileSpreadsheet,
          },
        ].map((tb) => {
          const Icon = tb.icon;
          const active = subTab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setSubTab(tb.id)}
              className="px-4 py-2 rounded-xl border-2 text-sm font-bold flex items-center gap-2 cursor-pointer transition"
              style={{
                backgroundColor: active
                  ? "var(--bbg-accent)"
                  : "var(--bbg-panel-alt)",
                borderColor: active
                  ? "var(--bbg-accent)"
                  : "var(--bbg-border)",
                color: active ? "#05080F" : "var(--bbg-text)",
              }}
            >
              <Icon className="w-4 h-4" />
              <span>{tb.label}</span>
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* SUB-TAB 1: LINKED STRATEGY ORDER BOOK + STANDALONE POSITIONS        */}
      {/* =================================================================== */}
      {subTab === "ORDER_BOOK" && (
        <div className="space-y-5">
          {totalFilteredCount === 0 ? (
            <div
              className="rounded-2xl border-2 border-dashed p-10 text-center space-y-3"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <ShieldCheck
                className="w-10 h-10 mx-auto"
                style={{ color: "var(--bbg-accent)" }}
              />
              <div className="text-base font-bold">
                ยังไม่มีออเดอร์คงค้างในสมุดคำสั่ง (Order Book ว่าง)
              </div>
              <p className="text-sm" style={{ color: "var(--bbg-muted)" }}>
                เมื่อคุณเปิดกลยุทธ์หลายขา (เช่น Protective Put, Collar, Bull Call Spread, Iron Condor) ระบบจะแสดงเส้นเชื่อมโยงขาสัญญาเข้าด้วยกันพร้อมปุ่มจำลองทิศทางกราฟหลังเปิดออเดอร์ที่นี่!
              </p>
              {onJumpToTradeAsset && (
                <button
                  type="button"
                  onClick={() => onJumpToTradeAsset("GOLD")}
                  className="px-5 py-2.5 rounded-xl font-extrabold text-sm cursor-pointer text-slate-950"
                  style={{ backgroundColor: "var(--bbg-accent)" }}
                >
                  ไปเลือกเปิดกลยุทธ์ชุดแรกเลย →
                </button>
              )}
            </div>
          ) : (
            <>
              {/* A. LINKED MULTI-LEG STRATEGY GROUPS WITH VISUAL CONNECTOR RAILS */}
              {strategyGroups.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Layers
                      className="w-5 h-5"
                      style={{ color: "var(--bbg-accent)" }}
                    />
                    <span>
                      ชุดคำสั่งกลยุทธ์เชื่อมโยง (Linked Multi-Leg Strategy Book —{" "}
                      {strategyGroups.length} ชุดกลยุทธ์)
                    </span>
                  </div>

                  {strategyGroups.map((grp) => {
                    const th = ASSET_VISUAL_COLORS[grp.asset];
                    const curSpot = market.feeds[grp.asset].spotPrice;
                    const roiPct =
                      (grp.totalUnrealizedPnl / grp.totalCapitalCommitted) *
                      100;
                    const navSharePct =
                      (grp.totalCapitalCommitted / Math.max(1, m.navUsd)) * 100;

                    // Combine legs into unified list for visual tree connectors
                    const treeLegs: Array<{
                      key: string;
                      badge: string;
                      badgeColor: string;
                      descTh: string;
                      entryLabel: string;
                      markLabel: string;
                      greeksLabel: string;
                      pnlUsd: number;
                      closeAction: () => void;
                    }> = [];

                    for (const sp of grp.spots) {
                      const lPnl = (curSpot - sp.avgEntryPrice) * sp.quantity;
                      treeLegs.push({
                        key: sp.id,
                        badge: "SPOT LEG",
                        badgeColor: "#10B981",
                        descTh: `ถือครอง ${sp.asset} Spot × ${sp.quantity} หน่วย`,
                        entryLabel: `ทุนเปิด $${sp.avgEntryPrice.toFixed(2)}`,
                        markLabel: `ราคาตลาด $${curSpot.toFixed(2)}`,
                        greeksLabel: `Δ +${sp.quantity.toFixed(2)} | ไม่หมดอายุ`,
                        pnlUsd: lPnl,
                        closeAction: () =>
                          onExecuteOrder({
                            orderType: "SPOT",
                            asset: sp.asset,
                            side: "SELL",
                            quantity: sp.quantity,
                            positionId: sp.id,
                          }),
                      });
                    }

                    for (const op of grp.options) {
                      const ev = evaluateOptionMark(op, market, currentDay);
                      treeLegs.push({
                        key: op.id,
                        badge: `${op.side} ${op.right}`,
                        badgeColor:
                          op.side === "LONG" ? "#00D4FF" : "#FF9900",
                        descTh: `สัญญา ${op.right} Strike $${op.strike} × ${op.quantity} (เหลือ ${ev.dte} วัน)`,
                        entryLabel: `พรีเมียมเปิด $${op.entryPremium.toFixed(2)}`,
                        markLabel: `มูลค่าปัจจุบัน $${ev.markPrice.toFixed(2)}`,
                        greeksLabel: `Δ ${ev.delta >= 0 ? "+" : ""}${ev.delta.toFixed(
                          2
                        )} | Θ ${ev.theta.toFixed(2)}/d`,
                        pnlUsd: ev.unrealizedPnl,
                        closeAction: () =>
                          onExecuteOrder({
                            orderType: "OPTION_CLOSE",
                            positionId: op.id,
                          }),
                      });
                    }

                    return (
                      <div
                        key={grp.groupId}
                        className="rounded-2xl border-2 overflow-hidden shadow-lg"
                        style={{
                          backgroundColor: "var(--bbg-panel-alt)",
                          borderColor: th.hex,
                        }}
                      >
                        {/* PARENT STRATEGY HEADER NODE */}
                        <div
                          className="p-4 border-b flex flex-wrap items-center justify-between gap-4"
                          style={{
                            backgroundColor: th.bgSoft,
                            borderColor: th.borderSoft,
                          }}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="px-3 py-1 rounded-lg font-mono-num text-sm font-extrabold shadow-xs"
                                style={{
                                  backgroundColor: th.hex,
                                  color: "#05080F",
                                }}
                              >
                                {th.emoji} {grp.asset}
                              </span>
                              <span className="text-base sm:text-lg font-extrabold">
                                🔗 {grp.strategyNameTh}
                              </span>
                              <span
                                className="px-2 py-0.5 rounded font-mono-num text-xs font-bold border"
                                style={{
                                  backgroundColor: "var(--bbg-panel-solid)",
                                  borderColor: th.borderSoft,
                                  color: th.hex,
                                }}
                              >
                                {treeLegs.length} ขาสัญญาเชื่อมกัน
                              </span>
                            </div>

                            <div
                              className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-num"
                              style={{ color: "var(--bbg-muted)" }}
                            >
                              <span>
                                เปิดเมื่อ: <strong>Day {grp.openedDay}</strong>
                              </span>
                              <span>
                                ราคาอ้างอิงตอนเปิด:{" "}
                                <strong>${grp.entrySpotPrice.toFixed(2)}</strong>{" "}
                                → ปัจจุบัน: <strong>${curSpot.toFixed(2)}</strong>
                              </span>
                              <span>
                                เงินทุนผูกพัน:{" "}
                                <strong>
                                  ${grp.totalCapitalCommitted.toFixed(0)} (
                                  {navSharePct.toFixed(1)}% NAV)
                                </strong>
                              </span>
                              <span>
                                Net Greeks:{" "}
                                <strong style={{ color: "var(--bbg-secondary)" }}>
                                  Δ {grp.netDelta >= 0 ? "+" : ""}
                                  {grp.netDelta.toFixed(2)} | Θ $
                                  {grp.netTheta.toFixed(2)}/d | V $
                                  {grp.netVega.toFixed(2)}
                                </strong>
                              </span>
                            </div>
                          </div>

                          {/* Strategy Net P&L + Action Buttons */}
                          <div className="flex flex-wrap items-center gap-3">
                            <div
                              className="px-3.5 py-2 rounded-xl border font-mono-num text-right"
                              style={{
                                backgroundColor: "var(--bbg-panel-solid)",
                                borderColor: "var(--bbg-border)",
                              }}
                            >
                              <div
                                className="text-[11px]"
                                style={{ color: "var(--bbg-muted)" }}
                              >
                                กำไร/ขาดทุนรวมของกลยุทธ์
                              </div>
                              <div
                                className="text-lg font-extrabold"
                                style={{
                                  color:
                                    grp.totalUnrealizedPnl >= 0
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                }}
                              >
                                {grp.totalUnrealizedPnl >= 0 ? "+" : ""}$
                                {grp.totalUnrealizedPnl.toFixed(2)} (
                                {roiPct >= 0 ? "+" : ""}
                                {roiPct.toFixed(1)}%)
                              </div>
                            </div>

                            {/* NEW ORDER INFO & DIRECTION INSPECTOR BUTTON */}
                            <button
                              type="button"
                              onClick={() =>
                                setInspectedBundle({
                                  titleTh: grp.strategyNameTh,
                                  subtitleTh: `ชุดกลยุทธ์เชื่อมโยง ${treeLegs.length} ขา บน ${grp.asset}`,
                                  asset: grp.asset,
                                  openedDay: grp.openedDay,
                                  entrySpotPrice: grp.entrySpotPrice,
                                  entryImpliedVol: grp.entryImpliedVol,
                                  strategyGroupId: grp.isGenuineGroupId
                                    ? grp.groupId
                                    : undefined,
                                  spots: grp.spots,
                                  perps: [],
                                  options: grp.options,
                                })
                              }
                              className="px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow-md transition hover:brightness-110 text-slate-950"
                              style={{
                                backgroundColor: "var(--bbg-secondary)",
                              }}
                            >
                              <Compass className="w-4 h-4" />
                              ดูผลลัพธ์ & จำลองทิศทางกราฟ (Order Info)
                            </button>

                            {grp.isGenuineGroupId && (
                              <button
                                type="button"
                                disabled={!canTrade || isSubmitting}
                                onClick={() =>
                                  onExecuteOrder({
                                    orderType: "STRATEGY_CLOSE",
                                    strategyGroupId: grp.groupId,
                                    keepSpotLeg: false,
                                  })
                                }
                                className="px-3.5 py-2.5 rounded-xl border-2 font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-45 hover:brightness-110"
                                style={{
                                  borderColor:
                                    grp.totalUnrealizedPnl >= 0
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                  color:
                                    grp.totalUnrealizedPnl >= 0
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                  backgroundColor: "var(--bbg-panel-solid)",
                                }}
                              >
                                {grp.totalUnrealizedPnl >= 0
                                  ? "Take Profit ยกชุด"
                                  : "Cut Loss ปิดยกชุด"}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* CONNECTED CHILD LEGS WITH VISUAL CIRCUIT RAILS */}
                        <div className="px-4 py-3 space-y-0">
                          {treeLegs.map((leg, idx) => {
                            const isLast = idx === treeLegs.length - 1;
                            return (
                              <div
                                key={leg.key}
                                className="relative pl-9 py-2 flex flex-wrap items-center justify-between gap-3"
                              >
                                {/* Vertical Spine Line linking from Parent Strategy Header down through every leg */}
                                <div
                                  className="absolute left-3.5 top-0 w-[3px]"
                                  style={{
                                    height: isLast ? "52%" : "100%",
                                    backgroundColor: th.hex,
                                    boxShadow: `0 0 8px ${th.hex}`,
                                  }}
                                />
                                {/* Horizontal Branch Connector Arm + Glowing Node Dot */}
                                <div
                                  className="absolute left-3.5 top-1/2 w-4 h-[3px] -translate-y-1/2"
                                  style={{
                                    backgroundColor: th.hex,
                                  }}
                                />
                                <div
                                  className="absolute left-[26px] top-1/2 w-2.5 h-2.5 rounded-full -translate-y-1/2 border-2"
                                  style={{
                                    backgroundColor: "#05080F",
                                    borderColor: th.hex,
                                  }}
                                />

                                {/* Leg Content Card */}
                                <div
                                  className="flex-1 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 font-mono-num text-xs sm:text-sm"
                                  style={{
                                    backgroundColor: "var(--bbg-panel-solid)",
                                    borderColor: "var(--bbg-border)",
                                  }}
                                >
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <span
                                      className="px-2 py-0.5 rounded text-xs font-extrabold text-slate-950"
                                      style={{
                                        backgroundColor: leg.badgeColor,
                                      }}
                                    >
                                      ขาที่ {idx + 1}: {leg.badge}
                                    </span>
                                    <span className="font-sans font-bold">
                                      {leg.descTh}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-4">
                                    <span style={{ color: "var(--bbg-muted)" }}>
                                      {leg.entryLabel} →{" "}
                                      <strong style={{ color: "var(--bbg-text)" }}>
                                        {leg.markLabel}
                                      </strong>
                                    </span>
                                    <span style={{ color: "var(--bbg-secondary)" }}>
                                      {leg.greeksLabel}
                                    </span>
                                    <span
                                      className="font-extrabold min-w-[76px] text-right"
                                      style={{
                                        color:
                                          leg.pnlUsd >= 0
                                            ? "var(--bbg-up)"
                                            : "var(--bbg-down)",
                                      }}
                                    >
                                      {leg.pnlUsd >= 0 ? "+" : ""}$
                                      {leg.pnlUsd.toFixed(2)}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={!canTrade || isSubmitting}
                                      onClick={leg.closeAction}
                                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs font-sans font-bold cursor-pointer disabled:opacity-40"
                                    >
                                      แยกปิดขานี้
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* B. STANDALONE INSTITUTIONAL SINGLE-ORDER BOOK TABLE */}
              {(standaloneSpots.length > 0 ||
                standalonePerps.length > 0 ||
                standaloneOptions.length > 0) && (
                <div
                  className="rounded-2xl border overflow-hidden"
                  style={{
                    backgroundColor: "var(--bbg-panel-alt)",
                    borderColor: "var(--bbg-border)",
                  }}
                >
                  <div
                    className="px-4 py-3 border-b font-bold text-sm flex items-center justify-between"
                    style={{ borderColor: "var(--bbg-border)" }}
                  >
                    <span>
                      สมุดคำสั่งเดี่ยว (Direct Spot / Perp / Single-Leg Option Orders)
                    </span>
                    <span
                      className="text-xs font-mono-num"
                      style={{ color: "var(--bbg-muted)" }}
                    >
                      แยกสีตามสินทรัพย์ชัดเจน • กดดูวิเคราะห์ทิศทางกราฟได้ทุกรายการ
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm font-mono-num border-collapse">
                      <thead>
                        <tr
                          className="border-b text-xs uppercase"
                          style={{
                            backgroundColor: "var(--bbg-panel-solid)",
                            borderColor: "var(--bbg-border)",
                            color: "var(--bbg-muted)",
                          }}
                        >
                          <th className="p-3 text-left">Asset</th>
                          <th className="p-3 text-left">ประเภท / สถานะ</th>
                          <th className="p-3 text-right">ขนาด (Notional)</th>
                          <th className="p-3 text-right">ราคาเปิด → ปัจจุบัน</th>
                          <th className="p-3 text-right">Strike / Liq / DTE</th>
                          <th className="p-3 text-right">Unrealized P&L</th>
                          <th className="p-3 text-right">วิเคราะห์ & จัดการ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Standalone Spots */}
                        {standaloneSpots.map((sp) => {
                          const th = ASSET_VISUAL_COLORS[sp.asset];
                          const cur = market.feeds[sp.asset].spotPrice;
                          const notional = cur * sp.quantity;
                          const uPnl = (cur - sp.avgEntryPrice) * sp.quantity;
                          const uPct =
                            ((cur - sp.avgEntryPrice) / sp.avgEntryPrice) * 100;
                          return (
                            <tr
                              key={sp.id}
                              className="border-b"
                              style={{ borderColor: "var(--bbg-border)" }}
                            >
                              <td className="p-3">
                                <span
                                  className="px-2.5 py-1 rounded-md font-extrabold text-xs"
                                  style={{
                                    backgroundColor: th.bgSoft,
                                    color: th.hex,
                                    border: `1px solid ${th.hex}`,
                                  }}
                                >
                                  {th.emoji} {sp.asset}
                                </span>
                              </td>
                              <td className="p-3 font-sans font-bold">
                                SPOT HOLDING × {sp.quantity}
                              </td>
                              <td className="p-3 text-right">
                                ${notional.toFixed(0)}
                              </td>
                              <td className="p-3 text-right">
                                ${sp.avgEntryPrice.toFixed(2)} → $
                                {cur.toFixed(2)}
                              </td>
                              <td
                                className="p-3 text-right"
                                style={{ color: "var(--bbg-up)" }}
                              >
                                ไม่ถูกล้างพอร์ต (1x)
                              </td>
                              <td
                                className="p-3 text-right font-extrabold"
                                style={{
                                  color:
                                    uPnl >= 0
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                }}
                              >
                                {uPnl >= 0 ? "+" : ""}${uPnl.toFixed(2)} (
                                {uPct >= 0 ? "+" : ""}
                                {uPct.toFixed(1)}%)
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex items-center justify-end gap-2 font-sans">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setInspectedBundle({
                                        titleTh: `ถือครอง Spot ${sp.asset} × ${sp.quantity}`,
                                        subtitleTh: `ออเดอร์ Spot ส่งมอบจริง`,
                                        asset: sp.asset,
                                        openedDay: sp.openedDay,
                                        entrySpotPrice:
                                          sp.entryUnderlyingPrice ??
                                          sp.avgEntryPrice,
                                        entryImpliedVol:
                                          sp.entryImpliedVol ??
                                          COMMODITIES[sp.asset].baseAnnualVol,
                                        spots: [sp],
                                        perps: [],
                                        options: [],
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer text-slate-950"
                                    style={{
                                      backgroundColor: "var(--bbg-secondary)",
                                    }}
                                  >
                                    Order Info
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canTrade || isSubmitting}
                                    onClick={() =>
                                      onExecuteOrder({
                                        orderType: "SPOT",
                                        asset: sp.asset,
                                        side: "SELL",
                                        quantity: sp.quantity,
                                        positionId: sp.id,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-bold cursor-pointer"
                                  >
                                    ขายปิด
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {/* Standalone Perps */}
                        {standalonePerps.map((pp) => {
                          const th = ASSET_VISUAL_COLORS[pp.asset];
                          const cur = market.feeds[pp.asset].spotPrice;
                          const dir = pp.side === "LONG" ? 1 : -1;
                          const uPnl = dir * (cur - pp.entryPrice) * pp.quantity;
                          const roi = (uPnl / Math.max(1, pp.marginUsd)) * 100;
                          return (
                            <tr
                              key={pp.id}
                              className="border-b"
                              style={{ borderColor: "var(--bbg-border)" }}
                            >
                              <td className="p-3">
                                <span
                                  className="px-2.5 py-1 rounded-md font-extrabold text-xs"
                                  style={{
                                    backgroundColor: th.bgSoft,
                                    color: th.hex,
                                    border: `1px solid ${th.hex}`,
                                  }}
                                >
                                  {th.emoji} {pp.asset}
                                </span>
                              </td>
                              <td className="p-3 font-sans font-bold">
                                PERP {pp.side} ({pp.leverage}x) × {pp.quantity}
                              </td>
                              <td className="p-3 text-right">
                                ${(cur * pp.quantity).toFixed(0)}{" "}
                                <span
                                  className="text-xs"
                                  style={{ color: "var(--bbg-muted)" }}
                                >
                                  (Mgn ${pp.marginUsd.toFixed(0)})
                                </span>
                              </td>
                              <td className="p-3 text-right">
                                ${pp.entryPrice.toFixed(2)} → ${cur.toFixed(2)}
                              </td>
                              <td
                                className="p-3 text-right font-bold"
                                style={{ color: "var(--bbg-down)" }}
                              >
                                Liq @ ${pp.liquidationPrice.toFixed(2)}
                              </td>
                              <td
                                className="p-3 text-right font-extrabold"
                                style={{
                                  color:
                                    uPnl >= 0
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                }}
                              >
                                {uPnl >= 0 ? "+" : ""}${uPnl.toFixed(2)} (
                                {roi >= 0 ? "+" : ""}
                                {roi.toFixed(1)}%)
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex items-center justify-end gap-2 font-sans">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setInspectedBundle({
                                        titleTh: `${pp.side} PERP ${pp.asset} (${pp.leverage}x) × ${pp.quantity}`,
                                        subtitleTh: `สัญญาฟิวเจอร์สไร้กำหนดอายุ (Margin $${pp.marginUsd.toFixed(
                                          0
                                        )})`,
                                        asset: pp.asset,
                                        openedDay: pp.openedDay,
                                        entrySpotPrice:
                                          pp.entryUnderlyingPrice ??
                                          pp.entryPrice,
                                        entryImpliedVol:
                                          pp.entryImpliedVol ??
                                          COMMODITIES[pp.asset].baseAnnualVol,
                                        spots: [],
                                        perps: [pp],
                                        options: [],
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer text-slate-950"
                                    style={{
                                      backgroundColor: "var(--bbg-secondary)",
                                    }}
                                  >
                                    Order Info
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canTrade || isSubmitting}
                                    onClick={() =>
                                      onExecuteOrder({
                                        orderType: "PERP_CLOSE",
                                        positionId: pp.id,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-bold cursor-pointer"
                                  >
                                    ปิดสัญญา
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {/* Standalone Single-Leg Options */}
                        {standaloneOptions.map((op) => {
                          const th = ASSET_VISUAL_COLORS[op.asset];
                          const ev = evaluateOptionMark(
                            op,
                            market,
                            currentDay
                          );
                          return (
                            <tr
                              key={op.id}
                              className="border-b"
                              style={{ borderColor: "var(--bbg-border)" }}
                            >
                              <td className="p-3">
                                <span
                                  className="px-2.5 py-1 rounded-md font-extrabold text-xs"
                                  style={{
                                    backgroundColor: th.bgSoft,
                                    color: th.hex,
                                    border: `1px solid ${th.hex}`,
                                  }}
                                >
                                  {th.emoji} {op.asset}
                                </span>
                              </td>
                              <td className="p-3 font-sans font-bold">
                                {op.side} {op.right} × {op.quantity}
                              </td>
                              <td className="p-3 text-right">
                                ${(op.strike * op.quantity).toFixed(0)}
                              </td>
                              <td className="p-3 text-right">
                                ${op.entryPremium.toFixed(2)} → $
                                {ev.markPrice.toFixed(2)}
                              </td>
                              <td className="p-3 text-right">
                                K=${op.strike} • เหลือ {ev.dte}d
                              </td>
                              <td
                                className="p-3 text-right font-extrabold"
                                style={{
                                  color:
                                    ev.unrealizedPnl >= 0
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                }}
                              >
                                {ev.unrealizedPnl >= 0 ? "+" : ""}$
                                {ev.unrealizedPnl.toFixed(2)}
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex items-center justify-end gap-2 font-sans">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setInspectedBundle({
                                        titleTh: `${op.side} ${op.right} ${op.asset} Strike $${op.strike}`,
                                        subtitleTh: `สัญญาออปชันรายขา (หมดอายุ Day ${op.expiryDay})`,
                                        asset: op.asset,
                                        openedDay: op.openedDay,
                                        entrySpotPrice:
                                          op.entryUnderlyingPrice ??
                                          market.feeds[op.asset].spotPrice,
                                        entryImpliedVol:
                                          op.entryImpliedVol ??
                                          COMMODITIES[op.asset].baseAnnualVol,
                                        spots: [],
                                        perps: [],
                                        options: [op],
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer text-slate-950"
                                    style={{
                                      backgroundColor: "var(--bbg-secondary)",
                                    }}
                                  >
                                    Order Info
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canTrade || isSubmitting}
                                    onClick={() =>
                                      onExecuteOrder({
                                        orderType: "OPTION_CLOSE",
                                        positionId: op.id,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-bold cursor-pointer"
                                  >
                                    ปิดสัญญา
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: EQUITY CURVE, DRAWDOWN & INSTITUTIONAL ATTRIBUTION       */}
      {/* =================================================================== */}
      {subTab === "ANALYTICS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7">
            <EquityDrawdownChart
              history={portfolio.navHistory}
              initialCapital={session.initialCapital}
            />
          </div>

          <div
            className="lg:col-span-5 rounded-2xl border p-5 space-y-3 text-sm font-mono-num"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div
              className="font-bold flex items-center gap-2 text-base font-sans"
              style={{ color: "var(--bbg-accent)" }}
            >
              <TrendingUp className="w-5 h-5" />
              ที่มาของกำไร/ขาดทุนแยกตามกลยุทธ์ (P&L Attribution)
            </div>
            <div className="flex justify-between">
              <span>Spot P&L (รับรู้แล้ว + คงค้าง):</span>
              <strong>
                ${(portfolio.realizedSpotPnl + m.unrealizedSpotPnl).toFixed(2)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Perp P&L (รับรู้แล้ว + คงค้าง):</span>
              <strong>
                ${(portfolio.realizedPerpPnl + m.unrealizedPerpPnl).toFixed(2)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Option Strategy P&L (รับรู้แล้ว + คงค้าง):</span>
              <strong>
                $
                {(portfolio.realizedOptionPnl + m.unrealizedOptionPnl).toFixed(
                  2
                )}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Perp Funding สุทธิ:</span>
              <span>${portfolio.cumulativeFundingUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>ค่าธรรมเนียมสะสม:</span>
              <span>-${portfolio.cumulativeFeesUsd.toFixed(2)}</span>
            </div>
            <div
              className="border-t pt-3 space-y-1.5"
              style={{ borderColor: "var(--bbg-border)" }}
            >
              <div className="flex justify-between">
                <span>High-Water Mark:</span>
                <strong>${m.highWaterMarkUsd.toFixed(0)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Calmar Ratio:</span>
                <strong style={{ color: "var(--bbg-accent)" }}>
                  {m.calmarRatio.toFixed(2)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Win Rate / Profit Factor:</span>
                <strong style={{ color: "var(--bbg-up)" }}>
                  {m.winRatePct.toFixed(1)}% / PF {m.profitFactor.toFixed(2)}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 3: TRADE EXECUTION BLOTTER (COLOR-CODED BY ASSET)           */}
      {/* =================================================================== */}
      {subTab === "BLOTTER" && (
        <div
          className="rounded-2xl border overflow-hidden"
          style={{
            backgroundColor: "var(--bbg-panel-alt)",
            borderColor: "var(--bbg-border)",
          }}
        >
          <div className="overflow-x-auto max-h-[460px]">
            <table className="w-full text-xs sm:text-sm font-mono-num border-collapse">
              <thead>
                <tr
                  className="border-b text-xs uppercase"
                  style={{
                    backgroundColor: "var(--bbg-panel-solid)",
                    borderColor: "var(--bbg-border)",
                    color: "var(--bbg-muted)",
                  }}
                >
                  <th className="p-3 text-left">วัน</th>
                  <th className="p-3 text-left">สินค้า</th>
                  <th className="p-3 text-left">คำสั่ง / กลยุทธ์</th>
                  <th className="p-3 text-right">จำนวน</th>
                  <th className="p-3 text-right">ราคา ($)</th>
                  <th className="p-3 text-right">Realized P&L</th>
                  <th className="p-3 text-left">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {session.recentLogs.map((log) => {
                  const assetCode = log.asset as CommodityCode;
                  const th = ASSET_VISUAL_COLORS[assetCode];
                  return (
                    <tr
                      key={log.id}
                      className="border-b"
                      style={{ borderColor: "var(--bbg-border)" }}
                    >
                      <td className="p-3">Day {log.day}</td>
                      <td className="p-3">
                        <span
                          className="px-2 py-0.5 rounded font-bold text-xs"
                          style={{
                            backgroundColor: th?.bgSoft ?? "transparent",
                            color: th?.hex ?? "var(--bbg-text)",
                          }}
                        >
                          {th?.emoji} {log.asset}
                        </span>
                      </td>
                      <td className="p-3">
                        {log.action}{" "}
                        <span style={{ color: "var(--bbg-secondary)" }}>
                          [{log.strategyTag}]
                        </span>
                      </td>
                      <td className="p-3 text-right">{log.quantity}</td>
                      <td className="p-3 text-right">
                        ${log.priceUsd.toFixed(2)}
                      </td>
                      <td
                        className="p-3 text-right font-bold"
                        style={{
                          color:
                            log.realizedPnlUsd > 0
                              ? "var(--bbg-up)"
                              : log.realizedPnlUsd < 0
                              ? "var(--bbg-down)"
                              : "var(--bbg-muted)",
                        }}
                      >
                        {log.realizedPnlUsd === 0
                          ? "—"
                          : `${
                              log.realizedPnlUsd > 0 ? "+" : ""
                            }$${log.realizedPnlUsd.toFixed(2)}`}
                      </td>
                      <td
                        className="p-3 font-sans text-xs"
                        style={{ color: "var(--bbg-muted)" }}
                      >
                        {log.notes}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* POST-ENTRY ORDER OUTCOME & WHAT-IF INSPECTOR MODAL */}
      <OrderOutcomeInspectorModal
        bundle={inspectedBundle}
        market={market}
        currentDay={currentDay}
        canTrade={canTrade}
        isSubmitting={isSubmitting}
        onClose={() => setInspectedBundle(null)}
        onExecuteOrder={onExecuteOrder}
      />
    </div>
  );
}
