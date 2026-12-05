"use client";

import { HydratedSessionPayload } from "@/game-engine/session-service";
import { MENTOR_PROFILES } from "@/game-engine/story-system";
import { COMMODITIES } from "@/trade-system/commodities";
import { ArrowRight, Award, RefreshCw, TrendingUp } from "lucide-react";
import React from "react";
import { EquityDrawdownChart } from "./EquityDrawdownChart";

interface PostCloseModalProps {
  session: HydratedSessionPayload;
  isOpen: boolean;
  onDismiss: () => void;
  onStartNextDay: () => Promise<void>;
  isSubmitting: boolean;
}

export function PostCloseSettlementModal({
  session,
  isOpen,
  onDismiss,
  onStartNextDay,
  isSubmitting,
}: PostCloseModalProps) {
  const summary = session.market.lastSettlementSummary;
  if (!isOpen || !summary || session.phase !== "POST_CLOSE") return null;

  const isPositive = summary.dailyPnlUsd >= 0;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className="max-w-4xl w-full rounded-2xl border-2 overflow-hidden shadow-2xl max-h-[90vh] flex flex-col animate-game-window"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: "var(--bbg-accent)",
        }}
      >
        <div
          className="px-5 py-3 flex items-center justify-between text-sm font-mono-num font-extrabold"
          style={{
            backgroundColor: "var(--bbg-accent)",
            color: "#07090D",
          }}
        >
          <span>
            🌙 EOD SETTLEMENT REPORT • สรุปผลหลังตลาดปิด DAY {summary.day} / 50
          </span>
          <button
            type="button"
            onClick={onDismiss}
            className="px-3 py-1 rounded-lg bg-black/20 hover:bg-black/30 cursor-pointer"
          >
            กลับดูฟลอร์ 3D
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Headline P&L Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
            <div
              className="rounded border p-3"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="text-[11px]" style={{ color: "var(--bbg-muted)" }}>
                มูลค่าพอร์ตสุทธิ (NAV)
              </div>
              <div className="text-lg font-bold">
                ${summary.navAfter.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div
              className="rounded border p-3"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="text-[11px]" style={{ color: "var(--bbg-muted)" }}>
                กำไร/ขาดทุนวันนี้ (Daily P&L)
              </div>
              <div
                className="text-lg font-bold"
                style={{
                  color: isPositive ? "var(--bbg-up)" : "var(--bbg-down)",
                }}
              >
                {isPositive ? "+" : ""}${summary.dailyPnlUsd.toFixed(2)} (
                {isPositive ? "+" : ""}
                {summary.dailyPnlPct.toFixed(2)}%)
              </div>
            </div>
            <div
              className="rounded border p-3"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="text-[11px]" style={{ color: "var(--bbg-muted)" }}>
                Max Drawdown สะสม
              </div>
              <div className="text-lg font-bold" style={{ color: "var(--bbg-down)" }}>
                -{session.metrics.maxDrawdownPct.toFixed(2)}%
              </div>
            </div>
            <div
              className="rounded border p-3"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="text-[11px]" style={{ color: "var(--bbg-muted)" }}>
                Sharpe Ratio ปัจจุบัน
              </div>
              <div
                className="text-lg font-bold"
                style={{ color: "var(--bbg-secondary)" }}
              >
                {session.metrics.sharpeRatio.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Strategy Attribution Breakdown */}
          <div
            className="rounded border p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div>
              <span style={{ color: "var(--bbg-muted)" }}>Spot P&L: </span>
              <strong
                style={{
                  color:
                    summary.spotPnlChange >= 0
                      ? "var(--bbg-up)"
                      : "var(--bbg-down)",
                }}
              >
                {summary.spotPnlChange >= 0 ? "+" : ""}$
                {summary.spotPnlChange.toFixed(2)}
              </strong>
            </div>
            <div>
              <span style={{ color: "var(--bbg-muted)" }}>Perp P&L: </span>
              <strong
                style={{
                  color:
                    summary.perpPnlChange >= 0
                      ? "var(--bbg-up)"
                      : "var(--bbg-down)",
                }}
              >
                {summary.perpPnlChange >= 0 ? "+" : ""}$
                {summary.perpPnlChange.toFixed(2)}
              </strong>
            </div>
            <div>
              <span style={{ color: "var(--bbg-muted)" }}>Option P&L: </span>
              <strong
                style={{
                  color:
                    summary.optionPnlChange >= 0
                      ? "var(--bbg-up)"
                      : "var(--bbg-down)",
                }}
              >
                {summary.optionPnlChange >= 0 ? "+" : ""}$
                {summary.optionPnlChange.toFixed(2)}
              </strong>
            </div>
            <div>
              <span style={{ color: "var(--bbg-muted)" }}>Perp Funding: </span>
              <strong
                style={{
                  color:
                    summary.fundingNetUsd >= 0
                      ? "var(--bbg-up)"
                      : "var(--bbg-down)",
                }}
              >
                {summary.fundingNetUsd >= 0 ? "+" : ""}$
                {summary.fundingNetUsd.toFixed(2)}
              </strong>
            </div>
          </div>

          {/* Educational Takeaway */}
          <div
            className="rounded border p-3 text-xs leading-relaxed"
            style={{
              borderColor: "var(--bbg-secondary)",
              backgroundColor: "rgba(0, 212, 255, 0.06)",
            }}
          >
            <strong style={{ color: "var(--bbg-secondary)" }}>
              บทวิเคราะห์ประจำวัน:{" "}
            </strong>
            {summary.keyTakeawayTh}
          </div>

          {/* 10 Commodities Settlement Moves */}
          <div>
            <div
              className="text-xs font-bold mb-1.5"
              style={{ color: "var(--bbg-muted)" }}
            >
              การเปลี่ยนแปลงราคาปิดสินค้าโภคภัณฑ์ทั้ง 10 ชนิด (ผลกระทบจากข่าววันนี้):
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono-num">
              {summary.assetMoves.map((mv) => (
                <div
                  key={mv.asset}
                  className="rounded border p-2"
                  style={{
                    backgroundColor: "var(--bbg-panel-alt)",
                    borderColor: "var(--bbg-border)",
                  }}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>{mv.asset}</span>
                    <span
                      style={{
                        color:
                          mv.changePct >= 0
                            ? "var(--bbg-up)"
                            : "var(--bbg-down)",
                      }}
                    >
                      {mv.changePct >= 0 ? "+" : ""}
                      {mv.changePct.toFixed(2)}%
                    </span>
                  </div>
                  <div
                    className="text-[11px] mt-0.5"
                    style={{ color: "var(--bbg-muted)" }}
                  >
                    ${mv.prevPrice.toFixed(1)} → ${mv.newPrice.toFixed(1)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Action */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onDismiss}
              className="px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer"
              style={{
                borderColor: "var(--bbg-border)",
                color: "var(--bbg-muted)",
              }}
            >
              สำรวจฟลอร์ 3D / พอร์ตก่อน
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onStartNextDay}
              className="animate-next-pulse px-6 py-3 rounded-xl text-base font-extrabold flex items-center gap-2.5 cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "var(--bbg-accent)",
                color: "#07090D",
              }}
            >
              เริ่มวันทำการใหม่ DAY {session.currentDay + 1}/50 (รับข่าวเช้า & คำใบ้)
              <ArrowRight className="w-5 h-5 stroke-[2.8]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CampaignFinaleProps {
  session: HydratedSessionPayload;
  leaderboard: Array<{
    id: number;
    playerName: string;
    fundName: string;
    finalNavUsd: number;
    totalReturnPct: number;
    maxDrawdownPct: number;
    sharpeRatio: number;
    endingRank: string;
  }>;
  onStartNewCampaign: (starterPreset?: "CLEAN_100K" | "GOLD_1000_DEMO") => Promise<void>;
  isSubmitting: boolean;
}

