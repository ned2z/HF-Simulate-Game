"use client";

import { PayoffChart } from "@/components/terminal/PayoffChart";
import { simulatePayoffDiagram } from "@/trade-system/black-scholes";
import {
  ASSET_VISUAL_COLORS,
  COMMODITIES,
  COMMODITY_ORDER,
} from "@/trade-system/commodities";
import {
  buildTemplateSimulatedLegs,
  STRATEGY_GUIDELINES,
} from "@/trade-system/strategy-guidelines";
import {
  CommodityCode,
  MarketSystemState,
  PortfolioState,
  StrategyTemplateId,
  TradeOrderPayload,
} from "@/trade-system/types";
import { CheckCircle2, Layers, Shield, Sparkles, Zap } from "lucide-react";
import React, { useMemo, useState } from "react";

interface AssetStrategyDeckProps {
  selectedAsset: CommodityCode;
  onSelectAsset: (asset: CommodityCode) => void;
  market: MarketSystemState;
  portfolio: PortfolioState;
  currentDay: number;
  canTrade: boolean;
  isSubmitting: boolean;
  initialTemplate?: StrategyTemplateId;
  onExecuteOrder: (order: TradeOrderPayload) => Promise<void>;
}

type CategoryFilter = "ALL" | "HEDGE" | "DIRECTIONAL" | "VOLATILITY";

const ALL_TEMPLATES: StrategyTemplateId[] = [
  "PROTECTIVE_PUT",
  "COLLAR",
  "COVERED_CALL",
  "BULL_CALL_SPREAD",
  "BEAR_PUT_SPREAD",
  "LONG_STRADDLE",
  "LONG_STRANGLE",
  "IRON_CONDOR",
];

const TEMPLATE_CATEGORY: Record<
  StrategyTemplateId,
  "HEDGE" | "DIRECTIONAL" | "VOLATILITY"
> = {
  PROTECTIVE_PUT: "HEDGE",
  COLLAR: "HEDGE",
  COVERED_CALL: "HEDGE",
  BULL_CALL_SPREAD: "DIRECTIONAL",
  BEAR_PUT_SPREAD: "DIRECTIONAL",
  LONG_STRADDLE: "VOLATILITY",
  LONG_STRANGLE: "VOLATILITY",
  IRON_CONDOR: "VOLATILITY",
};

/**
 * Renders a crisp mini SVG icon of the strategy's classic payoff curve
 */
