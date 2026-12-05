"use client";

import { AccountSaveModal } from "@/components/game/AccountSaveModal";
import { AssetSelectorDropdown } from "@/components/game/AssetSelectorDropdown";
import {
  ActionCoachDebriefModal,
  GuidedTacticalBriefModal,
  StartupModeModal,
} from "@/components/game/GuidedTutorialSystem";
import { HedgeFundPortfolioBook } from "@/components/game/HedgeFundPortfolioBook";
import { LiveScrollingTicker } from "@/components/game/LiveScrollingTicker";
import {
  CameraPreset,
  SceneInteractTarget,
  ThreeTradingFloorScene,
} from "@/components/game/ThreeTradingFloorScene";
import { AuthenticatedUser } from "@/game-engine/auth-service";
import { SaveSlotSummary } from "@/game-engine/save-service";
import {
  HydratedSessionPayload,
  TerminalConfig,
} from "@/game-engine/session-service";
import {
  DailyActionId,
  MENTOR_PROFILES,
  MentorId,
} from "@/game-engine/story-system";
import {
  ActionCoachDebrief,
  evaluatePlayerActionDebrief,
} from "@/game-engine/tutorial-coach";
import { generateOptionChainForAsset } from "@/trade-system/black-scholes";
import {
  ASSET_VISUAL_COLORS,
  COMMODITIES,
  COMMODITY_ORDER,
} from "@/trade-system/commodities";
import { STRATEGY_GUIDELINES } from "@/trade-system/strategy-guidelines";
import {
  CommodityCode,
  OptionRight,
  PositionSide,
  StrategyTemplateId,
  TradeOrderPayload,
} from "@/trade-system/types";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BatteryCharging,
  BellRing,
  BookOpen,
  Camera,
  Cloud,
  Flame,
  Gamepad2,
  GraduationCap,
  Heart,
  Layers,
  Moon,
  Newspaper,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Trash2,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { CandlestickChart } from "./CandlestickChart";
import { ActiveStoryModal, MentorCareerPanel } from "./MentorCareerModal";
import { OptionLabPanel, StrategyGuidePanel } from "./OptionLabAndGuide";
import {
  CampaignFinaleReport,
  PostCloseSettlementModal,
} from "./SettlementAndFinaleModals";

type ActiveGameWindow =
  | null
  | "TRADE_DESK"
  | "OPTION_LAB"
  | "NEWS_INTEL"
  | "PORTFOLIO_VAULT"
  | "MENTOR_LOUNGE"
  | "STRATEGY_GUIDE"
  | "SYSTEM_MENU";

interface LeaderboardRow {
  id: number;
  playerName: string;
  fundName: string;
  finalNavUsd: number;
  totalReturnPct: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  endingRank: string;
}

interface WorkstationProps {
  initialUser: AuthenticatedUser | null;
  initialSaves: SaveSlotSummary[];
  initialSession: HydratedSessionPayload;
  initialLeaderboard: LeaderboardRow[];
  totalCatalogEvents: number;
}