export function CampaignFinaleReport({
  session,
  leaderboard,
  onStartNewCampaign,
  isSubmitting,
}: CampaignFinaleProps) {
  if (session.phase !== "COMPLETED" || !session.endingEvaluation) return null;

  const evalEnd = session.endingEvaluation;
  const m = session.metrics;
  const p = session.portfolio;
  const mentor = MENTOR_PROFILES[evalEnd.topMentor];

  return (
    <div className="space-y-5">
      <div
        className="rounded-lg border-2 p-5 space-y-5"
        style={{
          backgroundColor: "var(--bbg-panel)",
          borderColor: evalEnd.badgeColor,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4" style={{ borderColor: "var(--bbg-border)" }}>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Award
                className="w-6 h-6"
                style={{ color: evalEnd.badgeColor }}
              />
              <span
                className="px-2.5 py-0.5 rounded font-mono-num text-xs font-bold"
                style={{
                  backgroundColor: evalEnd.badgeColor,
                  color: "#07090D",
                }}
              >
                50-DAY HEDGE FUND FINAL AUDIT • RANK {evalEnd.rank}
              </span>
            </div>
            <h2 className="text-xl font-bold">{evalEnd.titleTh}</h2>
            <p className="text-xs" style={{ color: "var(--bbg-muted)" }}>
              กองทุน: <strong>{session.fundName}</strong> | ผู้จัดการพอร์ต:{" "}
              <strong>{session.playerName}</strong> — {evalEnd.institutionalFeedbackTh}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onStartNewCampaign("CLEAN_100K")}
              className="px-4 py-2.5 rounded font-bold text-xs flex items-center gap-2 cursor-pointer"
              style={{
                backgroundColor: "var(--bbg-accent)",
                color: "#07090D",
              }}
            >
              <RefreshCw className="w-4 h-4" />
              เริ่มแคมเปญ 50 วันรอบใหม่ ($100,000)
            </button>
          </div>
        </div>

        {/* Institutional Hedge Fund KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 font-mono-num text-xs">
          {[
            {
              label: "Final NAV",
              val: `$${m.navUsd.toLocaleString("en-US", {
                maximumFractionDigits: 0,
              })}`,
              color: "var(--bbg-text)",
            },
            {
              label: "Net P&L ($)",
              val: `${m.totalReturnUsd >= 0 ? "+" : ""}$${m.totalReturnUsd.toFixed(
                0
              )}`,
              color: m.totalReturnUsd >= 0 ? "var(--bbg-up)" : "var(--bbg-down)",
            },
            {
              label: "Return (%)",
              val: `${m.totalReturnPct >= 0 ? "+" : ""}${m.totalReturnPct.toFixed(
                2
              )}%`,
              color: m.totalReturnPct >= 0 ? "var(--bbg-up)" : "var(--bbg-down)",
            },
            {
              label: "Max Drawdown",
              val: `-${m.maxDrawdownPct.toFixed(2)}%`,
              color: "var(--bbg-down)",
            },
            {
              label: "Sharpe Ratio",
              val: m.sharpeRatio.toFixed(2),
              color: "var(--bbg-secondary)",
            },
            {
              label: "Sortino Ratio",
              val: m.sortinoRatio.toFixed(2),
              color: "var(--bbg-secondary)",
            },
            {
              label: "Calmar Ratio",
              val: m.calmarRatio.toFixed(2),
              color: "var(--bbg-accent)",
            },
            {
              label: "Win Rate",
              val: `${m.winRatePct.toFixed(1)}%`,
              color: "var(--bbg-up)",
            },
          ].map((k, idx) => (
            <div
              key={idx}
              className="rounded border p-2.5"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="text-[10px]" style={{ color: "var(--bbg-muted)" }}>
                {k.label}
              </div>
              <div className="text-base font-bold mt-0.5" style={{ color: k.color }}>
                {k.val}
              </div>
            </div>
          ))}
        </div>

        {/* Strategy Attribution + Mentor Epilogue */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7">
            <EquityDrawdownChart
              history={p.navHistory}
              initialCapital={session.initialCapital}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            <div
              className="rounded border p-3.5 flex items-start gap-3"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: mentor.accentColor,
              }}
            >
              <img
                src={mentor.avatarPath}
                alt={mentor.nameTh}
                className="w-20 h-20 rounded-lg object-cover border-2 shrink-0"
                style={{ borderColor: mentor.accentColor }}
              />
              <div className="text-xs space-y-1">
                <div
                  className="font-bold font-mono-num"
                  style={{ color: mentor.accentColor }}
                >
                  บทสรุปจากพี่เลี้ยงคนสนิท — {mentor.nameTh}
                </div>
                <p className="leading-relaxed">{evalEnd.mentorMessageTh}</p>
              </div>
            </div>

            <div
              className="rounded border p-3.5 text-xs font-mono-num space-y-1.5"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="font-bold flex items-center gap-1.5" style={{ color: "var(--bbg-accent)" }}>
                <TrendingUp className="w-4 h-4" />
                โครงสร้างที่มาของกำไร/ขาดทุนตลอด 50 วัน (P&L Attribution)
              </div>
              <div className="flex justify-between">
                <span>Realized + Unrealized Spot P&L:</span>
                <strong>
                  {(p.realizedSpotPnl + m.unrealizedSpotPnl).toFixed(2)} USD
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Realized + Unrealized Perp P&L:</span>
                <strong>
                  {(p.realizedPerpPnl + m.unrealizedPerpPnl).toFixed(2)} USD
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Realized + Unrealized Option P&L:</span>
                <strong>
                  {(p.realizedOptionPnl + m.unrealizedOptionPnl).toFixed(2)} USD
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Perp Funding Net / Execution Fees:</span>
                <span>
                  {p.cumulativeFundingUsd.toFixed(2)} / -
                  {p.cumulativeFeesUsd.toFixed(2)} USD
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Institutional Fund Leaderboard */}
        {leaderboard.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-bold font-mono-num" style={{ color: "var(--bbg-accent)" }}>
              HALL OF FAME • ทำเนียบผู้จัดการกองทุน Hedge Fund 50 วัน
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono-num border-collapse">
                <thead>
                  <tr
                    className="border-b"
                    style={{
                      backgroundColor: "var(--bbg-panel-alt)",
                      borderColor: "var(--bbg-border)",
                      color: "var(--bbg-muted)",
                    }}
                  >
                    <th className="p-2 text-left">#</th>
                    <th className="p-2 text-left">กองทุน / ผู้เล่น</th>
                    <th className="p-2 text-center">Rank</th>
                    <th className="p-2 text-right">Final NAV</th>
                    <th className="p-2 text-right">Return</th>
                    <th className="p-2 text-right">Max DD</th>
                    <th className="p-2 text-right">Sharpe</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.slice(0, 8).map((entry, idx) => (
                    <tr
                      key={entry.id}
                      className="border-b"
                      style={{ borderColor: "var(--bbg-border)" }}
                    >
                      <td className="p-2">{idx + 1}</td>
                      <td className="p-2 font-sans font-semibold">
                        {entry.fundName} ({entry.playerName})
                      </td>
                      <td
                        className="p-2 text-center font-bold"
                        style={{ color: "var(--bbg-accent)" }}
                      >
                        {entry.endingRank}
                      </td>
                      <td className="p-2 text-right font-bold">
                        ${entry.finalNavUsd.toLocaleString("en-US", {
                          maximumFractionDigits: 0,
                        })}
                      </td>
                      <td
                        className="p-2 text-right"
                        style={{
                          color:
                            entry.totalReturnPct >= 0
                              ? "var(--bbg-up)"
                              : "var(--bbg-down)",
                        }}
                      >
                        {entry.totalReturnPct >= 0 ? "+" : ""}
                        {entry.totalReturnPct.toFixed(2)}%
                      </td>
                      <td className="p-2 text-right" style={{ color: "var(--bbg-down)" }}>
                        -{entry.maxDrawdownPct.toFixed(2)}%
                      </td>
                      <td className="p-2 text-right" style={{ color: "var(--bbg-secondary)" }}>
                        {entry.sharpeRatio.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