function MiniPayoffDiagramIcon({
  points,
}: {
  points: Array<{ expiryPnl: number }>;
}) {
  if (points.length < 2) return null;
  const w = 108;
  const h = 44;
  const vals = points.map((p) => p.expiryPnl);
  const minV = Math.min(...vals, -5);
  const maxV = Math.max(...vals, 5);
  const span = Math.max(1, maxV - minV);

  const toY = (v: number) => h - 5 - ((v - minV) / span) * (h - 10);
  const zeroY = toY(0);
  const poly = points
    .map((p, idx) => {
      const x = 4 + (idx / (points.length - 1)) * (w - 8);
      return `${x.toFixed(1)},${toY(p.expiryPnl).toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="rounded border shrink-0"
      style={{
        backgroundColor: "rgba(0,0,0,0.28)",
        borderColor: "var(--bbg-border)",
      }}
    >
      <line
        x1={0}
        y1={zeroY}
        x2={w}
        y2={zeroY}
        stroke="var(--bbg-muted)"
        strokeDasharray="2 2"
        strokeWidth={1}
      />
      <polyline
        fill="none"
        stroke="var(--bbg-up)"
        strokeWidth={2.2}
        points={poly}
      />
    </svg>
  );
}

export function AssetStrategyDeck({
  selectedAsset,
  onSelectAsset,
  market,
  portfolio,
  currentDay,
  canTrade,
  isSubmitting,
  initialTemplate = "PROTECTIVE_PUT",
  onExecuteOrder,
}: AssetStrategyDeckProps) {
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [dte, setDte] = useState<number>(10);
  const [qty, setQty] = useState<number>(1);
  const [focusedTemplate, setFocusedTemplate] =
    useState<StrategyTemplateId>(initialTemplate);

  const feed = market.feeds[selectedAsset];
  const spec = COMMODITIES[selectedAsset];
  const existingSpot = portfolio.spots
    .filter((s) => s.asset === selectedAsset && !s.strategyGroupId)
    .reduce((sum, s) => sum + s.quantity, 0);

  // Determine which strategies are starred/recommended for THIS specific asset right now!
  const recommendedForAsset = useMemo(() => {
    const recs = new Set<StrategyTemplateId>();
    const activeNews = market.activeNewsToday.filter((n) =>
      n.directImpacts.some((i) => i.asset === selectedAsset)
    );
    for (const n of activeNews) {
      if (n.recommendedStrategyId) recs.add(n.recommendedStrategyId);
    }

    if (existingSpot > 0) {
      recs.add("PROTECTIVE_PUT");
      recs.add("COLLAR");
    }
    if (feed.impliedVol > spec.baseAnnualVol * 1.2) {
      recs.add("IRON_CONDOR");
      recs.add("COLLAR");
    } else if (feed.changePct >= 1.5) {
      recs.add("BULL_CALL_SPREAD");
    } else if (feed.changePct <= -1.5) {
      recs.add("BEAR_PUT_SPREAD");
    } else {
      recs.add("LONG_STRADDLE");
    }
    return recs;
  }, [market.activeNewsToday, selectedAsset, existingSpot, feed, spec]);

  // Pre-compute live simulated legs & payoff metrics for ALL 8 templates on the selected asset!
  const computedCards = useMemo(() => {
    return ALL_TEMPLATES.map((id) => {
      const guide = STRATEGY_GUIDELINES[id];
      const needsSpot =
        id === "PROTECTIVE_PUT" || id === "COLLAR" || id === "COVERED_CALL";

      const fullLegs = buildTemplateSimulatedLegs({
        templateId: id,
        asset: selectedAsset,
        spotPrice: feed.spotPrice,
        baseIv: feed.impliedVol,
        riskFreeRate: market.riskFreeRate,
        currentDay,
        daysToExpiry: dte,
        quantity: qty,
        includeUnderlyingSpot: true,
      });

      const payoff = simulatePayoffDiagram({
        asset: selectedAsset,
        spotPrice: feed.spotPrice,
        impliedVol: feed.impliedVol,
        riskFreeRate: market.riskFreeRate,
        legs: fullLegs,
      });

      // Calculate actual cash needed considering existing Spot in player's portfolio!
      const optionOnlyLegs = fullLegs.filter((l) => l.kind === "OPTION");
      const optionNetCashflow = optionOnlyLegs.reduce(
        (acc, l) =>
          acc + (l.side === "LONG" ? -1 : 1) * l.entryPrice * l.quantity,
        0
      );
      const missingSpotUnits = needsSpot ? Math.max(0, qty - existingSpot) : 0;
      const totalUpfrontCashChange =
        optionNetCashflow - missingSpotUnits * feed.spotPrice;

      return {
        id,
        guide,
        category: TEMPLATE_CATEGORY[id],
        isRecommended: recommendedForAsset.has(id),
        needsSpot,
        usesExistingSpot: needsSpot && existingSpot >= qty,
        fullLegs,
        optionOnlyLegs,
        payoff,
        totalUpfrontCashChange,
      };
    });
  }, [
    selectedAsset,
    feed,
    market.riskFreeRate,
    currentDay,
    dte,
    qty,
    existingSpot,
    recommendedForAsset,
  ]);

  const visibleCards = useMemo(() => {
    const filtered =
      category === "ALL"
        ? computedCards
        : computedCards.filter((c) => c.category === category);
    // Sort recommended cards to the front for instant clarity
    return [...filtered].sort(
      (a, b) => Number(b.isRecommended) - Number(a.isRecommended)
    );
  }, [computedCards, category]);

  const activeFocusedCard =
    computedCards.find((c) => c.id === focusedTemplate) ?? computedCards[0];

  return (
    <div className="space-y-4">
      {/* 1. ASSET SELECTOR PILLS (10 COMMODITIES) */}
      <div
        className="rounded-xl border p-3.5 space-y-3"
        style={{
          backgroundColor: "var(--bbg-panel)",
          borderColor: "var(--bbg-border)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers
              className="w-5 h-5"
              style={{ color: "var(--bbg-accent)" }}
            />
            <h3 className="text-base font-bold">
              การ์ดกลยุทธ์หลายขาแยกตามสินค้า (Asset-Specific Multi-Leg Strategy Deck)
            </h3>
          </div>
          {existingSpot > 0 && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              พอร์ตคุณมี Spot {selectedAsset} อยู่ {existingSpot} หน่วย (ผูกเกราะประกันได้ทันทีโดยไม่ต้องซื้อ Spot ซ้ำ!)
            </span>
          )}
        </div>

        {/* 10 Asset Quick-Switch Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {COMMODITY_ORDER.map((c) => {
            const f = market.feeds[c];
            const active = selectedAsset === c;
            const isUp = f.changePct >= 0;
            const theme = ASSET_VISUAL_COLORS[c];
            return (
              <button
                key={c}
                type="button"
                onClick={() => onSelectAsset(c)}
                className="p-2 rounded-lg border-2 text-left transition cursor-pointer font-mono-num"
                style={{
                  backgroundColor: active
                    ? theme.bgSoft
                    : "var(--bbg-panel-alt)",
                  borderColor: active ? theme.hex : "var(--bbg-border)",
                }}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span style={{ color: theme.hex }}>
                    {theme.emoji} {c}
                  </span>
                  <span
                    style={{
                      color: isUp ? "var(--bbg-up)" : "var(--bbg-down)",
                    }}
                  >
                    {isUp ? "+" : ""}
                    {f.changePct.toFixed(1)}%
                  </span>
                </div>
                <div className="text-sm font-bold mt-0.5">
                  ${f.spotPrice.toFixed(0)}
                </div>
                <div
                  className="text-[11px]"
                  style={{ color: "var(--bbg-secondary)" }}
                >
                  IV {(f.impliedVol * 100).toFixed(0)}%
                </div>
              </button>
            );
          })}
        </div>

        {/* Controls Row: Category Filter + DTE + Quantity */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            {(
              [
                { id: "ALL", label: "ทั้งหมด (8 ท่า)" },
                { id: "HEDGE", label: "🛡️ ป้องกันความเสี่ยงพอร์ต" },
                { id: "DIRECTIONAL", label: "🚀 เก็งขึ้น/ลง จำกัดงบ" },
                { id: "VOLATILITY", label: "💥 ดักข่าวแรง / กินค่าเวลา" },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className="px-3 py-1.5 rounded-lg border font-semibold cursor-pointer transition"
                style={{
                  borderColor:
                    category === cat.id
                      ? "var(--bbg-accent)"
                      : "var(--bbg-border)",
                  backgroundColor:
                    category === cat.id
                      ? "var(--bbg-accent)"
                      : "var(--bbg-panel-alt)",
                  color: category === cat.id ? "#07090D" : "var(--bbg-text)",
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm font-mono-num">
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--bbg-muted)" }}>วันหมดอายุ:</span>
              {[5, 10, 20].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDte(d)}
                  className="px-2.5 py-1 rounded-md border font-bold cursor-pointer"
                  style={{
                    borderColor:
                      dte === d ? "var(--bbg-secondary)" : "var(--bbg-border)",
                    backgroundColor:
                      dte === d ? "rgba(0,212,255,0.16)" : "transparent",
                    color:
                      dte === d ? "var(--bbg-secondary)" : "var(--bbg-muted)",
                  }}
                >
                  {d} วัน
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--bbg-muted)" }}>จำนวนหน่วย:</span>
              {[1, 2, 5, 10].map((qVal) => (
                <button
                  key={qVal}
                  type="button"
                  onClick={() => setQty(qVal)}
                  className="px-2.5 py-1 rounded-md border font-bold cursor-pointer"
                  style={{
                    borderColor:
                      qty === qVal ? "var(--bbg-accent)" : "var(--bbg-border)",
                    backgroundColor:
                      qty === qVal ? "var(--bbg-accent-soft)" : "transparent",
                    color:
                      qty === qVal ? "var(--bbg-accent)" : "var(--bbg-text)",
                  }}
                >
                  {qVal}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. VISUAL STRATEGY CARDS GRID + LIVE INTERACTIVE PAYOFF PREVIEW */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Cards List */}
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleCards.map((card) => {
            const isFocused = focusedTemplate === card.id;
            return (
              <div
                key={card.id}
                onClick={() => setFocusedTemplate(card.id)}
                className="rounded-xl border-2 p-3.5 flex flex-col justify-between gap-3 transition cursor-pointer hover:brightness-105"
                style={{
                  backgroundColor: isFocused
                    ? "var(--bbg-panel-alt)"
                    : "var(--bbg-panel)",
                  borderColor: isFocused
                    ? "var(--bbg-accent)"
                    : card.isRecommended
                    ? "var(--bbg-secondary)"
                    : "var(--bbg-border)",
                }}
              >
                <div className="space-y-2.5">
                  {/* Top Header + Mini Payoff SVG */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-bold font-mono-num"
                          style={{
                            backgroundColor: "var(--bbg-accent)",
                            color: "#07090D",
                          }}
                        >
                          {card.guide.code}
                        </span>
                        {card.isRecommended && (
                          <span className="px-2 py-0.5 rounded text-xs font-bold bg-cyan-500/20 text-cyan-300 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> แนะนำสำหรับ {selectedAsset}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-base leading-snug">
                        {card.guide.nameTh}
                      </h4>
                    </div>
                    <MiniPayoffDiagramIcon points={card.payoff.points} />
                  </div>

                  {/* Visual Leg Breakdown Pills tailored to selectedAsset */}
                  <div className="space-y-1">
                    <div
                      className="text-xs font-semibold"
                      style={{ color: "var(--bbg-muted)" }}
                    >
                      โครงสร้างสัญญาจริงบน {selectedAsset} ({qty} หน่วย • {dte} วัน):
                    </div>
                    <div className="flex flex-col gap-1">
                      {card.needsSpot && (
                        <div className="px-2.5 py-1 rounded-md text-xs font-mono-num flex items-center justify-between bg-emerald-500/10 border border-emerald-500/30">
                          <span>
                            {card.usesExistingSpot
                              ? `🔗 ผูกกับ Spot ${selectedAsset} เดิมในพอร์ต`
                              : `🟢 ซื้อ Spot ${selectedAsset} × ${qty}`}
                          </span>
                          <span className="font-bold">
                            {card.usesExistingSpot
                              ? "$0 (มีของแล้ว)"
                              : `$${(feed.spotPrice * qty).toFixed(0)}`}
                          </span>
                        </div>
                      )}
                      {card.optionOnlyLegs.map((leg, i) => {
                        const isBuy = leg.side === "LONG";
                        return (
                          <div
                            key={i}
                            className="px-2.5 py-1 rounded-md text-xs font-mono-num flex items-center justify-between border"
                            style={{
                              backgroundColor: isBuy
                                ? "rgba(0, 212, 255, 0.08)"
                                : "rgba(255, 153, 0, 0.10)",
                              borderColor: isBuy
                                ? "rgba(0, 212, 255, 0.35)"
                                : "rgba(255, 153, 0, 0.35)",
                            }}
                          >
                            <span>
                              {isBuy ? "🔵 ซื้อ" : "🟠 ขาย"} {leg.right} Strike $
                              {leg.strike}
                            </span>
                            <span className="font-bold">
                              {isBuy ? "จ่าย " : "รับ "}
                              ${(leg.entryPrice * leg.quantity).toFixed(2)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Clear Profit / Loss Summary + Execute CTA */}
                <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: "var(--bbg-border)" }}>
                  <div className="grid grid-cols-3 gap-1.5 text-xs font-mono-num">
                    <div
                      className="rounded p-1.5"
                      style={{ backgroundColor: "var(--bbg-panel-solid)" }}
                    >
                      <div style={{ color: "var(--bbg-muted)" }}>งบจ่าย/รับสุทธิ</div>
                      <div className="font-bold text-sm">
                        {card.totalUpfrontCashChange >= 0
                          ? `รับ +$${card.totalUpfrontCashChange.toFixed(1)}`
                          : `ใช้ $${Math.abs(
                              card.totalUpfrontCashChange
                            ).toFixed(1)}`}
                      </div>
                    </div>
                    <div
                      className="rounded p-1.5"
                      style={{ backgroundColor: "var(--bbg-panel-solid)" }}
                    >
                      <div style={{ color: "var(--bbg-muted)" }}>กำไรสูงสุด</div>
                      <div
                        className="font-bold text-sm"
                        style={{ color: "var(--bbg-up)" }}
                      >
                        {card.payoff.maxProfit === "UNLIMITED"
                          ? "ไม่จำกัด!"
                          : `+$${card.payoff.maxProfit.toFixed(0)}`}
                      </div>
                    </div>
                    <div
                      className="rounded p-1.5"
                      style={{ backgroundColor: "var(--bbg-panel-solid)" }}
                    >
                      <div style={{ color: "var(--bbg-muted)" }}>ขาดทุนสูงสุด</div>
                      <div
                        className="font-bold text-sm"
                        style={{ color: "var(--bbg-down)" }}
                      >
                        {card.payoff.maxLoss === "UNLIMITED"
                          ? "ไม่จำกัด"
                          : `$${card.payoff.maxLoss.toFixed(0)}`}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canTrade || isSubmitting}
                    onClick={(e) => {
                      e.stopPropagation();
                      onExecuteOrder({
                        orderType: "STRATEGY_TEMPLATE",
                        templateId: card.id,
                        asset: selectedAsset,
                        quantity: qty,
                        daysToExpiry: dte,
                      });
                    }}
                    className="w-full py-2.5 px-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition hover:brightness-110 disabled:opacity-45"
                    style={{
                      backgroundColor: "var(--bbg-accent)",
                      color: "#07090D",
                    }}
                  >
                    <Zap className="w-4 h-4" />
                    เปิดกลยุทธ์ {card.guide.code} บน {selectedAsset} ({qty}x)
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Sticky Full Payoff Chart & Educational Breakdown */}
        <div className="xl:col-span-5 space-y-3 xl:sticky xl:top-2">
          <div
            className="rounded-xl border-2 p-4 space-y-3"
            style={{
              backgroundColor: "var(--bbg-panel)",
              borderColor: "var(--bbg-accent)",
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <span
                  className="text-xs font-mono-num font-bold uppercase"
                  style={{ color: "var(--bbg-accent)" }}
                >
                  LIVE STRATEGY INSPECTOR • {selectedAsset} ({spec.nameTh})
                </span>
                <h4 className="text-lg font-bold">
                  {activeFocusedCard.guide.nameTh}
                </h4>
              </div>
              <Shield
                className="w-6 h-6 shrink-0"
                style={{ color: "var(--bbg-secondary)" }}
              />
            </div>

            <PayoffChart
              analysis={activeFocusedCard.payoff}
              spotPrice={feed.spotPrice}
              assetCode={`${selectedAsset} × ${qty}`}
            />

            <div
              className="rounded-lg p-3 text-sm space-y-1.5 leading-relaxed"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
              }}
            >
              <div>
                <strong style={{ color: "var(--bbg-secondary)" }}>
                  เหมาะกับจังหวะไหน:{" "}
                </strong>
                <span>{activeFocusedCard.guide.whenToUseTh}</span>
              </div>
              <div>
                <strong style={{ color: "var(--bbg-accent)" }}>
                  พฤติกรรมค่า Greeks:{" "}
                </strong>
                <span style={{ color: "var(--bbg-muted)" }}>
                  {activeFocusedCard.guide.greeksNoteTh}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
