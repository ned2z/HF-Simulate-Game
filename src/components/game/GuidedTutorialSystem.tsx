"use client";

import { HydratedSessionPayload } from "@/game-engine/session-service";
import {
  ActionCoachDebrief,
  buildTacticalCoachReport,
} from "@/game-engine/tutorial-coach";
import { ASSET_VISUAL_COLORS } from "@/trade-system/commodities";
import { CommodityCode, TradeOrderPayload } from "@/trade-system/types";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  Compass,
  FastForward,
  GraduationCap,
  Moon,
  Rocket,
  ShieldAlert,
  Sparkles,
  Sunrise,
  Target,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import React from "react";

/* ========================================================================== */
/* 1. STARTUP MODE SELECTION + SIMULATION DISCLAIMER MODAL                    */
/* ========================================================================== */

interface StartupModeModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  isLoggedIn?: boolean;
  usernameLabel?: string;
  onSelectMode: (guided: boolean) => Promise<void>;
  onOpenLoginSave?: () => void;
}

export function StartupModeModal({
  isOpen,
  isSubmitting,
  isLoggedIn = false,
  usernameLabel,
  onSelectMode,
  onOpenLoginSave,
}: StartupModeModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className="max-w-4xl w-full rounded-3xl border-2 overflow-hidden shadow-2xl animate-game-window max-h-[94vh] flex flex-col"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: "var(--bbg-accent)",
        }}
      >
        {/* Top Banner */}
        <div
          className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 font-mono-num text-sm font-extrabold"
          style={{
            backgroundColor: "var(--bbg-accent)",
            color: "#05080F",
          }}
        >
          <span>ALPHA-9 HEDGE FUND SIMULATOR • เลือกรูปแบบการเริ่มต้นภารกิจ 50 วัน</span>
          <span>INITIAL CAPITAL: $100,000 USD (SIMULATED)</span>
        </div>

        <div className="p-5 sm:p-7 space-y-5 overflow-y-auto">
          {/* SIMULATION DISCLAIMER WARNING BOX */}
          <div
            className="rounded-2xl border-2 p-4 flex items-start gap-3.5"
            style={{
              backgroundColor: "rgba(245, 158, 11, 0.12)",
              borderColor: "#F59E0B",
            }}
          >
            <AlertTriangle className="w-7 h-7 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm leading-relaxed">
              <div className="font-extrabold text-amber-300 text-base">
                ⚠️ คำเตือนสำคัญ: ทุกอย่างในเกมนี้เป็น &ldquo;สถานการณ์จำลองทั้งหมด (100% Simulated Market)&rdquo;
              </div>
              <p style={{ color: "var(--bbg-text)" }}>
                ข้อมูลราคาสินค้าโภคภัณฑ์ทั้ง 10 ชนิด สกุลเงิน USD จำลอง เหตุการณ์ข่าวสารกว่า 100 เหตุการณ์ รวมถึงผลกำไร-ขาดทุนทั้งหมด ถูกสร้างขึ้นเพื่อฝึกกลยุทธ์ Option และการบริหารพอร์ตกองทุนเท่านั้น{" "}
                <strong>ไม่ใช่ข้อมูลตลาดจริง และไม่ใช่คำแนะนำในการลงทุนจริง</strong>
              </p>
            </div>
          </div>

          {/* HOW IT WORKS GUIDE: SIMULATED TIME-SKIP & NEWS SETTLEMENT */}
          <div
            className="rounded-2xl border-2 p-4 space-y-3"
            style={{
              backgroundColor: "rgba(0, 212, 255, 0.07)",
              borderColor: "rgba(0, 212, 255, 0.45)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-cyan-300 font-extrabold text-sm sm:text-base">
                <Clock className="w-5 h-5 shrink-0" />
                <span>
                  📘 Guide วิธีเล่น: เกมนี้เป็นระบบ &ldquo;จำลองและกดข้ามเวลา&rdquo; เพื่อดูผลลัพธ์ตรงกับข่าว!
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-bold bg-cyan-500/20 text-cyan-200 flex items-center gap-1">
                <FastForward className="w-3.5 h-3.5" /> TURN-BASED 50 DAYS
              </span>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--bbg-text)" }}>
              ราคาบนแถบ Ticker ด้านบนจะขยับแบบจำลองบรรยากาศ แต่{" "}
              <strong className="text-amber-300">
                แท่งเทียนราคาจริงและกำไร-ขาดทุนตามข่าวจะถูกคำนวณเมื่อคุณกดปุ่ม &ldquo;ถัดไป (Next)&rdquo; ที่กะพริบอยู่มุมขวาบนเพื่อข้ามช่วงเวลา!
              </strong>{" "}
              คุณจึงมีเวลาคิด วิเคราะห์กราฟ และตั้งกลยุทธ์ Option ได้อย่างเต็มที่ไม่ต้องรีบ:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div
                className="rounded-xl border p-3 space-y-1"
                style={{
                  backgroundColor: "var(--bbg-panel-solid)",
                  borderColor: "rgba(255, 153, 0, 0.45)",
                }}
              >
                <div className="font-extrabold text-amber-400 flex items-center gap-1.5">
                  <Sunrise className="w-4 h-4" /> 1. ก่อนตลาดเปิด (PRE-OPEN)
                </div>
                <p style={{ color: "var(--bbg-muted)" }}>
                  อ่านข่าวเช้า &amp; คำใบ้พี่เลี้ยง วางแผน Buy / Sell หรือ Set Strategy เตรียมรับมือข่าวล่วงหน้า
                </p>
              </div>

              <div
                className="rounded-xl border p-3 space-y-1"
                style={{
                  backgroundColor: "var(--bbg-panel-solid)",
                  borderColor: "rgba(0, 230, 118, 0.45)",
                }}
              >
                <div className="font-extrabold text-emerald-400 flex items-center gap-1.5">
                  <BellRing className="w-4 h-4" /> 2. ตลาดเปิด (MARKET OPEN)
                </div>
                <p style={{ color: "var(--bbg-muted)" }}>
                  กดข้ามเวลามาช่วงตลาดเปิดเพื่อรับข่าวด่วนระหว่างวัน และปรับออเดอร์ครั้งสุดท้ายก่อนปิดตลาด
                </p>
              </div>

              <div
                className="rounded-xl border p-3 space-y-1"
                style={{
                  backgroundColor: "var(--bbg-panel-solid)",
                  borderColor: "rgba(0, 212, 255, 0.45)",
                }}
              >
                <div className="font-extrabold text-cyan-300 flex items-center gap-1.5">
                  <Moon className="w-4 h-4" /> 3. หลังตลาดปิด (POST-CLOSE)
                </div>
                <p style={{ color: "var(--bbg-muted)" }}>
                  <strong>ระบบเฉลยราคาตรงตามข่าว!</strong> สรุปกำไร/ขาดทุนประจำวัน แล้วกดข้ามไปวันถัดไปจนครบ 50 วัน
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold">
              คุณต้องการเริ่มต้นบริหารพอร์ตในโหมดใด?
            </h2>
            <p className="text-sm" style={{ color: "var(--bbg-muted)" }}>
              หากยังไม่คุ้นเคยว่าเมื่อเห็นข่าวแล้วควรซื้อ ขาย ตั้งกลยุทธ์ Option หรือล็อกกำไรอย่างไร แนะนำเลือก{" "}
              <strong style={{ color: "var(--bbg-accent)" }}>
                โหมดสอนเล่นแบบจริงจัง 5 วันแรก
              </strong>{" "}
              ได้เลย!
            </p>
          </div>

          {/* 2 BIG GAME MODE CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* CARD 1: 5-DAY GUIDED BOOTCAMP */}
            <div
              className="rounded-2xl border-2 p-5 flex flex-col justify-between gap-4 transition hover:brightness-105"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "#00E676",
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500 text-slate-950 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" /> แนะนำสำหรับผู้เริ่มต้น!
                  </span>
                  <span className="font-mono-num text-xs font-bold text-emerald-400">
                    5-DAY BOOTCAMP
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-emerald-300">
                  🎓 โหมดสอนเล่นจับมือทำ 5 วันแรก (Guided Tactical Coach)
                </h3>

                <ul className="space-y-2 text-sm leading-relaxed">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                    <span>
                      <strong>สำรวจราคา & ความน่าจะเป็นให้ทุกวัน:</strong> สแกนข่าวจริงของแต่ละวัน คำนวณโอกาสขึ้น/ลง และกรอบราคาที่คาดว่าจะวิ่ง
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                    <span>
                      <strong>ชี้เป้า Action ชัดเจนไม่หลงทาง:</strong> แนะนำครบทั้ง{" "}
                      <strong className="text-emerald-300">Buy</strong>,{" "}
                      <strong className="text-rose-300">Sell</strong>,{" "}
                      <strong className="text-cyan-300">Set Strategy</strong>,{" "}
                      <strong className="text-amber-300">Take Profit</strong> และ{" "}
                      <strong className="text-rose-400">Cut Loss</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                    <span>
                      <strong>Pop-up อธิบายทุก Action ที่คุณกด:</strong> เข้าใจทันทีว่าทำไมถึงได้กำไร/จำกัดขาดทุนอย่างไร
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onSelectMode(true)}
                className="w-full py-3.5 px-4 rounded-xl font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
                style={{ backgroundColor: "#00E676" }}
              >
                <GraduationCap className="w-5 h-5" />
                เริ่มด้วยโหมดสอนเล่น 5 วันแรก!
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            {/* CARD 2: FREE PLAY PRO MODE */}
            <div
              className="rounded-2xl border-2 p-5 flex flex-col justify-between gap-4 transition hover:brightness-105"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className="px-3 py-1 rounded-full text-xs font-extrabold border"
                    style={{
                      borderColor: "var(--bbg-accent)",
                      color: "var(--bbg-accent)",
                    }}
                  >
                    PRO FUND MANAGER
                  </span>
                  <span
                    className="font-mono-num text-xs font-bold"
                    style={{ color: "var(--bbg-muted)" }}
                  >
                    FREE PLAY 50 DAYS
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold">
                  🦅 โหมดเล่นเองอิสระ (Self-Directed Hedge Fund)
                </h3>

                <ul
                  className="space-y-2 text-sm leading-relaxed"
                  style={{ color: "var(--bbg-muted)" }}
                >
                  <li className="flex items-start gap-2">
                    <Rocket
                      className="w-4 h-4 shrink-0 mt-1"
                      style={{ color: "var(--bbg-accent)" }}
                    />
                    <span>
                      ตัดสินใจวิเคราะห์ข่าวเศรษฐกิจ กราฟแท่งเทียน และตาราง Black-Scholes Option Chain ด้วยตัวเองอย่างอิสระตั้งแต่วันแรก
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Rocket
                      className="w-4 h-4 shrink-0 mt-1"
                      style={{ color: "var(--bbg-accent)" }}
                    />
                    <span>
                      ไม่มีหน้าต่างโค้ชเด้งคั่นอัตโนมัติ แต่ยังสามารถกดปุ่ม{" "}
                      <strong>&ldquo;เปิดโค้ชวิเคราะห์&rdquo;</strong> จากบนหน้าจอได้ทุกเมื่อที่ต้องการคำปรึกษา!
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onSelectMode(false)}
                className="w-full py-3.5 px-4 rounded-xl border-2 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer transition hover:brightness-110 disabled:opacity-50"
                style={{
                  backgroundColor: "var(--bbg-panel-solid)",
                  borderColor: "var(--bbg-accent)",
                  color: "var(--bbg-accent)",
                }}
              >
                <Rocket className="w-5 h-5" />
                เริ่มเล่นเองอย่างอิสระ
              </button>
            </div>
          </div>

          {onOpenLoginSave && (
            <div
              className="rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-border)",
              }}
            >
              <span style={{ color: "var(--bbg-muted)" }}>
                {isLoggedIn && usernameLabel
                  ? `☁️ เข้าสู่ระบบแล้วในชื่อ @${usernameLabel} — ระบบ Auto-Save เปิดทำงานอยู่`
                  : "💾 เคยเล่นและ Save เกมไว้แล้ว หรืออยากสมัครบัญชี Username + Password เพื่อเล่นต่อเนื่องข้ามอุปกรณ์?"}
              </span>
              <button
                type="button"
                onClick={onOpenLoginSave}
                className="px-4 py-1.5 rounded-lg border font-bold cursor-pointer transition hover:brightness-125"
                style={{
                  borderColor: "var(--bbg-secondary)",
                  color: "var(--bbg-secondary)",
                  backgroundColor: "rgba(0, 212, 255, 0.1)",
                }}
              >
                {isLoggedIn
                  ? "จัดการ Cloud Save Slots →"
                  : "🔑 เข้าสู่ระบบ / โหลดเซฟต่อ →"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 2. 5-DAY GUIDED TACTICAL SCANNER & PROBABILITY COACH MODAL                 */
/* ========================================================================== */

interface GuidedTacticalBriefModalProps {
  isOpen: boolean;
  session: HydratedSessionPayload;
  canTrade: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onExecuteOrder: (order: TradeOrderPayload) => Promise<void>;
  onOpenAssetInLab: (asset: CommodityCode) => void;
  onToggleGuidedMode: (enabled: boolean) => Promise<void>;
}

export function GuidedTacticalBriefModal({
  isOpen,
  session,
  canTrade,
  isSubmitting,
  onClose,
  onExecuteOrder,
  onOpenAssetInLab,
  onToggleGuidedMode,
}: GuidedTacticalBriefModalProps) {
  if (!isOpen) return null;

  const report = buildTacticalCoachReport(session);
  const { curriculum, portfolioReviews, newsOpportunities } = report;
  const phaseKey =
    session.phase === "COMPLETED" ? "POST_CLOSE" : session.phase;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="max-w-5xl w-full max-h-[92vh] rounded-2xl border-2 shadow-2xl flex flex-col overflow-hidden animate-game-window"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: "#00E676",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: "rgba(0, 230, 118, 0.14)",
            borderColor: "rgba(0, 230, 118, 0.35)",
          }}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-mono-num text-xs font-extrabold flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              {session.currentDay <= 5
                ? `หลักสูตรสอนเล่นเข้มข้น DAY ${session.currentDay} / 5`
                : `ผู้ช่วยวิเคราะห์ราคา & กลยุทธ์ DAY ${session.currentDay}`}
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold">
              ⚠️ สถานการณ์และราคาจำลองเพื่อการศึกษา
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onToggleGuidedMode(!session.terminalConfig.guidedTutorialMode)
              }
              className="px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                borderColor: "var(--bbg-border)",
                color: session.terminalConfig.guidedTutorialMode
                  ? "#00E676"
                  : "var(--bbg-muted)",
              }}
            >
              โหมดสอนอัตโนมัติ:{" "}
              {session.terminalConfig.guidedTutorialMode ? "เปิดอยู่" : "ปิด"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border text-sm font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-500/20"
              style={{ borderColor: "var(--bbg-border)" }}
            >
              <X className="w-4 h-4" /> พับเก็บหน้าต่างโค้ช
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* 1. DAY 1-5 CURRICULUM MISSION BOX */}
          {curriculum && (
            <div
              className="rounded-2xl border p-4 space-y-2.5"
              style={{
                backgroundColor: "var(--bbg-panel-alt)",
                borderColor: "var(--bbg-accent)",
              }}
            >
              <div
                className="text-xs font-mono-num font-bold uppercase"
                style={{ color: "var(--bbg-accent)" }}
              >
                {curriculum.badgeTh}
              </div>
              <h3 className="text-lg font-extrabold">{curriculum.titleTh}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--bbg-muted)" }}>
                {curriculum.coreConceptTh}
              </p>
              <div
                className="rounded-xl p-3 text-sm font-semibold flex items-start gap-2.5"
                style={{
                  backgroundColor: "rgba(0, 212, 255, 0.1)",
                  color: "var(--bbg-secondary)",
                }}
              >
                <Target className="w-5 h-5 shrink-0 mt-0.5" />
                <span>
                  <strong>ภารกิจช่วงเวลานี้ ({phaseKey}):</strong>{" "}
                  {curriculum.phaseChecklist[phaseKey]}
                </span>
              </div>
            </div>
          )}

          {/* 2. EXISTING PORTFOLIO CHECK: TAKE PROFIT / CUT LOSS / HEDGE */}
          {portfolioReviews.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert
                  className="w-5 h-5"
                  style={{ color: "var(--bbg-accent)" }}
                />
                <h4 className="font-extrabold text-base">
                  ขั้นที่ 1: ตรวจออเดอร์ที่คุณถืออยู่ — ควร Take Profit, Cut Loss หรือ กางเกราะเพิ่ม?
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {portfolioReviews.map((rev) => {
                  const th = ASSET_VISUAL_COLORS[rev.asset];
                  return (
                    <div
                      key={rev.id}
                      className="rounded-xl border-2 p-4 space-y-2.5 flex flex-col justify-between"
                      style={{
                        backgroundColor: "var(--bbg-panel-alt)",
                        borderColor: rev.badgeColor,
                      }}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="px-2.5 py-0.5 rounded font-mono-num text-xs font-extrabold"
                            style={{
                              backgroundColor: th.bgSoft,
                              color: th.hex,
                            }}
                          >
                            {th.emoji} {rev.asset}
                          </span>
                          <span
                            className="px-2.5 py-0.5 rounded text-xs font-extrabold text-slate-950"
                            style={{ backgroundColor: rev.badgeColor }}
                          >
                            {rev.actionBadgeTh}
                          </span>
                        </div>

                        <div className="font-bold text-base">
                          {rev.positionTitleTh}
                        </div>
                        <div className="text-xs font-mono-num flex items-center justify-between">
                          <span style={{ color: "var(--bbg-muted)" }}>
                            {rev.entryPriceLabel} → {rev.currentPriceLabel}
                          </span>
                          <strong
                            style={{
                              color:
                                rev.unrealizedPnlUsd >= 0
                                  ? "var(--bbg-up)"
                                  : "var(--bbg-down)",
                            }}
                          >
                            P&L: {rev.unrealizedPnlUsd >= 0 ? "+" : ""}$
                            {rev.unrealizedPnlUsd.toFixed(2)} (
                            {rev.unrealizedPnlPct >= 0 ? "+" : ""}
                            {rev.unrealizedPnlPct.toFixed(1)}%)
                          </strong>
                        </div>
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: "var(--bbg-muted)" }}
                        >
                          {rev.explanationTh}
                        </p>
                      </div>

                      {rev.suggestedOrder && rev.suggestedButtonLabelTh && (
                        <button
                          type="button"
                          disabled={!canTrade || isSubmitting}
                          onClick={() => onExecuteOrder(rev.suggestedOrder!)}
                          className="w-full py-2.5 px-3 rounded-xl font-extrabold text-sm cursor-pointer disabled:opacity-45 text-slate-950 transition hover:brightness-110"
                          style={{ backgroundColor: rev.badgeColor }}
                        >
                          {rev.suggestedButtonLabelTh}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. TODAY'S NEWS PRICE & PROBABILITY SCANNER -> BUY / SELL / SET STRATEGY */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h4 className="font-extrabold text-base">
                {portfolioReviews.length > 0 ? "ขั้นที่ 2: " : ""}
                สำรวจราคา & ความน่าจะเป็นจากข่าววันนี้ — ควร Buy, Sell หรือ Set Strategy?
              </h4>
            </div>

            {newsOpportunities.length === 0 ? (
              <div
                className="rounded-xl border p-5 text-sm text-center"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                  color: "var(--bbg-muted)",
                }}
              >
                ขณะนี้อยู่ในช่วงหลังตลาดปิด ข่าวของวันนี้สะท้อนเข้าสู่ราคาปิดเรียบร้อยแล้ว กดปุ่มขวาบนเพื่อเข้าสู่วันทำการถัดไปได้เลย!
              </div>
            ) : (
              <div className="space-y-4">
                {newsOpportunities.map((op) => {
                  const th = ASSET_VISUAL_COLORS[op.asset];
                  return (
                    <div
                      key={op.eventId}
                      className="rounded-2xl border-2 p-4 sm:p-5 space-y-4"
                      style={{
                        backgroundColor: "var(--bbg-panel-alt)",
                        borderColor: th.hex,
                      }}
                    >
                      {/* Headline & Asset Price Survey */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="px-2.5 py-1 rounded-lg font-mono-num text-xs font-extrabold"
                              style={{
                                backgroundColor: th.hex,
                                color: "#05080F",
                              }}
                            >
                              {th.emoji} {op.asset} • Spot ${op.spotPrice.toFixed(2)}
                            </span>
                            <span className="px-2 py-0.5 rounded text-xs font-mono-num border" style={{ borderColor: "var(--bbg-border)" }}>
                              [{op.terminalCode}] ความรุนแรง: {op.severity}
                            </span>
                          </div>
                          <h5 className="text-base sm:text-lg font-extrabold pt-0.5">
                            📰 {op.headlineTh}
                          </h5>
                        </div>

                        <div
                          className="rounded-xl border px-3.5 py-2 font-mono-num text-xs text-right"
                          style={{
                            backgroundColor: "var(--bbg-panel-solid)",
                            borderColor: "var(--bbg-border)",
                          }}
                        >
                          <div style={{ color: "var(--bbg-muted)" }}>
                            กรอบแกว่งตัวที่เป็นไปได้ (5D Range • IV {op.impliedVolPct}%)
                          </div>
                          <div className="text-sm font-extrabold" style={{ color: "var(--bbg-secondary)" }}>
                            ${op.expectedRange5d[0].toFixed(1)} — $
                            {op.expectedRange5d[1].toFixed(1)} USD
                          </div>
                        </div>
                      </div>

                      {/* Probability Bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-mono-num font-bold">
                          <span style={{ color: "var(--bbg-up)" }}>
                            ▲ โอกาสราคาปรับขึ้น {op.bullishProbPct}%
                          </span>
                          <span style={{ color: "var(--bbg-muted)" }}>
                            ━ แกว่งตัวในกรอบ {op.neutralProbPct}%
                          </span>
                          <span style={{ color: "var(--bbg-down)" }}>
                            ▼ โอกาสราคาปรับลง {op.bearishProbPct}%
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-800">
                          <div
                            style={{
                              width: `${op.bullishProbPct}%`,
                              backgroundColor: "var(--bbg-up)",
                            }}
                          />
                          <div
                            style={{
                              width: `${op.neutralProbPct}%`,
                              backgroundColor: "#64748B",
                            }}
                          />
                          <div
                            style={{
                              width: `${op.bearishProbPct}%`,
                              backgroundColor: "var(--bbg-down)",
                            }}
                          />
                        </div>
                      </div>

                      {/* Coach Verdict Explanation */}
                      <div
                        className="rounded-xl p-3 text-sm leading-relaxed"
                        style={{ backgroundColor: "var(--bbg-panel-solid)" }}
                      >
                        <div
                          className="font-extrabold mb-1"
                          style={{ color: "var(--bbg-accent)" }}
                        >
                          🎯 สรุปแผนรับมือจากโค้ช: {op.verdictHeadlineTh}
                        </div>
                        <p style={{ color: "var(--bbg-muted)" }}>
                          {op.whyExplanationTh}
                        </p>
                      </div>

                      {/* 2 Side-by-Side Action Choices (SET STRATEGY vs DIRECT BUY/SELL) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Choice A: Set Option Strategy (Recommended!) */}
                        <div
                          className="rounded-xl border-2 p-3.5 flex flex-col justify-between gap-2.5"
                          style={{
                            backgroundColor: "rgba(0, 212, 255, 0.08)",
                            borderColor: "var(--bbg-secondary)",
                          }}
                        >
                          <div className="space-y-1">
                            <div className="text-xs font-extrabold text-cyan-300 flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" /> ทางเลือกแนะนำ #1: SET OPTION STRATEGY
                            </div>
                            <div className="font-bold text-sm">
                              [{op.strategyOption.code}] {op.strategyOption.nameTh}
                            </div>
                            <p className="text-xs" style={{ color: "var(--bbg-muted)" }}>
                              {op.strategyOption.reasonTh}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!canTrade || isSubmitting}
                              onClick={() =>
                                onExecuteOrder(op.strategyOption.order)
                              }
                              className="flex-1 py-2.5 px-3 rounded-lg font-extrabold text-xs sm:text-sm cursor-pointer disabled:opacity-45 text-slate-950 flex items-center justify-center gap-1.5"
                              style={{
                                backgroundColor: "var(--bbg-secondary)",
                              }}
                            >
                              <Zap className="w-4 h-4" />
                              กด Set Strategy [{op.strategyOption.code}] ทันที
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenAssetInLab(op.asset);
                              }}
                              className="px-2.5 py-2.5 rounded-lg border text-xs font-bold cursor-pointer"
                              style={{ borderColor: "var(--bbg-border)" }}
                            >
                              ดูกราฟ
                            </button>
                          </div>
                        </div>

                        {/* Choice B: Direct Buy / Sell */}
                        <div
                          className="rounded-xl border p-3.5 flex flex-col justify-between gap-2.5"
                          style={{
                            backgroundColor: "var(--bbg-panel-solid)",
                            borderColor: "var(--bbg-border)",
                          }}
                        >
                          <div className="space-y-1">
                            <div
                              className="text-xs font-extrabold"
                              style={{
                                color:
                                  op.directOption.actionKind === "BUY"
                                    ? "var(--bbg-up)"
                                    : "var(--bbg-down)",
                              }}
                            >
                              ทางเลือกที่ #2:{" "}
                              {op.directOption.actionKind === "BUY"
                                ? "DIRECT BUY (ซื้อตรง)"
                                : "DIRECT SELL / SHORT (ขายตรง)"}
                            </div>
                            <div className="font-bold text-sm">
                              {op.directOption.labelTh}
                            </div>
                            <p className="text-xs" style={{ color: "var(--bbg-muted)" }}>
                              {op.directOption.reasonTh}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={!canTrade || isSubmitting}
                            onClick={() => onExecuteOrder(op.directOption.order)}
                            className="w-full py-2.5 px-3 rounded-lg font-extrabold text-xs sm:text-sm cursor-pointer disabled:opacity-45 text-slate-950"
                            style={{
                              backgroundColor:
                                op.directOption.actionKind === "BUY"
                                  ? "var(--bbg-up)"
                                  : "var(--bbg-down)",
                            }}
                          >
                            กด {op.directOption.labelTh.split(" ")[1]} บน{" "}
                            {op.asset} ทันที
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. INSTANT ACTION DEBRIEF POP-UP FOR EVERY PLAYER TRADE ACTION             */
/* ========================================================================== */

interface ActionCoachDebriefModalProps {
  debrief: ActionCoachDebrief | null;
  onClose: () => void;
  onOpenOrderBook: () => void;
}

export function ActionCoachDebriefModal({
  debrief,
  onClose,
  onOpenOrderBook,
}: ActionCoachDebriefModalProps) {
  if (!debrief) return null;
  const th = ASSET_VISUAL_COLORS[debrief.asset];

  return (
    <div
      className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="max-w-xl w-full rounded-2xl border-2 overflow-hidden shadow-2xl animate-game-window"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: debrief.badgeColor,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-3 flex items-center justify-between text-xs sm:text-sm font-mono-num font-extrabold text-slate-950"
          style={{ backgroundColor: debrief.badgeColor }}
        >
          <span>🎓 โค้ชอธิบาย Action ของคุณ • {debrief.badgeTh}</span>
          <span>
            {th.emoji} {debrief.asset}
          </span>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <div className="font-extrabold text-base sm:text-lg leading-snug">
            {debrief.titleTh}
          </div>

          <div
            className="rounded-xl border p-3.5 space-y-1.5 leading-relaxed"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div className="font-bold" style={{ color: debrief.badgeColor }}>
              📊 วิเคราะห์การตัดสินใจของคุณกับสถานการณ์ตลาด:
            </div>
            <p>{debrief.alignmentVerdictTh}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div
              className="rounded-xl border p-3 space-y-1"
              style={{
                backgroundColor: "rgba(0, 230, 118, 0.08)",
                borderColor: "rgba(0, 230, 118, 0.35)",
              }}
            >
              <div className="font-extrabold text-emerald-400">
                💰 แผนจังหวะทำกำไร (Take Profit):
              </div>
              <p>{debrief.takeProfitPlanTh}</p>
            </div>

            <div
              className="rounded-xl border p-3 space-y-1"
              style={{
                backgroundColor: "rgba(255, 71, 102, 0.08)",
                borderColor: "rgba(255, 71, 102, 0.35)",
              }}
            >
              <div className="font-extrabold text-rose-400">
                ✂️ แผนจำกัดความเสี่ยง (Cut Loss):
              </div>
              <p>{debrief.cutLossPlanTh}</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed" style={{ color: "var(--bbg-muted)" }}>
            💡 {debrief.whatHappensNextTh}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOrderBook();
              }}
              className="px-4 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
              style={{
                borderColor: "var(--bbg-secondary)",
                color: "var(--bbg-secondary)",
              }}
            >
              <Compass className="w-4 h-4" />
              เปิดสมุดคำสั่ง & จำลองทิศทางกราฟ (Order Info)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer text-slate-950"
              style={{ backgroundColor: debrief.badgeColor }}
            >
              เข้าใจแล้ว ลุยต่อเลย!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