export function BloombergWorkstation({
  initialUser,
  initialSaves,
  initialSession,
  initialLeaderboard,
  totalCatalogEvents,
}: WorkstationProps) {
  const [user, setUser] = useState<AuthenticatedUser | null>(initialUser);
  const [saves, setSaves] = useState<SaveSlotSummary[]>(initialSaves);
  const [session, setSession] =
    useState<HydratedSessionPayload>(initialSession);
  const [leaderboard, setLeaderboard] =
    useState<LeaderboardRow[]>(initialLeaderboard);
  const [showAccountSaveModal, setShowAccountSaveModal] = useState(false);
  const [accountModalTab, setAccountModalTab] = useState<"LOGIN" | "REGISTER">(
    "REGISTER"
  );

  // Game Window & 3D Camera States
  const [openWindow, setOpenWindow] = useState<ActiveGameWindow>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("OVERVIEW");
  const [focusedMentor, setFocusedMentor] = useState<MentorId | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<CommodityCode>(
    initialSession.terminalConfig.defaultAsset || "GOLD"
  );

  // Order Ticket States inside TRADE_DESK popup
  const [ticketMode, setTicketMode] = useState<
    "STRATEGY" | "SPOT" | "PERP" | "OPTION"
  >("STRATEGY");
  const [spotSide, setSpotSide] = useState<"BUY" | "SELL">("BUY");
  const [perpSide, setPerpSide] = useState<"LONG" | "SHORT">("LONG");
  const [perpLeverage, setPerpLeverage] = useState<number>(3);
  const [optRight, setOptRight] = useState<OptionRight>("PUT");
  const [optSide, setOptSide] = useState<PositionSide>("LONG");
  const [optDte, setOptDte] = useState<number>(10);
  const [optStrikeIdx, setOptStrikeIdx] = useState<number>(2);
  const [strategyTemplate, setStrategyTemplate] =
    useState<StrategyTemplateId>("PROTECTIVE_PUT");
  const [orderQty, setOrderQty] = useState<number>(1);

  // Guided Tutorial & Notifications States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{
    kind: "OK" | "ERR";
    text: string;
  } | null>(null);
  const [showPostCloseModal, setShowPostCloseModal] = useState(false);
  const [showGuidedCoachModal, setShowGuidedCoachModal] = useState(false);
  const [forceShowIntroGuide, setForceShowIntroGuide] = useState(false);
  const [actionDebrief, setActionDebrief] =
    useState<ActionCoachDebrief | null>(null);
  const [hideHudWhisper, setHideHudWhisper] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState(session.playerName);
  const [newFundName, setNewFundName] = useState(session.fundName);
  const [newsFilterAsset, setNewsFilterAsset] = useState<CommodityCode | "ALL">(
    "ALL"
  );

  const showToast = (kind: "OK" | "ERR", text: string) => {
    setToast({ kind, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    setHideHudWhisper(false);
  }, [session.currentDay, session.story.activeWhispers?.length]);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-bbg-theme",
      session.terminalConfig.theme
    );
  }, [session.terminalConfig.theme]);

  useEffect(() => {
    if (session.phase === "COMPLETED") {
      setOpenWindow("PORTFOLIO_VAULT");
    }
  }, [session.phase]);

  const currentFeed = session.market.feeds[selectedAsset];
  const currentSpec = COMMODITIES[selectedAsset];

  const activeNewsAssets = useMemo(() => {
    const s = new Set<CommodityCode>();
    for (const n of session.market.activeNewsToday) {
      for (const imp of n.directImpacts) s.add(imp.asset);
    }
    return Array.from(s);
  }, [session.market.activeNewsToday]);

  const ticketOptionChain = useMemo(
    () =>
      generateOptionChainForAsset({
        asset: selectedAsset,
        spotPrice: currentFeed.spotPrice,
        baseIv: currentFeed.impliedVol,
        riskFreeRate: session.market.riskFreeRate,
        currentDay: session.currentDay,
        daysToExpiry: optDte,
      }),
    [
      selectedAsset,
      currentFeed.spotPrice,
      currentFeed.impliedVol,
      session.market.riskFreeRate,
      session.currentDay,
      optDte,
    ]
  );

  const clampedStrikeIdx = Math.min(
    ticketOptionChain.strikes.length - 1,
    Math.max(0, optStrikeIdx)
  );
  const selectedStrike = ticketOptionChain.strikes[clampedStrikeIdx];
  const selectedOptionQuote =
    optRight === "CALL"
      ? ticketOptionChain.calls[clampedStrikeIdx]
      : ticketOptionChain.puts[clampedStrikeIdx];

  const canTrade =
    session.phase === "PRE_OPEN" || session.phase === "MARKET_OPEN";

  // Determine if Startup Mode Selector & Simulation Time-Skip Guide should be shown
  const showStartupModeModal =
    !session.terminalConfig.playModeSelected || forceShowIntroGuide;
  // Story dialogue shows only AFTER Startup Mode is selected so onboarding never overlaps
  const activeStorySceneToRender = showStartupModeModal
    ? null
    : session.story.activeSceneId;

  // Persist active guest session ID in localStorage as extra continuity aid across restarts
  useEffect(() => {
    try {
      if (!user && session.id) {
        window.localStorage.setItem("alpha9_last_guest_sid", session.id);
      }
    } catch {
      // ignore storage errors in private browsing
    }
  }, [user, session.id]);

  // Strict UI Blocking flag passed to Three.js canvas so NO click or hover ever leaks behind popups!
  const isUiBlocked =
    openWindow !== null ||
    showStartupModeModal ||
    showAccountSaveModal ||
    Boolean(activeStorySceneToRender) ||
    showPostCloseModal ||
    showGuidedCoachModal ||
    Boolean(actionDebrief);

  // API Handlers
  const handleExecuteOrder = async (order: TradeOrderPayload) => {
    const portfolioBefore = session.portfolio;
    const marketSnapshot = session.market;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/session/${session.id}/trade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast("ERR", data.messageTh || "คำสั่งซื้อขายไม่สำเร็จ");
      } else {
        const nextSes: HydratedSessionPayload = data.session;
        setSession(nextSes);
        if (Array.isArray(data.saves)) setSaves(data.saves);
        if (data.leaderboard) setLeaderboard(data.leaderboard);
        showToast("OK", data.messageTh);

        // If Guided Tutorial Mode is active, pop up educational explanation for EVERY action!
        if (nextSes.terminalConfig.guidedTutorialMode) {
          const debrief = evaluatePlayerActionDebrief({
            order,
            market: marketSnapshot,
            portfolioBefore,
            portfolioAfter: nextSes.portfolio,
            messageFromEngine: data.messageTh,
          });
          setShowGuidedCoachModal(false);
          setActionDebrief(debrief);
        }
      }
    } catch {
      showToast("ERR", "เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhaseAction = async (body: Record<string, unknown>) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/session/${session.id}/phase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast("ERR", data.messageTh || "ดำเนินการไม่สำเร็จ");
      } else {
        const nextSes: HydratedSessionPayload = data.session;
        setSession(nextSes);
        if (Array.isArray(data.saves)) setSaves(data.saves);
        if (data.leaderboard) setLeaderboard(data.leaderboard);
        if (body.type !== "UPDATE_CONFIG") {
          showToast("OK", data.messageTh);
        }

        if (nextSes.phase === "POST_CLOSE") {
          setShowPostCloseModal(true);
        } else {
          setShowPostCloseModal(false);
        }

        // Auto-open 5-Day Guided Coach when story choice completes or when entering Day 1-5 PRE_OPEN!
        if (
          nextSes.terminalConfig.playModeSelected &&
          nextSes.terminalConfig.guidedTutorialMode &&
          !nextSes.story.activeSceneId
        ) {
          if (
            body.type === "STORY_CHOICE" &&
            nextSes.currentDay <= 5 &&
            nextSes.phase === "PRE_OPEN"
          ) {
            setShowGuidedCoachModal(true);
          } else if (
            body.type === "ADVANCE_PHASE" &&
            nextSes.currentDay <= 5 &&
            nextSes.phase === "PRE_OPEN"
          ) {
            setShowGuidedCoachModal(true);
          }
        }
      }
    } catch {
      showToast("ERR", "ไม่สามารถอัปเดตสถานะเกมได้");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectInitialPlayMode = async (guided: boolean) => {
    setForceShowIntroGuide(false);
    await handlePhaseAction({
      type: "UPDATE_CONFIG",
      config: {
        playModeSelected: true,
        guidedTutorialMode: guided,
      },
    });
    showToast(
      "OK",
      guided
        ? "เปิดโหมดสอนเล่นเข้มข้น 5 วันแรกเรียบร้อย! เริ่มปฐมนิเทศกันเลย"
        : "เข้าสู่โหมดเล่นเองอิสระ! บริหารพอร์ต $100,000 USD ได้เต็มที่"
    );
  };

  const handleStartNewCampaign = async (
    starterPreset: "CLEAN_100K" | "GOLD_1000_DEMO" = "CLEAN_100K",
    explicitPlayMode?: "GUIDED_5D" | "FREE_PLAY"
  ) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: newPlayerName,
          fundName: newFundName,
          starterPreset,
          playMode: explicitPlayMode,
        }),
      });
      const data = await res.json();
      if (data.ok && data.session) {
        setSession(data.session);
        if (Array.isArray(data.saves)) setSaves(data.saves);
        if (data.leaderboard) setLeaderboard(data.leaderboard);
        setShowPostCloseModal(false);
        setActionDebrief(null);
        setOpenWindow(starterPreset === "GOLD_1000_DEMO" ? "OPTION_LAB" : null);
        if (starterPreset === "GOLD_1000_DEMO") {
          setSelectedAsset("GOLD");
          setStrategyTemplate("PROTECTIVE_PUT");
        }
        showToast("OK", data.messageTh);
      }
    } catch {
      showToast("ERR", "ไม่สามารถสร้างแคมเปญใหม่ได้");
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateConfig = async (partial: Partial<TerminalConfig>) => {
    await handlePhaseAction({ type: "UPDATE_CONFIG", config: partial });
  };

  const handleDismissWhisper = async (whisperId: string) => {
    await handlePhaseAction({ type: "DISMISS_WHISPER", whisperId });
  };

  const handleSceneInteract = (target: SceneInteractTarget) => {
    if (isUiBlocked) return;
    if (target.kind === "ASSET") {
      setSelectedAsset(target.asset);
      setOpenWindow("TRADE_DESK");
    } else if (target.kind === "DESK") {
      setOpenWindow("TRADE_DESK");
    } else if (target.kind === "OPTION_CORE") {
      setOpenWindow("OPTION_LAB");
    } else if (target.kind === "MENTOR") {
      setFocusedMentor(target.mentor);
      setOpenWindow("MENTOR_LOUNGE");
    }
  };

  const m = session.metrics;
  const totalOpenPositions =
    session.portfolio.spots.length +
    session.portfolio.perps.length +
    session.portfolio.options.length;
  const canDoDailyAction =
    session.story.dailyActionTakenDay !== session.currentDay &&
    session.phase !== "COMPLETED";
  const topWhisper = session.story.activeWhispers?.[0] ?? null;

  const nextActionLabel = {
    PRE_OPEN: {
      main: "ถัดไป: เปิดตลาดทำการ",
      sub: "เข้าสู่ช่วง MARKET OPEN",
      bg: "#FF9900",
    },
    MARKET_OPEN: {
      main: "ถัดไป: ปิดตลาด & สรุปผล",
      sub: "ประมวลผลราคาจากข่าววันนี้",
      bg: "#00E676",
    },
    POST_CLOSE: {
      main: `เริ่มวันใหม่ DAY ${session.currentDay + 1}/50`,
      sub: "สุ่มข่าวเช้า & คำใบ้พี่เลี้ยง",
      bg: "#00D4FF",
    },
    COMPLETED: {
      main: "ดูสรุปผล 50 วัน",
      sub: "Hedge Fund Final Audit",
      bg: "#A78BFA",
    },
  }[session.phase];

  const filteredArchiveNews = useMemo(() => {
    if (newsFilterAsset === "ALL") return session.market.newsArchive;
    return session.market.newsArchive.filter((n) =>
      n.directImpacts.some((imp) => imp.asset === newsFilterAsset)
    );
  }, [session.market.newsArchive, newsFilterAsset]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden flex flex-col select-none"
      style={{
        backgroundColor: "var(--bbg-bg)",
        color: "var(--bbg-text)",
      }}
    >
      {/* ===================================================================== */}
      {/* 1. REALISTIC CONTINUOUS LIVE SCROLLING PRICE TICKER                   */}
      {/* ===================================================================== */}
      <div onPointerDown={(e) => e.stopPropagation()}>
        <LiveScrollingTicker
          feeds={session.market.feeds}
          phase={session.phase}
          selectedAsset={selectedAsset}
          activeNewsAssets={activeNewsAssets}
          onSelectAsset={(asset, openChart) => {
            setSelectedAsset(asset);
            if (openChart) setOpenWindow("TRADE_DESK");
          }}
        />
      </div>

      {/* ===================================================================== */}
      {/* 2. LARGE GAME STATUS BAR + GUIDED COACH BUTTON + PULSING NEXT BUTTON  */}
      {/* ===================================================================== */}
      <header
        onPointerDown={(e) => e.stopPropagation()}
        className="relative z-30 border-b-2 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur-md"
        style={{
          backgroundColor: "var(--bbg-panel)",
          borderColor: "var(--bbg-border)",
        }}
      >
        {/* Left Block: BIG DAY COUNTER + VISUAL 3-PHASE TIMELINE */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="px-4 py-2 rounded-xl border-2 flex items-center gap-3 shadow-md"
            style={{
              backgroundColor: "var(--bbg-panel-solid)",
              borderColor: "var(--bbg-accent)",
            }}
          >
            <div>
              <div
                className="text-[11px] font-mono-num font-bold tracking-widest uppercase"
                style={{ color: "var(--bbg-accent)" }}
              >
                SIMULATED DAY
              </div>
              <div className="font-mono-num text-2xl sm:text-3xl font-extrabold leading-none">
                {String(session.currentDay).padStart(2, "0")}
                <span
                  className="text-base font-semibold ml-1"
                  style={{ color: "var(--bbg-muted)" }}
                >
                  / {session.maxDays}
                </span>
              </div>
            </div>
          </div>

          {/* 3-Phase Game Timeline Pills */}
          <div
            className="p-1.5 rounded-xl border flex items-center gap-1.5"
            style={{
              backgroundColor: "var(--bbg-panel-solid)",
              borderColor: "var(--bbg-border)",
            }}
          >
            {[
              {
                id: "PRE_OPEN",
                step: "1",
                label: "ก่อนตลาดเปิด",
                sub: "PRE-OPEN",
                icon: Sunrise,
                activeColor: "#FF9900",
              },
              {
                id: "MARKET_OPEN",
                step: "2",
                label: "ตลาดเปิดทำการ",
                sub: "MARKET OPEN",
                icon: BellRing,
                activeColor: "#00E676",
              },
              {
                id: "POST_CLOSE",
                step: "3",
                label: "หลังตลาดปิด",
                sub: "POST-CLOSE",
                icon: Moon,
                activeColor: "#00D4FF",
              },
            ].map((ph) => {
              const Icon = ph.icon;
              const isActive = session.phase === ph.id;
              return (
                <div
                  key={ph.id}
                  className="px-3 py-1.5 rounded-lg flex items-center gap-2 transition-all"
                  style={{
                    backgroundColor: isActive ? ph.activeColor : "transparent",
                    color: isActive ? "#05080F" : "var(--bbg-muted)",
                    fontWeight: isActive ? 800 : 500,
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="leading-tight">
                    <div className="text-sm sm:text-base whitespace-nowrap">
                      {ph.step}. {ph.label}
                    </div>
                    {isActive && (
                      <div className="text-[10px] font-mono-num uppercase tracking-wider opacity-85">
                        ● ช่วงเวลาปัจจุบัน ({ph.sub})
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center Block: CLEAN CORE HEDGE FUND TELEMETRY */}
        <div className="hidden 2xl:flex items-center gap-3 font-mono-num">
          <div
            className="px-3.5 py-1.5 rounded-xl border"
            style={{
              backgroundColor: "var(--bbg-panel-solid)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div className="text-xs" style={{ color: "var(--bbg-muted)" }}>
              มูลค่าพอร์ตจำลอง (NAV)
            </div>
            <div className="text-lg font-extrabold flex items-center gap-2">
              <span>
                ${m.navUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </span>
              <span
                className="text-sm px-1.5 py-0.2 rounded"
                style={{
                  color:
                    m.totalReturnPct >= 0 ? "var(--bbg-up)" : "var(--bbg-down)",
                  backgroundColor:
                    m.totalReturnPct >= 0
                      ? "rgba(0,230,118,0.14)"
                      : "rgba(255,71,102,0.14)",
                }}
              >
                {m.totalReturnPct >= 0 ? "+" : ""}
                {m.totalReturnPct.toFixed(2)}%
              </span>
            </div>
          </div>

          <div
            className="px-3.5 py-1.5 rounded-xl border"
            style={{
              backgroundColor: "var(--bbg-panel-solid)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div className="text-xs" style={{ color: "var(--bbg-muted)" }}>
              เงินสดว่าง / Max DD
            </div>
            <div className="text-base font-bold flex items-center gap-2">
              <span>
                ${m.cashUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </span>
              <span style={{ color: "var(--bbg-muted)" }}>•</span>
              <span style={{ color: "var(--bbg-down)" }}>
                DD -{m.maxDrawdownPct.toFixed(1)}%
              </span>
            </div>
          </div>

          <div
            className="px-3.5 py-1.5 rounded-xl border"
            style={{
              backgroundColor: "var(--bbg-panel-solid)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div className="text-xs" style={{ color: "var(--bbg-muted)" }}>
              Stamina
            </div>
            <div className="text-base font-bold flex items-center gap-1.5 text-emerald-400">
              <BatteryCharging className="w-4 h-4" />
              <span>{session.story.stamina}</span>
            </div>
          </div>
        </div>

        {/* Right Block: CLOUD SAVE ACCOUNT BUTTON + COACH + PULSING NEXT BUTTON */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setAccountModalTab(user ? "LOGIN" : "REGISTER");
              setShowAccountSaveModal(true);
            }}
            title={
              user
                ? `เข้าสู่ระบบแล้วในชื่อ @${user.displayName} (Auto-Save เปิดอยู่) — คลิกจัดการ Save Slots`
                : "สมัครบัญชีหรือเข้าสู่ระบบด้วย Username + Password เพื่อ Save เกมไว้เล่นต่อ"
            }
            className="px-3.5 py-2.5 rounded-xl border-2 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition hover:brightness-115"
            style={{
              backgroundColor: user
                ? "rgba(0, 212, 255, 0.14)"
                : "var(--bbg-panel-solid)",
              borderColor: user ? "var(--bbg-secondary)" : "var(--bbg-border)",
              color: user ? "var(--bbg-secondary)" : "var(--bbg-text)",
            }}
          >
            <Cloud className="w-4 h-4 shrink-0" />
            <span className="font-mono-num">
              {user ? `@${user.displayName} • SAVED` : "Save / Login"}
            </span>
          </button>

          {session.phase !== "COMPLETED" && (
            <button
              type="button"
              onClick={() => setShowGuidedCoachModal(true)}
              className="px-4 py-2.5 rounded-xl border-2 font-extrabold text-sm flex items-center gap-2 cursor-pointer transition hover:brightness-110"
              style={{
                backgroundColor:
                  session.currentDay <= 5 &&
                  session.terminalConfig.guidedTutorialMode
                    ? "rgba(0, 230, 118, 0.18)"
                    : "var(--bbg-panel-solid)",
                borderColor: "#00E676",
                color: "#00E676",
              }}
            >
              <GraduationCap className="w-5 h-5" />
              <span>
                {session.currentDay <= 5
                  ? `โค้ชสอนเล่น Day ${session.currentDay}/5`
                  : "โค้ชวิเคราะห์ Action"}
              </span>
            </button>
          )}

          {session.phase === "POST_CLOSE" && (
            <button
              type="button"
              onClick={() => setShowPostCloseModal(true)}
              className="px-3.5 py-2.5 rounded-xl border-2 text-sm font-bold cursor-pointer"
              style={{
                borderColor: "var(--bbg-secondary)",
                color: "var(--bbg-secondary)",
                backgroundColor: "var(--bbg-panel-solid)",
              }}
            >
              ดูใบสรุปวัน
            </button>
          )}

          {session.phase !== "COMPLETED" ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handlePhaseAction({ type: "ADVANCE_PHASE" })}
              className="animate-next-pulse px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl font-extrabold flex items-center gap-3 cursor-pointer disabled:opacity-50 text-slate-950 shadow-xl"
              style={{
                backgroundColor: nextActionLabel.bg,
              }}
            >
              <div className="text-left leading-tight">
                <div className="text-base sm:text-lg flex items-center gap-1.5">
                  <span>{nextActionLabel.main}</span>
                </div>
                <div className="text-xs font-mono-num opacity-85">
                  {nextActionLabel.sub}
                </div>
              </div>
              <ArrowRight className="w-6 h-6 shrink-0 stroke-[2.8]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOpenWindow("PORTFOLIO_VAULT")}
              className="animate-next-pulse px-6 py-3 rounded-xl font-extrabold text-base flex items-center gap-2 cursor-pointer text-slate-950"
              style={{ backgroundColor: "#FF9900" }}
            >
              <Trophy className="w-5 h-5" />
              สรุปผลการบริหารกองทุน 50 วัน
            </button>
          )}
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 3. FULLSCREEN THREE.JS 3D INTERACTIVE GAME WORLD + CLEAN FLOATING HUD */}
      {/* ===================================================================== */}
      <div className="relative flex-1 w-full overflow-hidden">
        <ThreeTradingFloorScene
          feeds={session.market.feeds}
          phase={session.phase}
          currentDay={session.currentDay}
          selectedAsset={selectedAsset}
          activeWhispers={session.story.activeWhispers ?? []}
          cameraPreset={cameraPreset}
          isUiBlocked={isUiBlocked}
          onInteract={handleSceneInteract}
        />

        {/* Toast Game Notification */}
        {toast && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed top-36 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl border-2 shadow-2xl flex items-center gap-3 text-sm sm:text-base font-bold backdrop-blur-md animate-game-window"
            style={{
              backgroundColor: "var(--bbg-panel-solid)",
              borderColor:
                toast.kind === "OK" ? "var(--bbg-up)" : "var(--bbg-down)",
            }}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="cursor-pointer opacity-75 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* CLEAN FLOATING OVERLAYS WHEN VIEWING 3D FLOOR */}
        {openWindow === null && (
          <>
            {/* Top-Left: Breaking News + Guided Coach CTA + Mentor Whisper */}
            <div className="pointer-events-none absolute top-4 left-4 z-20 max-w-md space-y-3">
              {/* Breaking News Brief + Direct Coach Analysis Trigger */}
              {session.market.activeNewsToday[0] && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto rounded-2xl border p-3.5 shadow-xl backdrop-blur-md space-y-2.5"
                  style={{
                    backgroundColor: "var(--bbg-panel)",
                    borderColor: "var(--bbg-border)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span
                      className="font-bold flex items-center gap-1.5"
                      style={{ color: "var(--bbg-accent)" }}
                    >
                      <Flame className="w-4 h-4" /> ข่าวจำลองประจำวัน (
                      {session.market.activeNewsToday.length} เหตุการณ์)
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenWindow("NEWS_INTEL")}
                      className="underline font-sans font-semibold cursor-pointer"
                      style={{ color: "var(--bbg-secondary)" }}
                    >
                      ดูทั้งหมด →
                    </button>
                  </div>

                  <div className="text-sm font-bold leading-snug">
                    {session.market.activeNewsToday[0].headlineTh}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setShowGuidedCoachModal(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer text-slate-950 flex items-center gap-1.5 shadow"
                      style={{ backgroundColor: "#00E676" }}
                    >
                      <GraduationCap className="w-4 h-4" />
                      ไม่แน่ใจทำไงดี? ให้โค้ชวิเคราะห์ข่าวนี้!
                    </button>

                    {session.market.activeNewsToday[0].directImpacts.map(
                      (imp) => {
                        const th = ASSET_VISUAL_COLORS[imp.asset];
                        return (
                          <button
                            key={imp.asset}
                            type="button"
                            onClick={() => {
                              setSelectedAsset(imp.asset);
                              setOpenWindow("OPTION_LAB");
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold cursor-pointer border"
                            style={{
                              borderColor: th.hex,
                              backgroundColor: th.bgSoft,
                              color: th.hex,
                            }}
                          >
                            {th.emoji} {imp.asset} →
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {/* Mentor Affinity Insider Whisper Bubble */}
              {topWhisper && !hideHudWhisper && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto rounded-2xl border-2 p-3.5 shadow-2xl backdrop-blur-md space-y-2.5 animate-game-window"
                  style={{
                    backgroundColor: "var(--bbg-panel)",
                    borderColor: MENTOR_PROFILES[topWhisper.mentor].accentColor,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={MENTOR_PROFILES[topWhisper.mentor].avatarPath}
                        alt={MENTOR_PROFILES[topWhisper.mentor].nameTh}
                        className="w-12 h-12 rounded-xl object-cover border-2 shrink-0"
                        style={{
                          borderColor:
                            MENTOR_PROFILES[topWhisper.mentor].accentColor,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                          <span className="animate-new-blink px-1.5 py-0.2 rounded-full text-[10px] font-mono-num font-extrabold uppercase bg-rose-500 text-white">
                            NEW • ล่าสุด
                          </span>
                          <span
                            className="text-[11px] font-mono-num"
                            style={{ color: "var(--bbg-muted)" }}
                          >
                            Day {topWhisper.day} • {topWhisper.confidencePct}%
                          </span>
                        </div>
                        <div
                          className="text-xs font-bold leading-snug"
                          style={{
                            color:
                              MENTOR_PROFILES[topWhisper.mentor].accentColor,
                          }}
                        >
                          {topWhisper.titleTh}
                        </div>
                        {topWhisper.expectedTriggerDay && (
                          <div className="text-[11px] text-amber-300 font-semibold">
                            ⚡ คาดเกิดเหตุการณ์ Day {topWhisper.expectedTriggerDay}!
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleDismissWhisper(topWhisper.id)}
                        title="ลบข้อความนี้ (กรณีทำออเดอร์แล้ว)"
                        className="p-1.5 rounded-lg border cursor-pointer opacity-80 hover:opacity-100 hover:bg-rose-500/20 hover:text-rose-300"
                        style={{ borderColor: "var(--bbg-border)" }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHideHudWhisper(true)}
                        title="ซ่อนชั่วคราว"
                        className="p-1 cursor-pointer opacity-70 hover:opacity-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed line-clamp-3">
                    {topWhisper.messageTh}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAsset(topWhisper.targetAsset);
                      setStrategyTemplate(topWhisper.recommendedStrategy);
                      setOpenWindow("OPTION_LAB");
                    }}
                    className="w-full py-1.5 px-3 rounded-lg text-xs font-bold cursor-pointer text-slate-950 flex items-center justify-center gap-1"
                    style={{
                      backgroundColor:
                        MENTOR_PROFILES[topWhisper.mentor].accentColor,
                    }}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    ดักกลยุทธ์ {topWhisper.recommendedStrategy} บน{" "}
                    {topWhisper.targetAsset}
                  </button>
                </div>
              )}
            </div>

            {/* Top-Right: Simulation Badge + 3D Camera Preset Switcher + Compact NAV */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto absolute top-4 right-4 z-20 flex flex-col items-end gap-2"
            >
              <button
                type="button"
                onClick={() => setForceShowIntroGuide(true)}
                title="คลิกเพื่ออ่าน Guide ระบบจำลองและวิธีข้ามเวลา"
                className="px-3 py-1 rounded-full border text-[11px] font-bold backdrop-blur-md flex items-center gap-1.5 cursor-pointer transition hover:brightness-125"
                style={{
                  backgroundColor: "rgba(245, 158, 11, 0.14)",
                  borderColor: "rgba(245, 158, 11, 0.45)",
                  color: "#FCD34D",
                }}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                สถานการณ์จำลอง • คลิกอ่าน Guide การข้ามเวลา
              </button>

              <div
                className="rounded-xl border p-1.5 flex items-center gap-1 backdrop-blur-md shadow-lg text-xs font-semibold"
                style={{
                  backgroundColor: "var(--bbg-panel)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <Camera
                  className="w-4 h-4 mx-1.5"
                  style={{ color: "var(--bbg-accent)" }}
                />
                {(
                  [
                    { id: "OVERVIEW", label: "มุมกว้าง" },
                    { id: "HOLO_MARKET", label: "โฮโลแกรม 10 สินค้า" },
                    { id: "DESK", label: "โต๊ะเทรด" },
                    { id: "MENTORS", label: "พี่เลี้ยง" },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => setCameraPreset(cam.id)}
                    className="px-2.5 py-1 rounded-lg cursor-pointer transition"
                    style={{
                      backgroundColor:
                        cameraPreset === cam.id
                          ? "var(--bbg-accent)"
                          : "transparent",
                      color:
                        cameraPreset === cam.id
                          ? "#05080F"
                          : "var(--bbg-text)",
                    }}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              {/* Compact NAV Summary on smaller desktops/tablets */}
              <div
                className="2xl:hidden rounded-xl border px-3.5 py-2 backdrop-blur-md font-mono-num text-sm shadow-lg"
                style={{
                  backgroundColor: "var(--bbg-panel)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                NAV{" "}
                <strong>
                  $
                  {m.navUsd.toLocaleString("en-US", {
                    maximumFractionDigits: 0,
                  })}
                </strong>{" "}
                <span
                  style={{
                    color:
                      m.totalReturnPct >= 0
                        ? "var(--bbg-up)"
                        : "var(--bbg-down)",
                  }}
                >
                  ({m.totalReturnPct >= 0 ? "+" : ""}
                  {m.totalReturnPct.toFixed(1)}%)
                </span>
              </div>
            </div>
          </>
        )}

        {/* =================================================================== */}
        {/* 4. BOTTOM GAME COMMAND MENU DOCK                                    */}
        {/* =================================================================== */}
        <nav
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[96vw] overflow-x-auto"
        >
          <div
            className="px-3 py-2 rounded-2xl border-2 shadow-2xl backdrop-blur-xl flex items-center gap-2"
            style={{
              backgroundColor: "var(--bbg-panel)",
              borderColor: "var(--bbg-border)",
            }}
          >
            {[
              {
                id: "TRADE_DESK" as const,
                label: "กราฟ & ส่งคำสั่ง",
                sub: selectedAsset,
                icon: BarChart3,
                badge: null,
              },
              {
                id: "OPTION_LAB" as const,
                label: "กลยุทธ์หลายขา & Option",
                sub: "Multi-Leg Deck",
                icon: Layers,
                badge: "HOT",
              },
              {
                id: "PORTFOLIO_VAULT" as const,
                label: "พอร์ต & Order Book",
                sub: `${totalOpenPositions} สัญญา • Order Info`,
                icon: ShieldCheck,
                badge: totalOpenPositions > 0 ? `${totalOpenPositions}` : null,
              },
              {
                id: "NEWS_INTEL" as const,
                label: "ข่าวโลก & คำใบ้",
                sub: `${session.market.activeNewsToday.length} ข่าวใหม่`,
                icon: Newspaper,
                badge:
                  (session.story.activeWhispers?.length ?? 0) > 0
                    ? `${session.story.activeWhispers.length}`
                    : null,
              },
              {
                id: "MENTOR_LOUNGE" as const,
                label: "พี่เลี้ยง & พัฒนาตน",
                sub: "Affinity & Perk",
                icon: Heart,
                badge: canDoDailyAction ? "!" : null,
              },
              {
                id: "STRATEGY_GUIDE" as const,
                label: "คู่มือ & เคส GOLD $1k",
                sub: "สอนสร้างกลยุทธ์",
                icon: BookOpen,
                badge: null,
              },
              {
                id: "SYSTEM_MENU" as const,
                label: "เมนูเกม",
                sub: "โหมด / เริ่มใหม่",
                icon: Gamepad2,
                badge: null,
              },
            ].map((item) => {
              const Icon = item.icon;
              const isOpen = openWindow === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setOpenWindow((prev) =>
                      prev === item.id ? null : item.id
                    )
                  }
                  className="relative px-3.5 py-2 rounded-xl border flex items-center gap-2.5 transition hover:-translate-y-0.5 cursor-pointer shrink-0"
                  style={{
                    backgroundColor: isOpen
                      ? "var(--bbg-accent)"
                      : "var(--bbg-panel-solid)",
                    borderColor: isOpen
                      ? "var(--bbg-accent)"
                      : "var(--bbg-border)",
                    color: isOpen ? "#05080F" : "var(--bbg-text)",
                  }}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <div className="text-left leading-tight">
                    <div className="text-sm font-bold whitespace-nowrap">
                      {item.label}
                    </div>
                    <div
                      className="text-[11px] font-mono-num whitespace-nowrap"
                      style={{
                        color: isOpen ? "#1E293B" : "var(--bbg-muted)",
                      }}
                    >
                      {item.sub}
                    </div>
                  </div>
                  {item.badge && (
                    <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-mono-num font-extrabold bg-rose-500 text-white shadow">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* =================================================================== */}
        {/* 5. GAME POP-UP WINDOWS (UI-ISOLATED MODAL OVERLAYS)                 */}
        {/* =================================================================== */}
        {openWindow !== null && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed inset-x-0 top-[116px] bottom-[78px] z-30 flex items-center justify-center px-3 sm:px-6 py-2 bg-black/60 backdrop-blur-xs"
            onClick={() => setOpenWindow(null)}
          >
            <div
              className="w-full max-w-[1480px] h-full rounded-2xl border-2 shadow-2xl flex flex-col overflow-hidden animate-game-window"
              style={{
                backgroundColor: "var(--bbg-panel-solid)",
                borderColor: "var(--bbg-accent)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Game Window Header Bar */}
              <div
                className="px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0"
                style={{
                  backgroundColor: "var(--bbg-panel-alt)",
                  borderColor: "var(--bbg-border)",
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="px-2.5 py-1 rounded-md font-mono-num text-xs font-extrabold"
                    style={{
                      backgroundColor: "var(--bbg-accent)",
                      color: "#05080F",
                    }}
                  >
                    {openWindow}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold">
                    {openWindow === "TRADE_DESK" &&
                      `📈 โต๊ะบัญชาการกราฟ & ส่งคำสั่งซื้อขาย — ${selectedAsset} (${currentSpec.nameTh})`}
                    {openWindow === "OPTION_LAB" &&
                      `🃏 การ์ดกลยุทธ์หลายขาแยกตามสินค้า & Black-Scholes Live Option Chain`}
                    {openWindow === "NEWS_INTEL" &&
                      `📰 ศูนย์ข่าวจำลองเศรษฐกิจโลก (${totalCatalogEvents} เหตุการณ์) & คำใบ้พี่เลี้ยง`}
                    {openWindow === "PORTFOLIO_VAULT" &&
                      `💼 สมุดคำสั่งกองทุน Hedge Fund (Linked Strategy Order Book & Order Info)`}
                    {openWindow === "MENTOR_LOUNGE" &&
                      `🌟 เลานจ์พี่เลี้ยงกองทุน & ตารางพัฒนาทักษะสายอาชีพ`}
                    {openWindow === "STRATEGY_GUIDE" &&
                      `📘 สถาบันสอนสร้างกลยุทธ์ Option & กรณีศึกษา GOLD $1,000 USD`}
                    {openWindow === "SYSTEM_MENU" &&
                      `⚙️ เมนูระบบเกม (โหมดสอนเล่น / เริ่มพอร์ตใหม่ / ตั้งค่าธีมสี)`}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowGuidedCoachModal(true)}
                    className="px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                    style={{
                      borderColor: "#00E676",
                      color: "#00E676",
                    }}
                  >
                    <GraduationCap className="w-4 h-4" />
                    ถามโค้ชสอนเล่น
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenWindow(null)}
                    className="px-3.5 py-1.5 rounded-xl border text-sm font-bold flex items-center gap-1.5 cursor-pointer hover:bg-rose-500/20"
                    style={{ borderColor: "var(--bbg-border)" }}
                  >
                    <X className="w-4 h-4" />
                    กลับสู่ฟลอร์ 3D
                  </button>
                </div>
              </div>

              {/* Scrollable Window Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                {/* --------------------------------------------------------- */}
                {/* WINDOW 1: TRADE DESK (CANDLESTICK + ORDER TICKET)         */}
                {/* --------------------------------------------------------- */}
                {openWindow === "TRADE_DESK" && (
                  <div className="space-y-4">
                    <AssetSelectorDropdown
                      selectedAsset={selectedAsset}
                      feeds={session.market.feeds}
                      portfolio={session.portfolio}
                      activeNewsAssets={activeNewsAssets}
                      onSelectAsset={setSelectedAsset}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      <div className="lg:col-span-7 space-y-3.5">
                        <CandlestickChart
                          asset={selectedAsset}
                          feed={currentFeed}
                          spots={session.portfolio.spots}
                          perps={session.portfolio.perps}
                          options={session.portfolio.options}
                        />

                        <div
                          className="rounded-xl border p-3.5 text-sm space-y-1.5"
                          style={{
                            backgroundColor: "var(--bbg-panel-alt)",
                            borderColor: "var(--bbg-border)",
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className="font-bold"
                              style={{
                                color: ASSET_VISUAL_COLORS[selectedAsset].hex,
                              }}
                            >
                              {ASSET_VISUAL_COLORS[selectedAsset].emoji}{" "}
                              ปัจจัยพื้นฐานของ {currentSpec.nameTh} (
                              {currentSpec.sectorTh})
                            </span>
                            <button
                              type="button"
                              onClick={() => setOpenWindow("OPTION_LAB")}
                              className="text-xs font-bold px-3 py-1 rounded-lg cursor-pointer"
                              style={{
                                backgroundColor: "var(--bbg-accent-soft)",
                                color: "var(--bbg-accent)",
                              }}
                            >
                              ดูการ์ดกลยุทธ์ 8 ท่าของ {selectedAsset} →
                            </button>
                          </div>
                          <p style={{ color: "var(--bbg-muted)" }}>
                            {currentSpec.descriptionTh}
                          </p>
                        </div>
                      </div>

                      {/* Order Ticket */}
                      <div className="lg:col-span-5 space-y-4">
                        <div
                          className="rounded-xl border-2 p-4 space-y-3.5"
                          style={{
                            backgroundColor: "var(--bbg-panel-alt)",
                            borderColor: ASSET_VISUAL_COLORS[selectedAsset].hex,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="font-bold text-base"
                              style={{
                                color: ASSET_VISUAL_COLORS[selectedAsset].hex,
                              }}
                            >
                              {ASSET_VISUAL_COLORS[selectedAsset].emoji} ส่งคำสั่ง{" "}
                              {selectedAsset} (${currentFeed.spotPrice.toFixed(2)})
                            </span>
                            <span className="font-mono-num text-sm">
                              งบว่าง:{" "}
                              <strong>
                                $
                                {m.cashUsd.toLocaleString("en-US", {
                                  maximumFractionDigits: 0,
                                })}
                              </strong>
                            </span>
                          </div>

                          <div className="grid grid-cols-4 gap-1.5 font-mono-num text-xs sm:text-sm">
                            {(
                              [
                                { id: "STRATEGY", label: "STRATEGY" },
                                { id: "SPOT", label: "SPOT 1x" },
                                { id: "PERP", label: "PERP" },
                                { id: "OPTION", label: "OPTION" },
                              ] as const
                            ).map((tm) => (
                              <button
                                key={tm.id}
                                type="button"
                                onClick={() => setTicketMode(tm.id)}
                                className="py-2 px-1 rounded-lg border font-bold cursor-pointer"
                                style={{
                                  borderColor:
                                    ticketMode === tm.id
                                      ? "var(--bbg-accent)"
                                      : "var(--bbg-border)",
                                  backgroundColor:
                                    ticketMode === tm.id
                                      ? "var(--bbg-accent)"
                                      : "var(--bbg-panel-solid)",
                                  color:
                                    ticketMode === tm.id
                                      ? "#05080F"
                                      : "var(--bbg-text)",
                                }}
                              >
                                {tm.label}
                              </button>
                            ))}
                          </div>

                          <div className="space-y-1.5 text-sm">
                            <div className="flex items-center justify-between">
                              <span style={{ color: "var(--bbg-muted)" }}>
                                จำนวนหน่วย ({currentSpec.unitLabel}):
                              </span>
                              <div className="flex items-center gap-1.5 font-mono-num">
                                {[1, 2, 5, 10].map((q) => (
                                  <button
                                    key={q}
                                    type="button"
                                    onClick={() => setOrderQty(q)}
                                    className="px-2 py-0.5 rounded border text-xs cursor-pointer"
                                    style={{ borderColor: "var(--bbg-border)" }}
                                  >
                                    {q}x
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOrderQty(
                                      Math.max(
                                        1,
                                        Number(
                                          (
                                            1000 / currentFeed.spotPrice
                                          ).toFixed(1)
                                        )
                                      )
                                    )
                                  }
                                  className="px-2 py-0.5 rounded border text-xs cursor-pointer"
                                  style={{
                                    borderColor: "var(--bbg-secondary)",
                                    color: "var(--bbg-secondary)",
                                  }}
                                >
                                  ~$1,000
                                </button>
                              </div>
                            </div>
                            <input
                              type="number"
                              min={0.1}
                              step={0.5}
                              value={orderQty}
                              onChange={(e) =>
                                setOrderQty(
                                  Math.max(0.1, Number(e.target.value) || 1)
                                )
                              }
                              className="w-full px-3.5 py-2 rounded-lg border font-mono-num font-bold text-base"
                              style={{
                                backgroundColor: "var(--bbg-panel-solid)",
                                borderColor: "var(--bbg-border)",
                              }}
                            />
                          </div>

                          {ticketMode === "STRATEGY" && (
                            <div className="space-y-3 text-sm">
                              <select
                                value={strategyTemplate}
                                onChange={(e) =>
                                  setStrategyTemplate(
                                    e.target.value as StrategyTemplateId
                                  )
                                }
                                className="w-full px-3 py-2.5 rounded-lg border font-bold cursor-pointer"
                                style={{
                                  backgroundColor: "var(--bbg-panel-solid)",
                                  borderColor: "var(--bbg-border)",
                                  color: "var(--bbg-text)",
                                }}
                              >
                                {Object.values(STRATEGY_GUIDELINES).map((g) => (
                                  <option key={g.id} value={g.id}>
                                    [{g.code}] {g.nameTh}
                                  </option>
                                ))}
                              </select>

                              <div
                                className="rounded-lg p-3 text-xs sm:text-sm space-y-1"
                                style={{
                                  backgroundColor: "var(--bbg-panel-solid)",
                                }}
                              >
                                <div
                                  className="font-bold"
                                  style={{ color: "var(--bbg-secondary)" }}
                                >
                                  {STRATEGY_GUIDELINES[strategyTemplate].badgeTh}
                                </div>
                                <p style={{ color: "var(--bbg-muted)" }}>
                                  {
                                    STRATEGY_GUIDELINES[strategyTemplate]
                                      .whenToUseTh
                                  }
                                </p>
                              </div>

                              <button
                                type="button"
                                disabled={!canTrade || isSubmitting}
                                onClick={() =>
                                  handleExecuteOrder({
                                    orderType: "STRATEGY_TEMPLATE",
                                    templateId: strategyTemplate,
                                    asset: selectedAsset,
                                    quantity: orderQty,
                                    daysToExpiry: optDte,
                                  })
                                }
                                className="w-full py-3 rounded-xl font-extrabold text-base cursor-pointer disabled:opacity-45 text-slate-950"
                                style={{ backgroundColor: "var(--bbg-accent)" }}
                              >
                                ⚡ Set Strategy [
                                {STRATEGY_GUIDELINES[strategyTemplate].code}] บน{" "}
                                {selectedAsset}
                              </button>
                            </div>
                          )}

                          {ticketMode === "SPOT" && (
                            <div className="space-y-3 text-sm">
                              <div className="grid grid-cols-2 gap-2 font-mono-num font-bold">
                                <button
                                  type="button"
                                  onClick={() => setSpotSide("BUY")}
                                  className="py-2 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      spotSide === "BUY"
                                        ? "var(--bbg-up)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-up)",
                                  }}
                                >
                                  BUY SPOT
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSpotSide("SELL")}
                                  className="py-2 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      spotSide === "SELL"
                                        ? "var(--bbg-down)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-down)",
                                  }}
                                >
                                  SELL SPOT
                                </button>
                              </div>
                              <div className="flex justify-between font-mono-num">
                                <span>มูลค่ารวม:</span>
                                <strong>
                                  $
                                  {(orderQty * currentFeed.spotPrice).toFixed(2)}{" "}
                                  USD
                                </strong>
                              </div>
                              <button
                                type="button"
                                disabled={!canTrade || isSubmitting}
                                onClick={() =>
                                  handleExecuteOrder({
                                    orderType: "SPOT",
                                    asset: selectedAsset,
                                    side: spotSide,
                                    quantity: orderQty,
                                  })
                                }
                                className="w-full py-3 rounded-xl font-extrabold text-base cursor-pointer disabled:opacity-45 text-slate-950"
                                style={{
                                  backgroundColor:
                                    spotSide === "BUY"
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                }}
                              >
                                {spotSide === "BUY" ? "ซื้อ (BUY)" : "ขาย (SELL)"}{" "}
                                SPOT {selectedAsset} ({orderQty} หน่วย)
                              </button>
                            </div>
                          )}

                          {ticketMode === "PERP" && (
                            <div className="space-y-3 text-sm">
                              <div className="grid grid-cols-2 gap-2 font-mono-num font-bold">
                                <button
                                  type="button"
                                  onClick={() => setPerpSide("LONG")}
                                  className="py-2 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      perpSide === "LONG"
                                        ? "var(--bbg-up)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-up)",
                                  }}
                                >
                                  LONG PERP
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPerpSide("SHORT")}
                                  className="py-2 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      perpSide === "SHORT"
                                        ? "var(--bbg-down)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-down)",
                                  }}
                                >
                                  SHORT PERP
                                </button>
                              </div>
                              <div>
                                <div className="flex justify-between font-mono-num mb-1">
                                  <span>เลเวอเรจ:</span>
                                  <strong style={{ color: "var(--bbg-accent)" }}>
                                    {perpLeverage}x
                                  </strong>
                                </div>
                                <input
                                  type="range"
                                  min={1}
                                  max={10}
                                  value={perpLeverage}
                                  onChange={(e) =>
                                    setPerpLeverage(Number(e.target.value))
                                  }
                                  className="w-full accent-amber-500 cursor-pointer"
                                />
                              </div>
                              <div className="font-mono-num text-xs space-y-1">
                                <div className="flex justify-between">
                                  <span>Margin ที่ใช้:</span>
                                  <strong>
                                    $
                                    {(
                                      (orderQty * currentFeed.spotPrice) /
                                      perpLeverage
                                    ).toFixed(2)}
                                  </strong>
                                </div>
                                <div className="flex justify-between">
                                  <span>จุดบังคับล้างพอร์ต (Liq):</span>
                                  <strong style={{ color: "var(--bbg-down)" }}>
                                    $
                                    {(perpSide === "LONG"
                                      ? currentFeed.spotPrice *
                                        (1 - 0.88 / perpLeverage)
                                      : currentFeed.spotPrice *
                                        (1 + 0.88 / perpLeverage)
                                    ).toFixed(2)}
                                  </strong>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!canTrade || isSubmitting}
                                onClick={() =>
                                  handleExecuteOrder({
                                    orderType: "PERP_OPEN",
                                    asset: selectedAsset,
                                    side: perpSide,
                                    quantity: orderQty,
                                    leverage: perpLeverage,
                                  })
                                }
                                className="w-full py-3 rounded-xl font-extrabold text-base cursor-pointer disabled:opacity-45 text-slate-950"
                                style={{
                                  backgroundColor:
                                    perpSide === "LONG"
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-down)",
                                }}
                              >
                                เปิด {perpSide} PERP {selectedAsset} (
                                {perpLeverage}x)
                              </button>
                            </div>
                          )}

                          {ticketMode === "OPTION" && selectedOptionQuote && (
                            <div className="space-y-3 text-sm">
                              <div className="grid grid-cols-2 gap-2 font-mono-num font-bold">
                                <button
                                  type="button"
                                  onClick={() => setOptRight("CALL")}
                                  className="py-1.5 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      optRight === "CALL"
                                        ? "var(--bbg-secondary)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-secondary)",
                                  }}
                                >
                                  CALL (สิทธิซื้อ)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOptRight("PUT")}
                                  className="py-1.5 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      optRight === "PUT"
                                        ? "var(--bbg-accent)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-accent)",
                                  }}
                                >
                                  PUT (สิทธิขาย/ประกัน)
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-2 font-mono-num font-bold">
                                <button
                                  type="button"
                                  onClick={() => setOptSide("LONG")}
                                  className="py-1.5 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      optSide === "LONG"
                                        ? "var(--bbg-up)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-up)",
                                  }}
                                >
                                  LONG (ซื้อ)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOptSide("SHORT")}
                                  className="py-1.5 rounded-lg border cursor-pointer"
                                  style={{
                                    borderColor:
                                      optSide === "SHORT"
                                        ? "var(--bbg-down)"
                                        : "var(--bbg-border)",
                                    color: "var(--bbg-down)",
                                  }}
                                >
                                  SHORT (ขายรับพรีเมียม)
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={clampedStrikeIdx}
                                  onChange={(e) =>
                                    setOptStrikeIdx(Number(e.target.value))
                                  }
                                  className="px-2.5 py-2 rounded-lg border font-mono-num"
                                  style={{
                                    backgroundColor: "var(--bbg-panel-solid)",
                                    borderColor: "var(--bbg-border)",
                                  }}
                                >
                                  {ticketOptionChain.strikes.map((st, idx) => (
                                    <option key={st} value={idx}>
                                      Strike ${st} (
                                      {
                                        ticketOptionChain.calls[idx]
                                          .moneynessLabel
                                      }
                                      )
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={optDte}
                                  onChange={(e) =>
                                    setOptDte(Number(e.target.value))
                                  }
                                  className="px-2.5 py-2 rounded-lg border font-mono-num"
                                  style={{
                                    backgroundColor: "var(--bbg-panel-solid)",
                                    borderColor: "var(--bbg-border)",
                                  }}
                                >
                                  <option value={5}>5 วัน</option>
                                  <option value={10}>10 วัน</option>
                                  <option value={20}>20 วัน</option>
                                </select>
                              </div>
                              <div className="flex justify-between font-mono-num">
                                <span>ค่าพรีเมียมรวม:</span>
                                <strong style={{ color: "var(--bbg-accent)" }}>
                                  $
                                  {(
                                    (optSide === "LONG"
                                      ? selectedOptionQuote.askPrice
                                      : selectedOptionQuote.bidPrice) * orderQty
                                  ).toFixed(2)}{" "}
                                  USD
                                </strong>
                              </div>
                              <button
                                type="button"
                                disabled={!canTrade || isSubmitting}
                                onClick={() =>
                                  handleExecuteOrder({
                                    orderType: "OPTION_OPEN",
                                    asset: selectedAsset,
                                    right: optRight,
                                    side: optSide,
                                    strike: selectedStrike,
                                    daysToExpiry: optDte,
                                    quantity: orderQty,
                                  })
                                }
                                className="w-full py-3 rounded-xl font-extrabold text-base cursor-pointer disabled:opacity-45 text-slate-950"
                                style={{
                                  backgroundColor:
                                    optSide === "LONG"
                                      ? "var(--bbg-up)"
                                      : "var(--bbg-accent)",
                                }}
                              >
                                {optSide === "LONG" ? "ซื้อ LONG" : "ขาย SHORT"}{" "}
                                {optRight} ${selectedStrike}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* --------------------------------------------------------- */}
                {/* WINDOW 2: OPTION LAB (VISUAL ASSET DECK + LIVE BS CHAIN)  */}
                {/* --------------------------------------------------------- */}
                {openWindow === "OPTION_LAB" && (
                  <OptionLabPanel
                    selectedAsset={selectedAsset}
                    onSelectAsset={setSelectedAsset}
                    market={session.market}
                    portfolio={session.portfolio}
                    currentDay={session.currentDay}
                    canTrade={canTrade}
                    isSubmitting={isSubmitting}
                    initialTemplate={strategyTemplate}
                    onExecuteOrder={handleExecuteOrder}
                  />
                )}

                {/* --------------------------------------------------------- */}
                {/* WINDOW 3: NEWS WIRE & MENTOR FORESIGHT WHISPERS           */}
                {/* --------------------------------------------------------- */}
                {openWindow === "NEWS_INTEL" && (
                  <div className="space-y-5">
                    {(session.story.activeWhispers?.length ?? 0) > 0 && (
                      <div
                        className="rounded-xl border-2 p-4 space-y-3"
                        style={{
                          backgroundColor: "var(--bbg-panel-alt)",
                          borderColor: "var(--bbg-accent)",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div
                            className="text-sm font-bold flex items-center gap-2"
                            style={{ color: "var(--bbg-accent)" }}
                          >
                            <Sparkles className="w-4 h-4" />
                            กระดานข่าวกระซิบ &amp; คำใบ้เหตุการณ์ล่วงหน้าจากพี่เลี้ยงวันนี้
                          </div>
                          <span
                            className="text-xs"
                            style={{ color: "var(--bbg-muted)" }}
                          >
                            กดปุ่มลบเล็กๆ ได้หากเปิดออเดอร์ตามไปแล้ว
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {session.story.activeWhispers.map((w, idx) => (
                            <div
                              key={w.id}
                              className="rounded-xl border-2 p-3.5 space-y-2.5"
                              style={{
                                backgroundColor: "var(--bbg-panel-solid)",
                                borderColor:
                                  MENTOR_PROFILES[w.mentor].accentColor,
                              }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="animate-new-blink px-2 py-0.2 rounded-full text-[10px] font-mono-num font-extrabold uppercase bg-rose-500 text-white">
                                      NEW{idx === 0 ? " • ล่าสุด" : ""}
                                    </span>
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
                                    className="font-bold text-sm"
                                    style={{
                                      color:
                                        MENTOR_PROFILES[w.mentor].accentColor,
                                    }}
                                  >
                                    {w.titleTh}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={isSubmitting}
                                  onClick={() => handleDismissWhisper(w.id)}
                                  title="ลบข้อความนี้ (กรณีทำออเดอร์แล้ว)"
                                  className="px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-400 disabled:opacity-40"
                                  style={{
                                    borderColor: "var(--bbg-border)",
                                    color: "var(--bbg-muted)",
                                  }}
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>ลบ</span>
                                </button>
                              </div>

                              <p className="text-sm leading-relaxed">
                                {w.messageTh}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAsset(w.targetAsset);
                                  setStrategyTemplate(w.recommendedStrategy);
                                  setOpenWindow("OPTION_LAB");
                                }}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer text-slate-950"
                                style={{
                                  backgroundColor:
                                    MENTOR_PROFILES[w.mentor].accentColor,
                                }}
                              >
                                ไปวางกลยุทธ์ {w.recommendedStrategy} บน{" "}
                                {w.targetAsset} →
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-mono-num">
                        <button
                          type="button"
                          onClick={() => setNewsFilterAsset("ALL")}
                          className="px-3 py-1.5 rounded-lg border font-bold cursor-pointer"
                          style={{
                            borderColor:
                              newsFilterAsset === "ALL"
                                ? "var(--bbg-accent)"
                                : "var(--bbg-border)",
                            color:
                              newsFilterAsset === "ALL"
                                ? "var(--bbg-accent)"
                                : "var(--bbg-muted)",
                          }}
                        >
                          ทั้งหมด (10 สินค้า)
                        </button>
                        {COMMODITY_ORDER.map((c) => {
                          const th = ASSET_VISUAL_COLORS[c];
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setNewsFilterAsset(c)}
                              className="px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer"
                              style={{
                                borderColor:
                                  newsFilterAsset === c
                                    ? th.hex
                                    : "var(--bbg-border)",
                                color:
                                  newsFilterAsset === c
                                    ? th.hex
                                    : "var(--bbg-muted)",
                              }}
                            >
                              {th.emoji} {c}
                            </button>
                          );
                        })}
                      </div>

                      {session.market.scheduledChains.length > 0 && (
                        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-purple-500/20 text-purple-300 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          มีเหตุการณ์ลูกโซ่รอปะทุในอีก 1–3 วันข้างหน้า:{" "}
                          {session.market.scheduledChains.length} เหตุการณ์!
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {filteredArchiveNews.map((n, idx) => (
                        <div
                          key={`${n.eventId}_${n.day}_${idx}`}
                          className="rounded-xl border p-4 space-y-2.5 text-sm"
                          style={{
                            backgroundColor: "var(--bbg-panel-alt)",
                            borderColor:
                              n.day === session.currentDay
                                ? "var(--bbg-accent)"
                                : "var(--bbg-border)",
                          }}
                        >
                          <div className="flex items-center justify-between font-mono-num text-xs">
                            <span
                              className="px-2 py-0.5 rounded font-bold"
                              style={{
                                backgroundColor: "var(--bbg-accent-soft)",
                                color: "var(--bbg-accent)",
                              }}
                            >
                              DAY {n.day} • {n.terminalCode}
                            </span>
                            <span
                              className="font-bold"
                              style={{
                                color: n.resolvedAtClose
                                  ? "var(--bbg-muted)"
                                  : "var(--bbg-up)",
                              }}
                            >
                              {n.resolvedAtClose
                                ? "สะท้อนราคาแล้ว"
                                : "● รอสะท้อนราคาปิดวันนี้!"}
                            </span>
                          </div>
                          <h3 className="font-bold text-base leading-snug">
                            {n.headlineTh}
                          </h3>
                          <p style={{ color: "var(--bbg-muted)" }}>
                            {n.summaryTh}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {n.directImpacts.map((imp) => {
                              const th = ASSET_VISUAL_COLORS[imp.asset];
                              return (
                                <span
                                  key={imp.asset}
                                  className="px-2.5 py-1 rounded-md border text-xs font-mono-num"
                                  style={{
                                    backgroundColor: th.bgSoft,
                                    borderColor: th.borderSoft,
                                  }}
                                >
                                  <strong style={{ color: th.hex }}>
                                    {th.emoji} {imp.asset}:
                                  </strong>{" "}
                                  {imp.rationaleTh}
                                </span>
                              );
                            })}
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span
                              className="text-xs"
                              style={{ color: "var(--bbg-secondary)" }}
                            >
                              💡 {n.educationalHintTh}
                            </span>
                            {n.directImpacts[0] && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAsset(n.directImpacts[0].asset);
                                  if (n.recommendedStrategyId) {
                                    setStrategyTemplate(
                                      n.recommendedStrategyId
                                    );
                                  }
                                  setOpenWindow("OPTION_LAB");
                                }}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer text-slate-950"
                                style={{ backgroundColor: "var(--bbg-accent)" }}
                              >
                                เทรด {n.directImpacts[0].asset} →
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* --------------------------------------------------------- */}
                {/* WINDOW 4: NEW INSTITUTIONAL HEDGE FUND PORTFOLIO & BOOK   */}
                {/* --------------------------------------------------------- */}
                {openWindow === "PORTFOLIO_VAULT" && (
                  <div className="space-y-5">
                    {session.phase === "COMPLETED" && (
                      <CampaignFinaleReport
                        session={session}
                        leaderboard={leaderboard}
                        onStartNewCampaign={(preset) =>
                          handleStartNewCampaign(preset)
                        }
                        isSubmitting={isSubmitting}
                      />
                    )}

                    <HedgeFundPortfolioBook
                      session={session}
                      canTrade={canTrade}
                      isSubmitting={isSubmitting}
                      onExecuteOrder={handleExecuteOrder}
                      onJumpToTradeAsset={(asset) => {
                        setSelectedAsset(asset);
                        setOpenWindow("OPTION_LAB");
                      }}
                    />
                  </div>
                )}

                {/* --------------------------------------------------------- */}
                {/* WINDOW 5: MENTOR LOUNGE & CAREER PROGRESSION              */}
                {/* --------------------------------------------------------- */}
                {openWindow === "MENTOR_LOUNGE" && (
                  <MentorCareerPanel
                    story={session.story}
                    currentDay={session.currentDay}
                    isSubmitting={isSubmitting}
                    focusedMentor={focusedMentor}
                    onTakeDailyAction={(actionId: DailyActionId) =>
                      handlePhaseAction({ type: "DAILY_ACTION", actionId })
                    }
                    onDismissWhisper={handleDismissWhisper}
                    onApplyWhisperStrategy={(
                      asset: CommodityCode,
                      strat: StrategyTemplateId
                    ) => {
                      setSelectedAsset(asset);
                      setStrategyTemplate(strat);
                      setOpenWindow("OPTION_LAB");
                    }}
                  />
                )}

                {/* --------------------------------------------------------- */}
                {/* WINDOW 6: STRATEGY GUIDELINE & GOLD $1,000 CLINIC         */}
                {/* --------------------------------------------------------- */}
                {openWindow === "STRATEGY_GUIDE" && (
                  <StrategyGuidePanel
                    market={session.market}
                    currentDay={session.currentDay}
                    canTrade={canTrade}
                    isSubmitting={isSubmitting}
                    onExecuteOrder={handleExecuteOrder}
                    onJumpToOptionLab={(asset) => {
                      setSelectedAsset(asset);
                      setOpenWindow("OPTION_LAB");
                    }}
                  />
                )}

                {/* --------------------------------------------------------- */}
                {/* WINDOW 7: GAME SYSTEM MENU                                */}
                {/* --------------------------------------------------------- */}
                {openWindow === "SYSTEM_MENU" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div
                      className="rounded-xl border p-5 space-y-4"
                      style={{
                        backgroundColor: "var(--bbg-panel-alt)",
                        borderColor: "var(--bbg-border)",
                      }}
                    >
                      <h3
                        className="font-bold text-lg flex items-center gap-2"
                        style={{ color: "var(--bbg-accent)" }}
                      >
                        <PlusCircle className="w-5 h-5" />
                        เริ่มเกมรอบใหม่ / เปลี่ยนโหมดการเล่น
                      </h3>

                      <div className="space-y-3 text-sm">
                        <div>
                          <label className="block mb-1 font-semibold">
                            ชื่อผู้จัดการกองทุน (Player Name):
                          </label>
                          <input
                            type="text"
                            value={newPlayerName}
                            onChange={(e) => setNewPlayerName(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-lg border"
                            style={{
                              backgroundColor: "var(--bbg-panel-solid)",
                              borderColor: "var(--bbg-border)",
                            }}
                          />
                        </div>
                        <div>
                          <label className="block mb-1 font-semibold">
                            ชื่อกองทุน Hedge Fund:
                          </label>
                          <input
                            type="text"
                            value={newFundName}
                            onChange={(e) => setNewFundName(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-lg border"
                            style={{
                              backgroundColor: "var(--bbg-panel-solid)",
                              borderColor: "var(--bbg-border)",
                            }}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 pt-2">
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() =>
                              handleStartNewCampaign("CLEAN_100K", "GUIDED_5D")
                            }
                            className="p-3.5 rounded-xl text-left space-y-1 cursor-pointer text-slate-950 font-bold"
                            style={{ backgroundColor: "#00E676" }}
                          >
                            <div>
                              🎓 เริ่มใหม่: โหมดสอนเล่นเข้มข้น 5 วันแรก ($100,000)
                            </div>
                            <div className="text-xs font-normal opacity-90">
                              มีโค้ชสแกนความน่าจะเป็นและแนะนำ Buy / Sell / Set Strategy / TP / SL ทุกขั้นตอน
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() =>
                              handleStartNewCampaign("CLEAN_100K", "FREE_PLAY")
                            }
                            className="p-3.5 rounded-xl text-left space-y-1 cursor-pointer text-slate-950 font-bold"
                            style={{ backgroundColor: "var(--bbg-accent)" }}
                          >
                            <div>🦅 เริ่มใหม่: โหมดเล่นเองอิสระ ($100,000)</div>
                            <div className="text-xs font-normal opacity-90">
                              บริหารพอร์ต 50 วันด้วยตัวเองอย่างอิสระเต็มรูปแบบ
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() =>
                              handleStartNewCampaign(
                                "GOLD_1000_DEMO",
                                "GUIDED_5D"
                              )
                            }
                            className="p-3.5 rounded-xl border-2 text-left space-y-1 cursor-pointer"
                            style={{
                              backgroundColor: "var(--bbg-panel-solid)",
                              borderColor: "var(--bbg-secondary)",
                            }}
                          >
                            <div
                              className="font-bold"
                              style={{ color: "var(--bbg-secondary)" }}
                            >
                              🪙 โหมดฝึกถือ GOLD $1,000 USD คู่โค้ชสอนเล่น
                            </div>
                            <div
                              className="text-xs"
                              style={{ color: "var(--bbg-muted)" }}
                            >
                              เริ่มพร้อม Spot GOLD $1,000 เพื่อฝึกผูก Protective Put / Collar ทันที!
                            </div>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div
                      className="rounded-xl border p-5 space-y-4"
                      style={{
                        backgroundColor: "var(--bbg-panel-alt)",
                        borderColor: "var(--bbg-border)",
                      }}
                    >
                      <h3
                        className="font-bold text-lg"
                        style={{ color: "var(--bbg-accent)" }}
                      >
                        ตั้งค่าระบบโค้ช & ธีมสีหน้าจอ
                      </h3>

                      <div
                        className="rounded-xl border p-3.5 flex items-center justify-between text-sm"
                        style={{
                          backgroundColor: "var(--bbg-panel-solid)",
                          borderColor: "var(--bbg-border)",
                        }}
                      >
                        <div>
                          <div className="font-bold">
                            Pop-up โค้ชอธิบายทุก Action การเทรด
                          </div>
                          <div
                            className="text-xs"
                            style={{ color: "var(--bbg-muted)" }}
                          >
                            แสดงคำอธิบาย Buy / Sell / Set Strategy / TP / SL หลังส่งคำสั่ง
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig({
                              guidedTutorialMode:
                                !session.terminalConfig.guidedTutorialMode,
                            })
                          }
                          className="px-3.5 py-1.5 rounded-lg border font-bold cursor-pointer"
                          style={{
                            borderColor: "#00E676",
                            color: session.terminalConfig.guidedTutorialMode
                              ? "#00E676"
                              : "var(--bbg-muted)",
                          }}
                        >
                          {session.terminalConfig.guidedTutorialMode
                            ? "เปิดอยู่ (ON)"
                            : "ปิด (OFF)"}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountModalTab(user ? "LOGIN" : "REGISTER");
                          setShowAccountSaveModal(true);
                        }}
                        className="w-full py-3 px-4 rounded-xl border-2 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition hover:brightness-115"
                        style={{
                          backgroundColor: "rgba(0, 230, 118, 0.12)",
                          borderColor: "#00E676",
                          color: "#00E676",
                        }}
                      >
                        <Cloud className="w-4 h-4" />
                        {user
                          ? `☁️ จัดการ Cloud Save Slots (@${user.displayName} • ${saves.length} ช่อง)`
                          : "🔐 สมัครบัญชี / เข้าสู่ระบบ (Username + Password) เพื่อ Save เกม"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenWindow(null);
                          setForceShowIntroGuide(true);
                        }}
                        className="w-full py-2.5 px-4 rounded-xl border text-sm font-bold cursor-pointer transition hover:brightness-110"
                        style={{
                          backgroundColor: "rgba(0, 212, 255, 0.1)",
                          borderColor: "rgba(0, 212, 255, 0.45)",
                          color: "var(--bbg-secondary)",
                        }}
                      >
                        📘 เปิดอ่าน Guide ระบบ Simulated &amp; การข้ามเวลา / สลับโหมด
                      </button>

                      <div className="space-y-2 text-sm">
                        <div className="font-semibold">
                          โทนสีหน้าต่าง Bloomberg Game HUD:
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {(
                            [
                              {
                                id: "BBG_AMBER",
                                label: "Bloomberg Classic Amber",
                              },
                              {
                                id: "QUANT_CYAN",
                                label: "Quant Midnight Cyan",
                              },
                              {
                                id: "MATRIX_GREEN",
                                label: "Phosphor Matrix Green",
                              },
                              {
                                id: "DAYLIGHT_CLEAN",
                                label: "Daylight Slate (โทนสว่าง)",
                              },
                            ] as const
                          ).map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => updateConfig({ theme: t.id })}
                              className="p-3 rounded-xl border text-left font-bold cursor-pointer"
                              style={{
                                backgroundColor: "var(--bbg-panel-solid)",
                                borderColor:
                                  session.terminalConfig.theme === t.id
                                    ? "var(--bbg-accent)"
                                    : "var(--bbg-border)",
                              }}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {session.phase !== "COMPLETED" && (
                        <div
                          className="pt-3 border-t space-y-2 text-sm"
                          style={{ borderColor: "var(--bbg-border)" }}
                        >
                          <div className="font-semibold">
                            เร่งเวลาจำลองพอร์ต (Time Warp):
                          </div>
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() =>
                              handlePhaseAction({
                                type: "FAST_FORWARD_DAYS",
                                days: 5,
                              })
                            }
                            className="w-full py-2.5 px-4 rounded-xl border-2 font-bold cursor-pointer"
                            style={{
                              borderColor: "var(--bbg-secondary)",
                              color: "var(--bbg-secondary)",
                            }}
                          >
                            ⏩ จำลองถือพอร์ตข้ามเวลา +5 วันทำการรวดเดียว
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* STARTUP MODE + SIMULATION DISCLAIMER, GUIDED COACH, & STORY MODALS    */}
      {/* ===================================================================== */}
      <StartupModeModal
        isOpen={showStartupModeModal}
        isSubmitting={isSubmitting}
        isLoggedIn={Boolean(user)}
        usernameLabel={user?.displayName}
        onSelectMode={handleSelectInitialPlayMode}
        onOpenLoginSave={() => {
          setAccountModalTab("LOGIN");
          setShowAccountSaveModal(true);
        }}
      />

      <AccountSaveModal
        isOpen={showAccountSaveModal}
        initialTab={accountModalTab}
        user={user}
        saves={saves}
        session={session}
        onClose={() => setShowAccountSaveModal(false)}
        onAuthAndSessionUpdate={(payload) => {
          setUser(payload.user);
          setSaves(payload.saves);
          if (payload.session) {
            setSession(payload.session);
            setNewPlayerName(payload.session.playerName);
            setNewFundName(payload.session.fundName);
            setForceShowIntroGuide(false);
          }
          if (payload.leaderboard) {
            setLeaderboard(payload.leaderboard);
          }
          showToast("OK", payload.messageTh);
        }}
      />

      <ActiveStoryModal
        activeSceneId={activeStorySceneToRender}
        isSubmitting={isSubmitting}
        onChoose={(sceneId: string, choiceId: string) =>
          handlePhaseAction({ type: "STORY_CHOICE", sceneId, choiceId })
        }
      />

      <GuidedTacticalBriefModal
        isOpen={showGuidedCoachModal}
        session={session}
        canTrade={canTrade}
        isSubmitting={isSubmitting}
        onClose={() => setShowGuidedCoachModal(false)}
        onExecuteOrder={handleExecuteOrder}
        onOpenAssetInLab={(asset) => {
          setSelectedAsset(asset);
          setOpenWindow("OPTION_LAB");
        }}
        onToggleGuidedMode={(enabled) =>
          updateConfig({ guidedTutorialMode: enabled })
        }
      />

      <ActionCoachDebriefModal
        debrief={actionDebrief}
        onClose={() => setActionDebrief(null)}
        onOpenOrderBook={() => setOpenWindow("PORTFOLIO_VAULT")}
      />

      <PostCloseSettlementModal
        session={session}
        isOpen={showPostCloseModal}
        onDismiss={() => setShowPostCloseModal(false)}
        onStartNextDay={() => handlePhaseAction({ type: "ADVANCE_PHASE" })}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
