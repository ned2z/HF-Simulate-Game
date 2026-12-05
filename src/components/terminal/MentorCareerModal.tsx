"use client";

import {
  DAILY_ACTIONS,
  DailyActionId,
  getAffinityTierInfo,
  MENTOR_PROFILES,
  MentorId,
  MentorWhisper,
  STORY_SCENES,
  StoryState,
} from "@/game-engine/story-system";
import { CommodityCode, StrategyTemplateId } from "@/trade-system/types";
import {
  BatteryCharging,
  Heart,
  MessageSquareHeart,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  Zap,
} from "lucide-react";
import React from "react";

interface MentorCareerPanelProps {
  story: StoryState;
  currentDay: number;
  isSubmitting: boolean;
  focusedMentor?: MentorId | null;
  onTakeDailyAction: (actionId: DailyActionId) => Promise<void>;
  onDismissWhisper?: (whisperId: string) => Promise<void>;
  onApplyWhisperStrategy?: (
    asset: CommodityCode,
    strategy: StrategyTemplateId
  ) => void;
}

export function MentorCareerPanel({
  story,
  currentDay,
  isSubmitting,
  focusedMentor,
  onTakeDailyAction,
  onDismissWhisper,
  onApplyWhisperStrategy,
}: MentorCareerPanelProps) {
  const alreadyActedToday = story.dailyActionTakenDay === currentDay;
  const mentorOrder: MentorId[] = ["RINRADA", "MARCUS", "SORA"];

  // Merge activeWhispers + whisperArchive without duplicates, newest first!
  const seenIds = new Set<string>();
  const allWhispers: MentorWhisper[] = [];
  for (const w of [
    ...(story.activeWhispers ?? []),
    ...(story.whisperArchive ?? []),
  ]) {
    if (!seenIds.has(w.id)) {
      seenIds.add(w.id);
      allWhispers.push(w);
    }
  }
  allWhispers.sort((a, b) => b.day - a.day);

  return (
    <div className="space-y-5">
      {/* 1. TRADER RPG STATS STRIP */}
      <div
        className="rounded-xl border p-4 grid grid-cols-2 md:grid-cols-5 gap-3.5"
        style={{
          backgroundColor: "var(--bbg-panel)",
          borderColor: "var(--bbg-border)",
        }}
      >
        {[
          {
            label: "Quant Skill (คำนวณออปชัน)",
            val: story.quantSkill,
            color: "#00D4FF",
            unlock:
              story.quantSkill >= 22
                ? "ปลดล็อกสัญญาณ IV แล้ว!"
                : "ครบ 22 ปลดล็อก IV Hint",
          },
          {
            label: "Macro Insight (อ่านข่าวโลก)",
            val: story.macroInsight,
            color: "#00E676",
            unlock:
              story.macroInsight >= 22
                ? "ปลดล็อกตัวเลขแรงข่าวแล้ว!"
                : "ครบ 22 ปลดล็อกแรงข่าว",
          },
          {
            label: "Risk Discipline (วินัยคุมพอร์ต)",
            val: story.riskDiscipline,
            color: "#FF9900",
            unlock: `ลดค่าธรรมเนียม -${Math.min(
              40,
              Math.round((story.riskDiscipline / 100) * 40)
            )}%`,
          },
          {
            label: "Stamina (พลังสมองวันนี้)",
            val: story.stamina,
            color: story.stamina >= 40 ? "#10B981" : "#FF4766",
            unlock: "ใช้ทำกิจกรรมพัฒนาตนเอง",
          },
          {
            label: "Reputation (ชื่อเสียงกองทุน)",
            val: story.reputation,
            color: "#A78BFA",
            unlock: "ปลดล็อกฉากจบระดับสูง",
          },
        ].map((st, idx) => (
          <div
            key={idx}
            className="rounded-lg border p-3 space-y-1.5"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div
              className="text-xs font-semibold"
              style={{ color: "var(--bbg-muted)" }}
            >
              {st.label}
            </div>
            <div
              className="text-2xl font-bold font-mono-num"
              style={{ color: st.color }}
            >
              {st.val}
            </div>
            <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, st.val)}%`,
                  backgroundColor: st.color,
                }}
              />
            </div>
            <div className="text-xs" style={{ color: "var(--bbg-muted)" }}>
              {st.unlock}
            </div>
          </div>
        ))}
      </div>

      {/* 2. EXCLUSIVE AFFINITY FORESIGHT WHISPERS BOX */}
      <div
        className="rounded-xl border-2 p-4 space-y-3"
        style={{
          backgroundColor: "var(--bbg-panel)",
          borderColor: "var(--bbg-accent)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareHeart
              className="w-5 h-5"
              style={{ color: "var(--bbg-accent)" }}
            />
            <h3 className="font-bold text-base">
              กระดานข่าวกระซิบ & คำใบ้เหตุการณ์ล่วงหน้าจากความสนิท (Affinity Insider Whispers)
            </h3>
          </div>
          <span
            className="text-xs font-medium"
            style={{ color: "var(--bbg-muted)" }}
          >
            กดปุ่มลบเล็กๆ มุมขวาการ์ดได้หากเปิดออเดอร์ตามไปแล้ว • ({allWhispers.length} ข้อความ)
          </span>
        </div>

        {allWhispers.length === 0 ? (
          <div
            className="rounded-lg p-4 text-sm text-center"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              color: "var(--bbg-muted)",
            }}
          >
            ยังไม่มีคำใบ้ลับค้างอยู่ — ลองเลือกทำกิจกรรมพูดคุยกับพี่เลี้ยงด้านล่างเพื่อเพิ่มค่า Affinity และลุ้นรับข่าววงในล่วงหน้า!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allWhispers.slice(0, 6).map((w: MentorWhisper, idx: number) => {
              const m = MENTOR_PROFILES[w.mentor];
              const isLatest = idx === 0;
              const isToday = w.day === currentDay;
              const showNewBlink = isLatest || isToday;
              const isOlderDay = w.day < currentDay;

              return (
                <div
                  key={w.id}
                  className="relative rounded-xl border-2 p-3.5 space-y-2.5 flex flex-col justify-between transition"
                  style={{
                    backgroundColor: "var(--bbg-panel-alt)",
                    borderColor: showNewBlink ? m.accentColor : "var(--bbg-border)",
                    opacity: isOlderDay && !isLatest ? 0.8 : 1,
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={m.avatarPath}
                          alt={m.nameTh}
                          className="w-10 h-10 rounded-full object-cover border-2 shrink-0"
                          style={{ borderColor: m.accentColor }}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            {showNewBlink ? (
                              <span className="animate-new-blink px-2 py-0.2 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-wider bg-rose-500 text-white">
                                NEW{isLatest ? " • ล่าสุด" : ""}
                              </span>
                            ) : (
                              <span
                                className="px-1.5 py-0.2 rounded text-[10px] font-mono-num font-bold border"
                                style={{
                                  borderColor: "var(--bbg-border)",
                                  color: "var(--bbg-muted)",
                                }}
                              >
                                ข้อความเก่า
                              </span>
                            )}
                            <span
                              className="text-xs font-mono-num"
                              style={{ color: "var(--bbg-muted)" }}
                            >
                              Day {w.day} • มั่นใจ {w.confidencePct}%
                              {w.expectedTriggerDay
                                ? ` • คาดเกิด Day ${w.expectedTriggerDay}!`
                                : ""}
                            </span>
                          </div>
                          <div
                            className="text-xs sm:text-sm font-bold leading-snug"
                            style={{ color: m.accentColor }}
                          >
                            {w.titleTh}
                          </div>
                        </div>
                      </div>

                      {onDismissWhisper && (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => onDismissWhisper(w.id)}
                          title="ลบข้อความนี้ (กรณีทำออเดอร์แล้ว)"
                          className="px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-400 disabled:opacity-40"
                          style={{
                            borderColor: "var(--bbg-border)",
                            color: "var(--bbg-muted)",
                            backgroundColor: "var(--bbg-panel-solid)",
                          }}
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>ลบ</span>
                        </button>
                      )}
                    </div>

                    <p className="text-sm leading-relaxed">{w.messageTh}</p>
                  </div>

                  {onApplyWhisperStrategy && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyWhisperStrategy(
                          w.targetAsset,
                          w.recommendedStrategy
                        )
                      }
                      className="w-full py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition hover:brightness-110"
                      style={{
                        backgroundColor: m.accentColor,
                        color: "#07090D",
                      }}
                    >
                      <Zap className="w-4 h-4" />
                      ไปตั้งค่ากลยุทธ์ {w.recommendedStrategy} ดัก {w.targetAsset} ทันที →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. THREE MENTOR AFFINITY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {mentorOrder.map((mId) => {
          const m = MENTOR_PROFILES[mId];
          const aff = story.affinities[mId] ?? 18;
          const tier = getAffinityTierInfo(aff);
          const isHighlighted = focusedMentor === mId;

          return (
            <div
              key={mId}
              className="rounded-xl border-2 overflow-hidden flex flex-col transition"
              style={{
                backgroundColor: "var(--bbg-panel)",
                borderColor: isHighlighted ? m.accentColor : "var(--bbg-border)",
              }}
            >
              <div
                className="flex items-center gap-3.5 p-4 border-b"
                style={{ borderColor: "var(--bbg-border)" }}
              >
                <img
                  src={m.avatarPath}
                  alt={m.nameTh}
                  className="w-20 h-20 rounded-xl object-cover border-2 shrink-0"
                  style={{ borderColor: m.accentColor }}
                />
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-base truncate">{m.nameTh}</div>
                  <div
                    className="text-xs font-mono-num font-bold"
                    style={{ color: m.accentColor }}
                  >
                    {m.roleTh}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-mono-num font-bold">
                    <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
                    <span>Affinity: {aff} / 100</span>
                  </div>
                  <div
                    className="inline-block px-2 py-0.5 rounded text-xs font-bold"
                    style={{
                      backgroundColor: "rgba(255,255,255,0.07)",
                      color: tier.color,
                    }}
                  >
                    {tier.titleTh} (โอกาสใบ้ข่าว {tier.whisperChancePct}%)
                  </div>
                </div>
              </div>

              <div className="p-4 text-sm space-y-2.5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="font-semibold mb-0.5">ความเชี่ยวชาญหลัก:</div>
                  <p style={{ color: "var(--bbg-muted)" }}>{m.specialtyTh}</p>
                </div>
                <div
                  className="rounded-lg p-2.5 text-xs leading-relaxed"
                  style={{
                    backgroundColor: "var(--bbg-panel-alt)",
                    color: "var(--bbg-secondary)",
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                  {m.affinityUnlockTh}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. DAILY SCHEDULE DECISION GRID + JOURNAL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-7 rounded-xl border p-4 space-y-3.5"
          style={{
            backgroundColor: "var(--bbg-panel)",
            borderColor: "var(--bbg-border)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3
                className="font-bold text-base"
                style={{ color: "var(--bbg-accent)" }}
              >
                เลือกกิจกรรมพัฒนาทักษะประจำวัน (Day {currentDay}/50 Schedule)
              </h3>
              <p className="text-sm" style={{ color: "var(--bbg-muted)" }}>
                เลือกได้วันละ 1 กิจกรรม — การใช้เวลากับพี่เลี้ยงมีโอกาสสูงที่จะได้รับคำใบ้ลับทันที!
              </p>
            </div>
            {alreadyActedToday && (
              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" /> ทำกิจกรรมของวันนี้แล้ว
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DAILY_ACTIONS.map((act) => {
              const notEnoughStamina =
                act.staminaDelta < 0 &&
                story.stamina < Math.abs(act.staminaDelta);
              const disabled =
                alreadyActedToday || isSubmitting || notEnoughStamina;
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onTakeDailyAction(act.id)}
                  className="text-left p-3.5 rounded-xl border transition cursor-pointer hover:brightness-110 disabled:opacity-45 space-y-1.5"
                  style={{
                    backgroundColor: "var(--bbg-panel-alt)",
                    borderColor:
                      act.mentor && act.mentor === focusedMentor
                        ? MENTOR_PROFILES[act.mentor].accentColor
                        : "var(--bbg-border)",
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-sm">{act.titleTh}</span>
                    {act.staminaDelta > 0 ? (
                      <span className="text-xs font-mono-num font-bold text-emerald-400 flex items-center gap-0.5 shrink-0">
                        <BatteryCharging className="w-4 h-4" />+
                        {act.staminaDelta}
                      </span>
                    ) : (
                      <span className="text-xs font-mono-num font-bold text-amber-400 shrink-0">
                        {act.staminaDelta} STM
                      </span>
                    )}
                  </div>
                  <div
                    className="text-xs leading-relaxed"
                    style={{ color: "var(--bbg-secondary)" }}
                  >
                    {act.effectSummaryTh}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="lg:col-span-5 rounded-xl border p-4 space-y-3"
          style={{
            backgroundColor: "var(--bbg-panel)",
            borderColor: "var(--bbg-border)",
          }}
        >
          <div className="flex items-center gap-2">
            <Trophy
              className="w-5 h-5"
              style={{ color: "var(--bbg-accent)" }}
            />
            <h3 className="font-bold text-base">บันทึกเส้นทางอาชีพในกองทุน</h3>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 text-sm">
            {story.journalLogs.map((j, idx) => (
              <div
                key={idx}
                className="rounded-lg border p-3 space-y-1"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{j.titleTh}</span>
                  <span
                    className="font-mono-num text-xs font-bold"
                    style={{ color: "var(--bbg-accent)" }}
                  >
                    DAY {j.day}
                  </span>
                </div>
                <p className="text-xs" style={{ color: "var(--bbg-muted)" }}>
                  {j.detailTh}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface StoryModalProps {
  activeSceneId: string | null;
  isSubmitting: boolean;
  onChoose: (sceneId: string, choiceId: string) => Promise<void>;
}

export function ActiveStoryModal({
  activeSceneId,
  isSubmitting,
  onChoose,
}: StoryModalProps) {
  if (!activeSceneId) return null;
  const scene = STORY_SCENES.find((s) => s.id === activeSceneId);
  if (!scene) return null;

  const mentor = MENTOR_PROFILES[scene.speaker];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className="max-w-2xl w-full rounded-2xl border-2 overflow-hidden shadow-2xl animate-game-window"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: mentor.accentColor,
        }}
      >
        <div
          className="px-5 py-2.5 flex items-center justify-between text-sm font-mono-num font-bold"
          style={{
            backgroundColor: mentor.accentColor,
            color: "#07090D",
          }}
        >
          <span>✨ ALPHA-9 HEDGE FUND CAREER EVENT</span>
          <span>DAY {scene.triggerDay} / 50</span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <img
              src={mentor.avatarPath}
              alt={mentor.nameTh}
              className="w-32 h-32 rounded-2xl object-cover border-2 shrink-0 shadow-lg"
              style={{ borderColor: mentor.accentColor }}
            />
            <div className="space-y-2">
              <div>
                <span
                  className="text-xs font-mono-num font-bold uppercase tracking-wider"
                  style={{ color: mentor.accentColor }}
                >
                  {mentor.nameTh} — {mentor.roleTh}
                </span>
                <h3 className="text-lg font-bold mt-0.5">{scene.titleTh}</h3>
              </div>
              <p className="text-base leading-relaxed">{scene.dialogueTh}</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <div
              className="text-sm font-semibold"
              style={{ color: "var(--bbg-muted)" }}
            >
              เลือกแนวทางตัดสินใจของคุณ:
            </div>
            {scene.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                disabled={isSubmitting}
                onClick={() => onChoose(scene.id, ch.id)}
                className="w-full text-left p-3.5 rounded-xl border-2 text-sm sm:text-base font-semibold transition hover:translate-x-1 hover:brightness-110 cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                ▸ {ch.labelTh}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
