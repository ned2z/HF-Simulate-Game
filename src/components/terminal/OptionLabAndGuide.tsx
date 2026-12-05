"use client";

import {
  generateOptionChainForAsset,
  simulatePayoffDiagram,
} from "@/trade-system/black-scholes";
import { COMMODITIES, COMMODITY_ORDER } from "@/trade-system/commodities";
import {
  buildTemplateSimulatedLegs,
  GOLD_1000_RISK_CASE_STUDY,
  INSTRUMENT_COMPARISON_GUIDE,
  STRATEGY_GUIDELINES,
} from "@/trade-system/strategy-guidelines";
import { AssetStrategyDeck } from "@/components/game/AssetStrategyDeck";
import {
  CommodityCode,
  MarketSystemState,
  OptionRight,
  PortfolioState,
  PositionSide,
  StrategyTemplateId,
  TradeOrderPayload,
} from "@/trade-system/types";
import { BookOpen, CheckCircle2, ShieldAlert, Sparkles } from "lucide-react";
import React, { useMemo, useState } from "react";
import { PayoffChart } from "./PayoffChart";

interface OptionLabProps {
  selectedAsset: CommodityCode;
  onSelectAsset: (c: CommodityCode) => void;
  market: MarketSystemState;
  portfolio: PortfolioState;
  currentDay: number;
  canTrade: boolean;
  isSubmitting: boolean;
  initialTemplate?: StrategyTemplateId;
  onExecuteOrder: (order: TradeOrderPayload) => Promise<void>;
}

const STRATEGY_IDS: StrategyTemplateId[] = [
  "PROTECTIVE_PUT",
  "COLLAR",
  "COVERED_CALL",
  "BULL_CALL_SPREAD",
  "BEAR_PUT_SPREAD",
  "LONG_STRADDLE",
  "LONG_STRANGLE",
  "IRON_CONDOR",
];

export function OptionLabPanel({
  selectedAsset,
  onSelectAsset,
  market,
  portfolio,
  currentDay,
  canTrade,
  isSubmitting,
  initialTemplate,
  onExecuteOrder,
}: OptionLabProps) {
  const [dte, setDte] = useState<number>(10);
  const [qty, setQty] = useState<number>(1);

  const feed = market.feeds[selectedAsset];
  const spec = COMMODITIES[selectedAsset];

  const chain = useMemo(
    () =>
      generateOptionChainForAsset({
        asset: selectedAsset,
        spotPrice: feed.spotPrice,
        baseIv: feed.impliedVol,
        riskFreeRate: market.riskFreeRate,
        currentDay,
        daysToExpiry: dte,
      }),
    [selectedAsset, feed.spotPrice, feed.impliedVol, market.riskFreeRate, currentDay, dte]
  );

  const handleSingleLeg = (
    right: OptionRight,
    side: PositionSide,
    strike: number
  ) => {
    onExecuteOrder({
      orderType: "OPTION_OPEN",
      asset: selectedAsset,
      right,
      side,
      strike,
      daysToExpiry: dte,
      quantity: qty,
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. UPGRADED VISUAL ASSET-SPECIFIC MULTI-LEG STRATEGY DECK */}
      <AssetStrategyDeck
        selectedAsset={selectedAsset}
        onSelectAsset={onSelectAsset}
        market={market}
        portfolio={portfolio}
        currentDay={currentDay}
        canTrade={canTrade}
        isSubmitting={isSubmitting}
        initialTemplate={initialTemplate}
        onExecuteOrder={onExecuteOrder}
      />

      {/* 2. BLACK-SCHOLES LIVE OPTION CHAIN TABLE (CRISP LARGER TYPOGRAPHY) */}
      <div
        className="rounded-xl border-2 overflow-hidden"
        style={{
          backgroundColor: "var(--bbg-panel)",
          borderColor: "var(--bbg-border)",
        }}
      >
        <div
          className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 text-sm"
          style={{ borderColor: "var(--bbg-border)" }}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="px-2.5 py-1 rounded font-mono-num font-bold"
              style={{ backgroundColor: "var(--bbg-accent)", color: "#07090D" }}
            >
              BLACK-SCHOLES LIVE OPTION CHAIN
            </span>
            <span className="font-bold text-base">
              {selectedAsset} ({spec.nameTh}) • Spot ${feed.spotPrice.toFixed(2)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono-num text-sm">
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--bbg-muted)" }}>DTE:</span>
              {[5, 10, 20].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDte(d)}
                  className="px-2.5 py-1 rounded border font-bold cursor-pointer"
                  style={{
                    borderColor:
                      dte === d ? "var(--bbg-accent)" : "var(--bbg-border)",
                    backgroundColor:
                      dte === d ? "var(--bbg-accent-soft)" : "transparent",
                    color: dte === d ? "var(--bbg-accent)" : "var(--bbg-muted)",
                  }}
                >
                  {d} วัน
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--bbg-muted)" }}>จำนวน:</span>
              <input
                type="number"
                min={1}
                max={100}
                step={spec.lotStep}
                value={qty}
                onChange={(e) =>
                  setQty(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-20 px-2.5 py-1 rounded border text-right font-mono-num font-bold"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                  color: "var(--bbg-text)",
                }}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm font-mono-num border-collapse">
            <thead>
              <tr
                className="border-b text-xs uppercase tracking-wider"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                  color: "var(--bbg-muted)",
                }}
              >
                <th className="py-3 px-3 text-left">คำสั่ง CALL</th>
                <th className="py-3 px-3 text-right">Delta (Δ)</th>
                <th className="py-3 px-3 text-right">Theta/วัน</th>
                <th className="py-3 px-3 text-right">Bid / Ask ($)</th>
                <th
                  className="py-3 px-4 text-center font-bold text-sm"
                  style={{ color: "var(--bbg-accent)" }}
                >
                  STRIKE PRICE
                </th>
                <th className="py-3 px-3 text-left">Bid / Ask ($)</th>
                <th className="py-3 px-3 text-right">Delta (Δ)</th>
                <th className="py-3 px-3 text-right">IV (%)</th>
                <th className="py-3 px-3 text-right">คำสั่ง PUT</th>
              </tr>
            </thead>
            <tbody>
              {chain.strikes.map((strike, idx) => {
                const call = chain.calls[idx];
                const put = chain.puts[idx];
                const isAtm = call.moneynessLabel === "ATM";
                return (
                  <tr
                    key={strike}
                    className="border-b transition hover:bg-white/5"
                    style={{
                      borderColor: "var(--bbg-border)",
                      backgroundColor: isAtm
                        ? "var(--bbg-accent-soft)"
                        : "transparent",
                    }}
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canTrade || isSubmitting}
                          onClick={() => handleSingleLeg("CALL", "LONG", strike)}
                          className="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer disabled:opacity-40"
                          style={{
                            backgroundColor: "rgba(0,230,118,0.2)",
                            color: "var(--bbg-up)",
                          }}
                        >
                          BUY CALL
                        </button>
                        <button
                          type="button"
                          disabled={!canTrade || isSubmitting}
                          onClick={() => handleSingleLeg("CALL", "SHORT", strike)}
                          className="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer disabled:opacity-40"
                          style={{
                            backgroundColor: "rgba(255,71,102,0.2)",
                            color: "var(--bbg-down)",
                          }}
                        >
                          WRITE
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold" style={{ color: "var(--bbg-up)" }}>
                      +{call.delta.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right" style={{ color: "var(--bbg-muted)" }}>
                      {call.theta.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      ${call.bidPrice.toFixed(2)} / ${call.askPrice.toFixed(2)}
                    </td>

                    <td
                      className="py-2.5 px-4 text-center font-bold text-base"
                      style={{
                        backgroundColor: "var(--bbg-panel-alt)",
                        color: isAtm ? "var(--bbg-accent)" : "var(--bbg-text)",
                      }}
                    >
                      ${strike}
                      {isAtm && (
                        <span className="ml-1.5 text-xs px-1.5 py-0.5 rounded bg-amber-500/25">
                          ATM
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-left font-bold">
                      ${put.bidPrice.toFixed(2)} / ${put.askPrice.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold" style={{ color: "var(--bbg-down)" }}>
                      {put.delta.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold" style={{ color: "var(--bbg-secondary)" }}>
                      {(put.impliedVol * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={!canTrade || isSubmitting}
                          onClick={() => handleSingleLeg("PUT", "LONG", strike)}
                          className="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer disabled:opacity-40"
                          style={{
                            backgroundColor: "rgba(0,230,118,0.2)",
                            color: "var(--bbg-up)",
                          }}
                        >
                          BUY PUT
                        </button>
                        <button
                          type="button"
                          disabled={!canTrade || isSubmitting}
                          onClick={() => handleSingleLeg("PUT", "SHORT", strike)}
                          className="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer disabled:opacity-40"
                          style={{
                            backgroundColor: "rgba(255,71,102,0.2)",
                            color: "var(--bbg-down)",
                          }}
                        >
                          WRITE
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
    </div>
  );
}

interface StrategyGuidePanelProps {
  market: MarketSystemState;
  currentDay: number;
  canTrade: boolean;
  isSubmitting: boolean;
  onExecuteOrder: (order: TradeOrderPayload) => Promise<void>;
  onJumpToOptionLab: (asset: CommodityCode) => void;
}

export function StrategyGuidePanel({
  market,
  currentDay,
  canTrade,
  isSubmitting,
  onExecuteOrder,
  onJumpToOptionLab,
}: StrategyGuidePanelProps) {
  const [holdingStatus, setHoldingStatus] = useState<"HOLDING_SPOT" | "NO_SPOT">(
    "HOLDING_SPOT"
  );
  const [outlook, setOutlook] = useState<
    "PROTECT_DOWNSIDE" | "BULLISH" | "BEARISH" | "BIG_VOL" | "SIDEWAYS"
  >("PROTECT_DOWNSIDE");
  const [selectedCaseTemplate, setSelectedCaseTemplate] =
    useState<StrategyTemplateId>("PROTECTIVE_PUT");

  // Interactive Strategy Wizard Mapping
  const wizardRecommendation: StrategyTemplateId = useMemo(() => {
    if (holdingStatus === "HOLDING_SPOT") {
      if (outlook === "PROTECT_DOWNSIDE") return "PROTECTIVE_PUT";
      if (outlook === "SIDEWAYS") return "COVERED_CALL";
      return "COLLAR";
    } else {
      if (outlook === "BULLISH") return "BULL_CALL_SPREAD";
      if (outlook === "BEARISH") return "BEAR_PUT_SPREAD";
      if (outlook === "BIG_VOL") return "LONG_STRADDLE";
      if (outlook === "SIDEWAYS") return "IRON_CONDOR";
      return "BULL_CALL_SPREAD";
    }
  }, [holdingStatus, outlook]);

  const recommendedEntry = STRATEGY_GUIDELINES[wizardRecommendation];
  const goldFeed = market.feeds.GOLD;

  // Live Payoff Preview for GOLD $1,000 Case Study
  const goldPreviewPayoff = useMemo(() => {
    const legs = buildTemplateSimulatedLegs({
      templateId: selectedCaseTemplate,
      asset: "GOLD",
      spotPrice: goldFeed.spotPrice,
      baseIv: goldFeed.impliedVol,
      riskFreeRate: market.riskFreeRate,
      currentDay,
      daysToExpiry: 10,
      quantity: 1,
      includeUnderlyingSpot: true,
    });
    return simulatePayoffDiagram({
      asset: "GOLD",
      spotPrice: goldFeed.spotPrice,
      impliedVol: goldFeed.impliedVol,
      riskFreeRate: market.riskFreeRate,
      legs,
    });
  }, [selectedCaseTemplate, goldFeed, market.riskFreeRate, currentDay]);

  return (
    <div className="space-y-5">
      {/* HERO CASE STUDY: GOLD $1,000 USD RISK LIMITING PLAYBOOK */}
      <div
        className="rounded border p-4 space-y-4"
        style={{
          backgroundColor: "var(--bbg-panel)",
          borderColor: "var(--bbg-accent)",
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldAlert
                className="w-5 h-5"
                style={{ color: "var(--bbg-accent)" }}
              />
              <span
                className="text-xs font-bold px-2 py-0.5 rounded font-mono-num"
                style={{
                  backgroundColor: "var(--bbg-accent)",
                  color: "#07090D",
                }}
              >
                FEATURED GUIDELINE • GOLD $1,000 USD CASE STUDY
              </span>
            </div>
            <h2 className="text-lg font-bold">
              กรณีศึกษาภาคปฏิบัติ: หากคุณมีทองคำ (GOLD) มูลค่า $1,000 USD จะใช้ Option Strategy ไหนจำกัดความเสี่ยง?
            </h2>
            <p className="text-xs" style={{ color: "var(--bbg-muted)" }}>
              เปรียบเทียบผลกำไร/ขาดทุนจริงเมื่อเกิดเหตุการณ์ไม่คาดฝัน (ตั้งแต่ทองถล่ม -15% ไปจนถึงพุ่งแรง +15%) พร้อมกดใช้งานจริงได้ทันทีในคลิกเดียว
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToOptionLab("GOLD")}
            className="px-3 py-1.5 rounded border text-xs font-bold cursor-pointer"
            style={{
              borderColor: "var(--bbg-secondary)",
              color: "var(--bbg-secondary)",
            }}
          >
            เปิด GOLD ในห้องทดลอง Option Lab →
          </button>
        </div>

        {/* Stress Test Comparison Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr
                className="border-b font-mono-num"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                  color: "var(--bbg-muted)",
                }}
              >
                <th className="p-2.5 text-left">แนวทางบริหารพอร์ต GOLD $1,000</th>
                <th className="p-2.5 text-left">ต้นทุนค่าประกัน</th>
                <th className="p-2.5 text-right" style={{ color: "var(--bbg-down)" }}>
                  วิกฤต -15% ($850)
                </th>
                <th className="p-2.5 text-right" style={{ color: "var(--bbg-down)" }}>
                  ย่อตัว -5% ($950)
                </th>
                <th className="p-2.5 text-right">นิ่ง 0% ($1,000)</th>
                <th className="p-2.5 text-right" style={{ color: "var(--bbg-up)" }}>
                  ขึ้น +5% ($1,050)
                </th>
                <th className="p-2.5 text-right" style={{ color: "var(--bbg-up)" }}>
                  พุ่ง +15% ($1,150)
                </th>
                <th className="p-2.5 text-center">ทดลองใช้งาน</th>
              </tr>
            </thead>
            <tbody>
              {GOLD_1000_RISK_CASE_STUDY.map((row) => {
                const isSelected =
                  row.templateId && row.templateId === selectedCaseTemplate;
                return (
                  <tr
                    key={row.id}
                    className="border-b"
                    style={{
                      borderColor: "var(--bbg-border)",
                      backgroundColor: isSelected
                        ? "var(--bbg-accent-soft)"
                        : "transparent",
                    }}
                  >
                    <td className="p-2.5">
                      <div className="font-bold">{row.titleTh}</div>
                      <div
                        className="text-[11px] mt-0.5"
                        style={{ color: "var(--bbg-muted)" }}
                      >
                        {row.verdictTh}
                      </div>
                    </td>
                    <td className="p-2.5 font-mono-num">{row.upfrontCostLabel}</td>
                    {[
                      row.pnlIfCrashMinus15Pct,
                      row.pnlIfDipMinus5Pct,
                      row.pnlIfFlat,
                      row.pnlIfRallyPlus5Pct,
                      row.pnlIfSurgePlus15Pct,
                    ].map((val, i) => (
                      <td
                        key={i}
                        className="p-2.5 text-right font-mono-num font-bold"
                        style={{
                          color:
                            val > 0
                              ? "var(--bbg-up)"
                              : val < 0
                              ? "var(--bbg-down)"
                              : "var(--bbg-muted)",
                        }}
                      >
                        {val >= 0 ? `+$${val}` : `-$${Math.abs(val)}`}
                      </td>
                    ))}
                    <td className="p-2.5 text-center">
                      {row.templateId ? (
                        <div className="flex flex-col gap-1 items-center">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCaseTemplate(row.templateId!)
                            }
                            className="px-2 py-1 rounded border text-[11px] cursor-pointer w-full"
                            style={{
                              borderColor: "var(--bbg-border)",
                              color: "var(--bbg-secondary)",
                            }}
                          >
                            ดูกราฟ Payoff
                          </button>
                          <button
                            type="button"
                            disabled={!canTrade || isSubmitting}
                            onClick={() =>
                              onExecuteOrder({
                                orderType: "STRATEGY_TEMPLATE",
                                templateId: row.templateId!,
                                asset: "GOLD",
                                quantity: 1,
                                daysToExpiry: 10,
                              })
                            }
                            className="px-2 py-1 rounded text-[11px] font-bold cursor-pointer w-full disabled:opacity-40"
                            style={{
                              backgroundColor: "var(--bbg-accent)",
                              color: "#07090D",
                            }}
                          >
                            ใช้กับ GOLD 1 หน่วย
                          </button>
                        </div>
                      ) : (
                        <span
                          className="text-[11px]"
                          style={{ color: "var(--bbg-muted)" }}
                        >
                          ไม่มีเกราะป้องกัน
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Live Payoff Chart of Selected Gold Strategy */}
        <PayoffChart
          analysis={goldPreviewPayoff}
          spotPrice={goldFeed.spotPrice}
          assetCode={`GOLD (${STRATEGY_GUIDELINES[selectedCaseTemplate].code})`}
        />
      </div>

      {/* INTERACTIVE STRATEGY WIZARD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-6 rounded border p-4 space-y-3"
          style={{
            backgroundColor: "var(--bbg-panel)",
            borderColor: "var(--bbg-border)",
          }}
        >
          <div className="flex items-center gap-2">
            <Sparkles
              className="w-4 h-4"
              style={{ color: "var(--bbg-secondary)" }}
            />
            <h3 className="font-bold text-sm">
              เครื่องมือช่วยเลือกกลยุทธ์อัตโนมัติ (Interactive Strategy Advisor)
            </h3>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold" style={{ color: "var(--bbg-muted)" }}>
              คำถามที่ 1: ตอนนี้คุณถือ Spot ของสินค้านั้นอยู่ในพอร์ตหรือยัง?
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setHoldingStatus("HOLDING_SPOT")}
                className="p-2 rounded border text-left cursor-pointer"
                style={{
                  borderColor:
                    holdingStatus === "HOLDING_SPOT"
                      ? "var(--bbg-accent)"
                      : "var(--bbg-border)",
                  backgroundColor:
                    holdingStatus === "HOLDING_SPOT"
                      ? "var(--bbg-accent-soft)"
                      : "var(--bbg-panel-alt)",
                }}
              >
                <div className="font-bold">ถือ Spot อยู่แล้ว</div>
                <div className="text-[11px]" style={{ color: "var(--bbg-muted)" }}>
                  เช่น ถือครอง GOLD $1,000 อยู่
                </div>
              </button>
              <button
                type="button"
                onClick={() => setHoldingStatus("NO_SPOT")}
                className="p-2 rounded border text-left cursor-pointer"
                style={{
                  borderColor:
                    holdingStatus === "NO_SPOT"
                      ? "var(--bbg-accent)"
                      : "var(--bbg-border)",
                  backgroundColor:
                    holdingStatus === "NO_SPOT"
                      ? "var(--bbg-accent-soft)"
                      : "var(--bbg-panel-alt)",
                }}
              >
                <div className="font-bold">ยังไม่มีของ (ถือเงินสด USD)</div>
                <div className="text-[11px]" style={{ color: "var(--bbg-muted)" }}>
                  ต้องการเปิดกลยุทธ์ด้วย Option ล้วน
                </div>
              </button>
            </div>

            <div className="font-semibold pt-2" style={{ color: "var(--bbg-muted)" }}>
              คำถามที่ 2: จากข่าวและกราฟ คุณประเมินสถานการณ์ตลาดอย่างไร?
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {[
                { id: "PROTECT_DOWNSIDE", label: "กลัวร่วงหนัก / เน้นจำกัดความเสี่ยง" },
                { id: "BULLISH", label: "มองขาขึ้นตามข่าวบวก" },
                { id: "BEARISH", label: "มองขาลงตามข่าวลบ" },
                { id: "BIG_VOL", label: "ระเบิดแรงแน่แต่ไม่รู้ทิศ!" },
                { id: "SIDEWAYS", label: "ตลาดนิ่งแกว่งแคบ กินค่าเวลา" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOutlook(opt.id as typeof outlook)}
                  className="p-2 rounded border text-left cursor-pointer text-[11px] font-medium"
                  style={{
                    borderColor:
                      outlook === opt.id
                        ? "var(--bbg-secondary)"
                        : "var(--bbg-border)",
                    color:
                      outlook === opt.id
                        ? "var(--bbg-secondary)"
                        : "var(--bbg-text)",
                    backgroundColor: "var(--bbg-panel-alt)",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className="rounded border p-3 space-y-1.5 text-xs"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-accent)",
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="font-bold text-sm"
                style={{ color: "var(--bbg-accent)" }}
              >
                กลยุทธ์ที่แนะนำ: {recommendedEntry.nameTh}
              </span>
              <span className="font-mono-num px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                {recommendedEntry.badgeTh}
              </span>
            </div>
            <p>{recommendedEntry.whenToUseTh}</p>
            <div className="space-y-0.5 pt-1" style={{ color: "var(--bbg-muted)" }}>
              {recommendedEntry.legsSummaryTh.map((l, i) => (
                <div key={i}>• {l}</div>
              ))}
            </div>
            <div className="pt-1 font-mono-num text-[11px]" style={{ color: "var(--bbg-secondary)" }}>
              Greeks: {recommendedEntry.greeksNoteTh}
            </div>
          </div>
        </div>

        {/* SPOT vs PERP vs OPTION EDUCATIONAL MATRIX */}
        <div
          className="lg:col-span-6 rounded border p-4 space-y-3"
          style={{
            backgroundColor: "var(--bbg-panel)",
            borderColor: "var(--bbg-border)",
          }}
        >
          <div className="flex items-center gap-2">
            <BookOpen
              className="w-4 h-4"
              style={{ color: "var(--bbg-accent)" }}
            />
            <h3 className="font-bold text-sm">
              เข้าใจความแตกต่าง: Spot vs Perpetual Futures (Perp) vs Option
            </h3>
          </div>

          <div className="space-y-2.5 text-xs">
            {INSTRUMENT_COMPARISON_GUIDE.map((item, idx) => (
              <div
                key={idx}
                className="rounded border p-2.5 space-y-1"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <div
                  className="font-bold font-mono-num"
                  style={{ color: "var(--bbg-accent)" }}
                >
                  {item.instrument} • อัตราทด: {item.leverage}
                </div>
                <div>
                  <strong style={{ color: "var(--bbg-down)" }}>
                    ความเสี่ยงล้างพอร์ต:{" "}
                  </strong>
                  <span>{item.liquidationRisk}</span>
                </div>
                <div>
                  <strong style={{ color: "var(--bbg-secondary)" }}>
                    ต้นทุนถือครองข้ามวัน:{" "}
                  </strong>
                  <span>{item.timeCost}</span>
                </div>
                <div style={{ color: "var(--bbg-muted)" }}>
                  <CheckCircle2 className="w-3.5 h-3.5 inline mr-1 text-emerald-400" />
                  {item.bestForTh}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ALL 8 OPTION STRATEGIES ENCYCLOPEDIA CARDS */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold" style={{ color: "var(--bbg-accent)" }}>
          สารานุกรม 8 กลยุทธ์ Option ระดับกองทุน Hedge Fund
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {STRATEGY_IDS.map((id) => {
            const g = STRATEGY_GUIDELINES[id];
            return (
              <div
                key={id}
                className="rounded border p-3 text-xs space-y-1.5"
                style={{
                  backgroundColor: "var(--bbg-panel)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">{g.nameTh}</span>
                  <span
                    className="font-mono-num px-2 py-0.5 rounded text-[10px] font-bold"
                    style={{
                      backgroundColor: "var(--bbg-accent-soft)",
                      color: "var(--bbg-accent)",
                    }}
                  >
                    {g.code}
                  </span>
                </div>
                <p style={{ color: "var(--bbg-muted)" }}>{g.whenToUseTh}</p>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono-num text-[11px]">
                  <div>
                    <span style={{ color: "var(--bbg-up)" }}>Max Profit: </span>
                    {g.maxProfitTh}
                  </div>
                  <div>
                    <span style={{ color: "var(--bbg-down)" }}>Max Loss: </span>
                    {g.maxLossTh}
                  </div>
                </div>
                <div
                  className="rounded p-2 text-[11px]"
                  style={{ backgroundColor: "var(--bbg-panel-alt)" }}
                >
                  <strong>ตัวอย่าง GOLD $1,000:</strong> {g.gold1000ExampleTh}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
