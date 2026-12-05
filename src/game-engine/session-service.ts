import { db } from "@/db";
import {
  fundLeaderboard,
  gameSaveSlots,
  gameSessions,
  SAVE_SCHEMA_VERSION,
  tradeLogs,
} from "@/db/schema";
import {
  createInitialPortfolioState,
  executeTradeOrder,
  settlePortfolioAtMarketClose,
} from "@/trade-system/execution-engine";
import { calculateHedgeFundMetrics } from "@/trade-system/hedge-fund-metrics";
import {
  createInitialMarketState,
  dispatchNewsForPhase,
  resolveDailyMarketClose,
} from "@/trade-system/price-engine";
import { generateSmartPortfolioAdvice } from "@/trade-system/strategy-guidelines";
import {
  CommodityCode,
  MarketSystemState,
  PortfolioState,
  TradeOrderPayload,
} from "@/trade-system/types";
import { and, desc, eq, isNull } from "drizzle-orm";
import {
  createInitialStoryState,
  DAILY_ACTIONS,
  DailyActionId,
  evaluate50DayEnding,
  rollAffinityMentorWhispers,
  STORY_SCENES,
  StoryState,
} from "./story-system";

export type GamePhase =
  | "PRE_OPEN"
  | "MARKET_OPEN"
  | "POST_CLOSE"
  | "COMPLETED";

export interface TerminalConfig {
  theme: "BBG_AMBER" | "QUANT_CYAN" | "MATRIX_GREEN" | "DAYLIGHT_CLEAN";
  density: "COMFORTABLE" | "COMPACT";
  showSmartCoach: boolean;
  defaultAsset: CommodityCode;
  playModeSelected: boolean;
  guidedTutorialMode: boolean;
}

export const DEFAULT_TERMINAL_CONFIG: TerminalConfig = {
  theme: "BBG_AMBER",
  density: "COMFORTABLE",
  showSmartCoach: true,
  defaultAsset: "GOLD",
  playModeSelected: false,
  guidedTutorialMode: true,
};

export interface HydratedSessionPayload {
  id: string;
  userId: string | null;
  schemaVersion: number;
  saveSlotName: string;
  updatedAt: string;
  playerName: string;
  fundName: string;
  currentDay: number;
  maxDays: number;
  phase: GamePhase;
  cashUsd: number;
  initialCapital: number;
  highWaterMark: number;
  maxDrawdownPct: number;
  market: MarketSystemState;
  portfolio: PortfolioState;
  story: StoryState;
  terminalConfig: TerminalConfig;
  metrics: ReturnType<typeof calculateHedgeFundMetrics>;
  smartTips: ReturnType<typeof generateSmartPortfolioAdvice>;
  recentLogs: Array<{
    id: number;
    day: number;
    phase: string;
    instrumentType: string;
    asset: string;
    action: string;
    strategyTag: string;
    quantity: number;
    priceUsd: number;
    notionalUsd: number;
    realizedPnlUsd: number;
    notes: string;
  }>;
  endingEvaluation?: ReturnType<typeof evaluate50DayEnding>;
}

const MAX_CAMPAIGN_DAYS = 50;

function generateSessionId(): string {
  return `SES_${Date.now().toString(36).toUpperCase()}_${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

export async function hydrateSessionRow(
  row: typeof gameSessions.$inferSelect
): Promise<HydratedSessionPayload> {
  const market = row.marketStateJson as MarketSystemState;
  const portfolio = row.portfolioStateJson as PortfolioState;
  const rawStory = row.storyStateJson as StoryState;
  const story: StoryState = {
    ...rawStory,
    activeWhispers: rawStory.activeWhispers ?? [],
    whisperArchive: rawStory.whisperArchive ?? [],
  };
  const terminalConfig: TerminalConfig = {
    ...DEFAULT_TERMINAL_CONFIG,
    ...((row.terminalConfigJson as Partial<TerminalConfig>) || {}),
  };

  const metrics = calculateHedgeFundMetrics({
    cashUsd: row.cashUsd,
    initialCapital: row.initialCapital,
    highWaterMark: row.highWaterMark,
    recordedMaxDrawdownPct: row.maxDrawdownPct,
    currentDay: row.currentDay,
    market,
    portfolio,
  });

  const smartTips = generateSmartPortfolioAdvice({
    portfolio,
    market,
    currentDay: row.currentDay,
  });

  const logs = await db
    .select()
    .from(tradeLogs)
    .where(eq(tradeLogs.sessionId, row.id))
    .orderBy(desc(tradeLogs.id))
    .limit(40);

  const phase = row.phase as GamePhase;
  const endingEvaluation =
    phase === "COMPLETED"
      ? evaluate50DayEnding({
          totalReturnPct: metrics.totalReturnPct,
          maxDrawdownPct: metrics.maxDrawdownPct,
          sharpeRatio: metrics.sharpeRatio,
          story,
        })
      : undefined;

  return {
    id: row.id,
    userId: row.userId ?? null,
    schemaVersion: row.schemaVersion ?? SAVE_SCHEMA_VERSION,
    saveSlotName: row.saveSlotName ?? "AUTO-SAVE",
    updatedAt: row.updatedAt.toISOString(),
    playerName: row.playerName,
    fundName: row.fundName,
    currentDay: row.currentDay,
    maxDays: MAX_CAMPAIGN_DAYS,
    phase,
    cashUsd: row.cashUsd,
    initialCapital: row.initialCapital,
    highWaterMark: row.highWaterMark,
    maxDrawdownPct: row.maxDrawdownPct,
    market,
    portfolio,
    story,
    terminalConfig,
    metrics,
    smartTips,
    recentLogs: logs,
    endingEvaluation,
  };
}

export async function syncAutoSaveSlotForRow(
  row: typeof gameSessions.$inferSelect
): Promise<void> {
  if (!row.userId) return;
  try {
    const market = row.marketStateJson as MarketSystemState;
    const portfolio = row.portfolioStateJson as PortfolioState;
    const metrics = calculateHedgeFundMetrics({
      cashUsd: row.cashUsd,
      initialCapital: row.initialCapital,
      highWaterMark: row.highWaterMark,
      recordedMaxDrawdownPct: row.maxDrawdownPct,
      currentDay: row.currentDay,
      market,
      portfolio,
    });
    const openPositionsCount =
      (portfolio.spots?.length ?? 0) +
      (portfolio.perps?.length ?? 0) +
      (portfolio.options?.length ?? 0);

    const autoSlotId = `AUTO_${row.userId}`;
    const existing = await db
      .select({ id: gameSaveSlots.id })
      .from(gameSaveSlots)
      .where(eq(gameSaveSlots.id, autoSlotId))
      .limit(1);

    const payload = {
      userId: row.userId,
      slotLabel: "AUTO-SAVE (ล่าสุดอัตโนมัติ)",
      isAutoSave: true,
      schemaVersion: SAVE_SCHEMA_VERSION,
      playerName: row.playerName,
      fundName: row.fundName,
      currentDay: row.currentDay,
      phase: row.phase,
      cashUsd: row.cashUsd,
      initialCapital: row.initialCapital,
      highWaterMark: row.highWaterMark,
      navUsd: metrics.navUsd,
      totalReturnPct: metrics.totalReturnPct,
      maxDrawdownPct: metrics.maxDrawdownPct,
      sharpeRatio: metrics.sharpeRatio,
      openPositionsCount,
      marketStateJson: row.marketStateJson,
      portfolioStateJson: row.portfolioStateJson,
      storyStateJson: row.storyStateJson,
      terminalConfigJson: row.terminalConfigJson,
      savedAt: new Date(),
    };

    if (existing.length > 0) {
      await db
        .update(gameSaveSlots)
        .set(payload)
        .where(eq(gameSaveSlots.id, autoSlotId));
    } else {
      await db.insert(gameSaveSlots).values({
        id: autoSlotId,
        ...payload,
      });
    }
  } catch (err) {
    console.error("syncAutoSaveSlotForRow failed:", err);
  }
}

export async function createNewGameSession(params?: {
  userId?: string | null;
  playerName?: string;
  fundName?: string;
  starterPreset?: "CLEAN_100K" | "GOLD_1000_DEMO";
  playMode?: "GUIDED_5D" | "FREE_PLAY";
}): Promise<HydratedSessionPayload> {
  const id = generateSessionId();
  const initialCapital = 100000;
  const playerName = (params?.playerName || "TRADER-01").trim().slice(0, 32);
  const fundName = (params?.fundName || "ALPHA-9 QUANT FUND")
    .trim()
    .slice(0, 40);

  const market = createInitialMarketState();
  let portfolio = createInitialPortfolioState(initialCapital);
  let cashUsd = initialCapital;
  const story = createInitialStoryState();
  const starterLogs: Array<typeof tradeLogs.$inferInsert> = [];

  // Optional preset: Start holding 1 Unit of GOLD ($1,000 USD) so player can immediately practice hedging!
  if (params?.starterPreset === "GOLD_1000_DEMO") {
    const exec = executeTradeOrder({
      order: {
        orderType: "SPOT",
        asset: "GOLD",
        side: "BUY",
        quantity: 1,
        strategyTag: "STARTER_GOLD_1000",
      },
      cashUsd,
      portfolio,
      market,
      currentDay: 1,
    });
    if (exec.ok) {
      cashUsd = exec.cashUsd;
      portfolio = exec.portfolio;
      for (const l of exec.logs) {
        starterLogs.push({
          sessionId: id,
          day: 1,
          phase: "PRE_OPEN",
          instrumentType: l.instrumentType,
          asset: l.asset,
          action: l.action,
          strategyTag: l.strategyTag,
          quantity: l.quantity,
          priceUsd: l.priceUsd,
          notionalUsd: l.notionalUsd,
          realizedPnlUsd: l.realizedPnlUsd,
          notes: l.notes,
        });
      }
    }
  }

  const [inserted] = await db
    .insert(gameSessions)
    .values({
      id,
      userId: params?.userId ?? null,
      schemaVersion: SAVE_SCHEMA_VERSION,
      saveSlotName: "AUTO-SAVE",
      playerName,
      fundName,
      currentDay: 1,
      phase: "PRE_OPEN",
      cashUsd,
      initialCapital,
      highWaterMark: initialCapital,
      maxDrawdownPct: 0,
      marketStateJson: market,
      portfolioStateJson: portfolio,
      storyStateJson: story,
      terminalConfigJson: {
        ...DEFAULT_TERMINAL_CONFIG,
        playModeSelected: params?.playMode ? true : false,
        guidedTutorialMode: params?.playMode
          ? params.playMode === "GUIDED_5D"
          : true,
      },
    })
    .returning();

  if (starterLogs.length > 0) {
    await db.insert(tradeLogs).values(starterLogs);
  }

  if (inserted.userId) {
    await syncAutoSaveSlotForRow(inserted);
  }

  return hydrateSessionRow(inserted);
}

export async function getOrInitLatestSession(
  sessionId?: string | null,
  options?: { userId?: string | null; defaultPlayerName?: string }
): Promise<HydratedSessionPayload> {
  const userId = options?.userId ?? null;

  // 1. If authenticated user, strictly prioritize their own saved sessions
  if (userId) {
    if (sessionId) {
      const ownMatch = await db
        .select()
        .from(gameSessions)
        .where(
          and(eq(gameSessions.id, sessionId), eq(gameSessions.userId, userId))
        )
        .limit(1);
      if (ownMatch.length > 0) {
        return hydrateSessionRow(ownMatch[0]);
      }
    }

    const latestUserSession = await db
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.userId, userId))
      .orderBy(desc(gameSessions.updatedAt))
      .limit(1);

    if (latestUserSession.length > 0) {
      return hydrateSessionRow(latestUserSession[0]);
    }

    return createNewGameSession({
      userId,
      playerName: options?.defaultPlayerName || "TRADER-01",
    });
  }

  // 2. Guest player: read back ONLY the unowned (userId IS NULL) session that
  //    this visitor's own guest cookie points to. Never fall back to "the most
  //    recent guest session" — that would leak another guest's save across users.
  if (sessionId) {
    const found = await db
      .select()
      .from(gameSessions)
      .where(and(eq(gameSessions.id, sessionId), isNull(gameSessions.userId)))
      .limit(1);
    if (found.length > 0) {
      return hydrateSessionRow(found[0]);
    }
  }

  // No cookie (new visitor) or the cookie no longer maps to a session:
  // always start a fresh session owned by this visitor so saves never cross users.
  return createNewGameSession();
}

export async function getLeaderboardEntries() {
  return db
    .select()
    .from(fundLeaderboard)
    .orderBy(desc(fundLeaderboard.finalNavUsd))
    .limit(15);
}

export async function processSessionOrder(
  sessionId: string,
  order: TradeOrderPayload,
  currentUserId?: string | null
): Promise<{
  ok: boolean;
  status?: number;
  messageTh: string;
  session?: HydratedSessionPayload;
}> {
  const rows = await db
    .select()
    .from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
    .limit(1);

  if (rows.length === 0) {
    return { ok: false, status: 404, messageTh: "ไม่พบเซสชันเกม" };
  }

  const row = rows[0];
  if (row.userId && row.userId !== currentUserId) {
    return {
      ok: false,
      status: 403,
      messageTh: "คุณไม่มีสิทธิ์เข้าถึงพอร์ตของบัญชีอื่น กรุณาเข้าสู่ระบบด้วยบัญชีเจ้าของเซฟ",
    };
  }
  if (row.phase === "COMPLETED") {
    return {
      ok: false,
      messageTh: "แคมเปญ 50 วันสิ้นสุดลงแล้ว กรุณาเริ่มแคมเปญใหม่เพื่อซื้อขายต่อ",
    };
  }
  if (row.phase === "POST_CLOSE") {
    return {
      ok: false,
      messageTh:
        "ตลาดปิดทำการแล้ว (POST-CLOSE) กรุณากด 'เริ่มวันถัดไป' เพื่อส่งคำสั่งในรอบใหม่",
    };
  }

  const market = row.marketStateJson as MarketSystemState;
  const portfolio = row.portfolioStateJson as PortfolioState;
  const story = row.storyStateJson as StoryState;

  // Rinrada CRO discipline & affinity reduces execution fees up to 40%
  const feeDiscountRatio = Math.min(0.4, (story.riskDiscipline / 100) * 0.4);

  const exec = executeTradeOrder({
    order,
    cashUsd: row.cashUsd,
    portfolio,
    market,
    currentDay: row.currentDay,
    feeDiscountRatio,
  });

  if (!exec.ok) {
    return {
      ok: false,
      messageTh: exec.error || "ไม่สามารถส่งคำสั่งซื้อขายได้",
    };
  }

  if (exec.logs.length > 0) {
    await db.insert(tradeLogs).values(
      exec.logs.map((l) => ({
        sessionId: row.id,
        day: row.currentDay,
        phase: row.phase,
        instrumentType: l.instrumentType,
        asset: l.asset,
        action: l.action,
        strategyTag: l.strategyTag,
        quantity: l.quantity,
        priceUsd: l.priceUsd,
        notionalUsd: l.notionalUsd,
        realizedPnlUsd: l.realizedPnlUsd,
        notes: l.notes,
      }))
    );
  }

  const [updated] = await db
    .update(gameSessions)
    .set({
      cashUsd: exec.cashUsd,
      portfolioStateJson: exec.portfolio,
      updatedAt: new Date(),
    })
    .where(eq(gameSessions.id, row.id))
    .returning();

  if (updated.userId) {
    await syncAutoSaveSlotForRow(updated);
  }

  return {
    ok: true,
    messageTh: exec.summaryMessageTh,
    session: await hydrateSessionRow(updated),
  };
}

export async function advanceSessionPhaseOrAction(
  sessionId: string,
  payload:
    | { type: "ADVANCE_PHASE" }
    | { type: "FAST_FORWARD_DAYS"; days: number }
    | { type: "DAILY_ACTION"; actionId: DailyActionId }
    | { type: "STORY_CHOICE"; sceneId: string; choiceId: string }
    | { type: "UPDATE_CONFIG"; config: Partial<TerminalConfig> }
    | { type: "DISMISS_WHISPER"; whisperId: string },
  currentUserId?: string | null
): Promise<{
  ok: boolean;
  status?: number;
  messageTh: string;
  session?: HydratedSessionPayload;
}> {
  const rows = await db
    .select()
    .from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
    .limit(1);

  if (rows.length === 0) {
    return { ok: false, status: 404, messageTh: "ไม่พบเซสชันเกม" };
  }

  const row = rows[0];
  if (row.userId && row.userId !== currentUserId) {
    return {
      ok: false,
      status: 403,
      messageTh: "คุณไม่มีสิทธิ์แก้ไขเซฟของบัญชีอื่น กรุณาเข้าสู่ระบบด้วยบัญชีเจ้าของเซฟ",
    };
  }
  let currentDay = row.currentDay;
  let phase = row.phase as GamePhase;
  let cashUsd = row.cashUsd;
  let highWaterMark = row.highWaterMark;
  let maxDrawdownPct = row.maxDrawdownPct;
  let market = row.marketStateJson as MarketSystemState;
  let portfolio = row.portfolioStateJson as PortfolioState;
  const rawStory = row.storyStateJson as StoryState;
  const story: StoryState = {
    ...rawStory,
    affinities: { ...rawStory.affinities },
    completedSceneIds: [...(rawStory.completedSceneIds ?? [])],
    activeWhispers: [...(rawStory.activeWhispers ?? [])],
    whisperArchive: [...(rawStory.whisperArchive ?? [])],
    journalLogs: [...(rawStory.journalLogs ?? [])],
  };
  let terminalConfig: TerminalConfig = {
    ...DEFAULT_TERMINAL_CONFIG,
    ...((row.terminalConfigJson as Partial<TerminalConfig>) || {}),
  };

  // ---------------------------------------------------------------------------
  // A. UPDATE BLOOMBERG TERMINAL CONFIG
  // ---------------------------------------------------------------------------
  if (payload.type === "UPDATE_CONFIG") {
    terminalConfig = { ...terminalConfig, ...payload.config };
    const [updated] = await db
      .update(gameSessions)
      .set({
        terminalConfigJson: terminalConfig,
        updatedAt: new Date(),
      })
      .where(eq(gameSessions.id, row.id))
      .returning();
    return {
      ok: true,
      messageTh: "บันทึกการตั้งค่าหน้าจอเทอร์มินัลแล้ว",
      session: await hydrateSessionRow(updated),
    };
  }

  // ---------------------------------------------------------------------------
  // A2. DISMISS / DELETE A MENTOR WHISPER MESSAGE
  // ---------------------------------------------------------------------------
  if (payload.type === "DISMISS_WHISPER") {
    story.activeWhispers = story.activeWhispers.filter(
      (w) => w.id !== payload.whisperId
    );
    story.whisperArchive = story.whisperArchive.filter(
      (w) => w.id !== payload.whisperId
    );
    const [updated] = await db
      .update(gameSessions)
      .set({
        storyStateJson: story,
        updatedAt: new Date(),
      })
      .where(eq(gameSessions.id, row.id))
      .returning();
    return {
      ok: true,
      messageTh: "ลบข้อความข่าวกระซิบออกจากกระดานเรียบร้อย",
      session: await hydrateSessionRow(updated),
    };
  }

  // ---------------------------------------------------------------------------
  // B. MENTOR STORY DIALOGUE CHOICE
  // ---------------------------------------------------------------------------
  if (payload.type === "STORY_CHOICE") {
    const scene = STORY_SCENES.find((s) => s.id === payload.sceneId);
    const choice = scene?.choices.find((c) => c.id === payload.choiceId);
    if (!scene || !choice) {
      return { ok: false, messageTh: "ไม่พบตัวเลือกเนื้อเรื่อง" };
    }

    if (!story.completedSceneIds.includes(scene.id)) {
      story.completedSceneIds.push(scene.id);
      story.quantSkill += choice.statDeltas.quantSkill ?? 0;
      story.macroInsight += choice.statDeltas.macroInsight ?? 0;
      story.riskDiscipline += choice.statDeltas.riskDiscipline ?? 0;
      story.reputation += choice.statDeltas.reputation ?? 0;
      story.stamina = Math.max(
        10,
        Math.min(100, story.stamina + (choice.statDeltas.stamina ?? 0))
      );
      if (choice.affinityDelta) {
        story.affinities[choice.affinityDelta.mentor] +=
          choice.affinityDelta.points;
      }
      story.journalLogs.unshift({
        day: currentDay,
        titleTh: scene.titleTh,
        detailTh: choice.responseTh,
      });
    }
    story.activeSceneId = null;

    const [updated] = await db
      .update(gameSessions)
      .set({
        storyStateJson: story,
        updatedAt: new Date(),
      })
      .where(eq(gameSessions.id, row.id))
      .returning();

    if (updated.userId) await syncAutoSaveSlotForRow(updated);

    return {
      ok: true,
      messageTh: choice.responseTh,
      session: await hydrateSessionRow(updated),
    };
  }

  // ---------------------------------------------------------------------------
  // C. CAREER MENTOR DAILY SCHEDULE ACTION
  // ---------------------------------------------------------------------------
  if (payload.type === "DAILY_ACTION") {
    if (story.dailyActionTakenDay === currentDay) {
      return {
        ok: false,
        messageTh: "วันนี้คุณเลือกกิจกรรมพัฒนาตนเองประจำวันไปแล้ว",
      };
    }

    const action = DAILY_ACTIONS.find((a) => a.id === payload.actionId);
    if (!action) {
      return { ok: false, messageTh: "ไม่พบกิจกรรมที่เลือก" };
    }

    if (action.staminaDelta < 0 && story.stamina < Math.abs(action.staminaDelta)) {
      return {
        ok: false,
        messageTh:
          "ค่า Stamina ต่ำเกินไป! กรุณาเลือก 'พักสมองฟื้นฟูสมาธิ' เพื่อเติมพลังก่อน",
      };
    }

    story.dailyActionTakenDay = currentDay;
    story.stamina = Math.max(
      5,
      Math.min(100, story.stamina + action.staminaDelta)
    );
    story.quantSkill += action.statDeltas.quantSkill ?? 0;
    story.macroInsight += action.statDeltas.macroInsight ?? 0;
    story.riskDiscipline += action.statDeltas.riskDiscipline ?? 0;
    story.reputation += action.statDeltas.reputation ?? 0;
    if (action.affinityDelta) {
      story.affinities[action.affinityDelta.mentor] +=
        action.affinityDelta.points;
    }
    let bonusWhisperText = "";
    if (action.mentor) {
      const whisperRoll = rollAffinityMentorWhispers({
        day: currentDay,
        story,
        market,
        portfolio,
        focusedMentor: action.mentor,
      });
      market = whisperRoll.updatedMarket;
      if (whisperRoll.newWhispers.length > 0) {
        story.activeWhispers = [
          ...whisperRoll.newWhispers,
          ...story.activeWhispers,
        ].slice(0, 4);
        story.whisperArchive = [
          ...whisperRoll.newWhispers,
          ...story.whisperArchive,
        ].slice(0, 40);
        bonusWhisperText = ` • ✨ ได้รับคำใบ้พิเศษจากพี่เลี้ยง!`;
      }
    }

    story.journalLogs.unshift({
      day: currentDay,
      titleTh: `กิจกรรม Day ${currentDay}: ${action.titleTh}`,
      detailTh: `${action.effectSummaryTh}${bonusWhisperText}`,
    });
    story.journalLogs = story.journalLogs.slice(0, 40);

    const [updated] = await db
      .update(gameSessions)
      .set({
        marketStateJson: market,
        storyStateJson: story,
        updatedAt: new Date(),
      })
      .where(eq(gameSessions.id, row.id))
      .returning();

    if (updated.userId) await syncAutoSaveSlotForRow(updated);

    return {
      ok: true,
      messageTh: `ทำกิจกรรม "${action.titleTh}" สำเร็จ (${action.effectSummaryTh})${bonusWhisperText}`,
      session: await hydrateSessionRow(updated),
    };
  }

  // ---------------------------------------------------------------------------
  // D. MULTI-DAY FAST SIMULATE (Hold Portfolio across N Days up to Day 50)
  // ---------------------------------------------------------------------------
  if (payload.type === "FAST_FORWARD_DAYS") {
    if (phase === "COMPLETED") {
      return { ok: false, messageTh: "แคมเปญสิ้นสุดแล้ว" };
    }
    const steps = Math.max(1, Math.min(10, Math.round(payload.days)));
    const allLogs: Array<typeof tradeLogs.$inferInsert> = [];

    for (let i = 0; i < steps; i++) {
      if ((phase as string) === "COMPLETED") break;

      if (phase === "PRE_OPEN") {
        market = dispatchNewsForPhase(market, currentDay, "MARKET_OPEN", 1);
        phase = "MARKET_OPEN";
      }

      if (phase === "MARKET_OPEN") {
        const marketBefore = market;
        const { nextMarketState, assetMoves } = resolveDailyMarketClose(
          marketBefore,
          currentDay
        );
        const settled = settlePortfolioAtMarketClose({
          day: currentDay,
          cashUsd,
          initialCapital: row.initialCapital,
          highWaterMark,
          maxDrawdownPct,
          marketBefore,
          marketAfter: nextMarketState,
          assetMoves,
          portfolio,
        });

        cashUsd = settled.cashUsd;
        highWaterMark = settled.highWaterMark;
        maxDrawdownPct = settled.maxDrawdownPct;
        portfolio = settled.portfolio;
        market = {
          ...nextMarketState,
          lastSettlementSummary: settled.settlementSummary,
        };

        for (const l of settled.settlementLogs) {
          allLogs.push({
            sessionId: row.id,
            day: currentDay,
            phase: "POST_CLOSE",
            instrumentType: l.instrumentType,
            asset: l.asset,
            action: l.action,
            strategyTag: l.strategyTag,
            quantity: l.quantity,
            priceUsd: l.priceUsd,
            notionalUsd: l.notionalUsd,
            realizedPnlUsd: l.realizedPnlUsd,
            notes: l.notes,
          });
        }
        phase = "POST_CLOSE";
      }

      if (phase === "POST_CLOSE") {
        if (currentDay >= MAX_CAMPAIGN_DAYS) {
          phase = "COMPLETED";
          break;
        } else if (i < steps - 1) {
          // Move into next day if continuing loop
          currentDay += 1;
          phase = "PRE_OPEN";
          story.stamina = Math.min(100, story.stamina + 6);
          market = {
            ...market,
            activeNewsToday: [],
          };
          market = dispatchNewsForPhase(market, currentDay, "PRE_OPEN", 2);
        }
      }
    }

    if (allLogs.length > 0) {
      await db.insert(tradeLogs).values(allLogs);
    }

    // Check if campaign just completed on Day 50
    if (phase === "COMPLETED") {
      await recordCampaignLeaderboardIfCompleted({
        sessionId: row.id,
        playerName: row.playerName,
        fundName: row.fundName,
        cashUsd,
        initialCapital: row.initialCapital,
        highWaterMark,
        maxDrawdownPct,
        market,
        portfolio,
        story,
      });
    }

    const [updated] = await db
      .update(gameSessions)
      .set({
        currentDay,
        phase,
        cashUsd,
        highWaterMark,
        maxDrawdownPct,
        marketStateJson: market,
        portfolioStateJson: portfolio,
        storyStateJson: story,
        updatedAt: new Date(),
      })
      .where(eq(gameSessions.id, row.id))
      .returning();

    if (updated.userId) await syncAutoSaveSlotForRow(updated);

    return {
      ok: true,
      messageTh:
        phase === "COMPLETED"
          ? "ครบรอบการบริหารพอร์ต 50 วันเรียบร้อย! สรุปผลการดำเนินงานระดับ Hedge Fund"
          : `จำลองการปิดตลาดถึง Day ${currentDay} เรียบร้อย`,
      session: await hydrateSessionRow(updated),
    };
  }

  // ---------------------------------------------------------------------------
  // E. STANDARD 3-PHASE DAILY PROGRESSION
  //    PRE_OPEN -> MARKET_OPEN -> POST_CLOSE -> (Day+1 PRE_OPEN or COMPLETED)
  // ---------------------------------------------------------------------------
  if (payload.type === "ADVANCE_PHASE") {
    if (phase === "COMPLETED") {
      return { ok: false, messageTh: "แคมเปญครบ 50 วันแล้ว" };
    }

    let statusMsg = "";

    if (phase === "PRE_OPEN") {
      // Ring the opening bell! Dispatch 1 intraday flash news headline
      market = dispatchNewsForPhase(market, currentDay, "MARKET_OPEN", 1);
      phase = "MARKET_OPEN";
      statusMsg = `เข้าสู่ช่วง [ตลาดเปิดทำการ MARKET OPEN] ของวันที่ ${currentDay}/50 — ส่งคำสั่ง Spot, Perp หรือ Option ตามข่าวได้เลย!`;
    } else if (phase === "MARKET_OPEN") {
      // Closing bell! Trade System resolves news shocks + prices + settles options/perps
      const marketBefore = market;
      const { nextMarketState, assetMoves } = resolveDailyMarketClose(
        marketBefore,
        currentDay
      );

      const settled = settlePortfolioAtMarketClose({
        day: currentDay,
        cashUsd,
        initialCapital: row.initialCapital,
        highWaterMark,
        maxDrawdownPct,
        marketBefore,
        marketAfter: nextMarketState,
        assetMoves,
        portfolio,
      });

      cashUsd = settled.cashUsd;
      highWaterMark = settled.highWaterMark;
      maxDrawdownPct = settled.maxDrawdownPct;
      portfolio = settled.portfolio;
      market = {
        ...nextMarketState,
        lastSettlementSummary: settled.settlementSummary,
      };

      if (settled.settlementLogs.length > 0) {
        await db.insert(tradeLogs).values(
          settled.settlementLogs.map((l) => ({
            sessionId: row.id,
            day: currentDay,
            phase: "POST_CLOSE",
            instrumentType: l.instrumentType,
            asset: l.asset,
            action: l.action,
            strategyTag: l.strategyTag,
            quantity: l.quantity,
            priceUsd: l.priceUsd,
            notionalUsd: l.notionalUsd,
            realizedPnlUsd: l.realizedPnlUsd,
            notes: l.notes,
          }))
        );
      }

      if (currentDay >= MAX_CAMPAIGN_DAYS) {
        phase = "COMPLETED";
        await recordCampaignLeaderboardIfCompleted({
          sessionId: row.id,
          playerName: row.playerName,
          fundName: row.fundName,
          cashUsd,
          initialCapital: row.initialCapital,
          highWaterMark,
          maxDrawdownPct,
          market,
          portfolio,
          story,
        });
        statusMsg =
          "ปิดตลาดวันสุดท้าย (Day 50/50)! สรุปผลประกอบการกองทุน Hedge Fund ของคุณ";
      } else {
        phase = "POST_CLOSE";
        statusMsg = `ปิดตลาด Day ${currentDay} เรียบร้อย — สรุปผล P&L ประจำวัน (${
          settled.settlementSummary.dailyPnlUsd >= 0 ? "+" : ""
        }$${settled.settlementSummary.dailyPnlUsd.toFixed(2)})`;
      }
    } else if (phase === "POST_CLOSE") {
      if (currentDay >= MAX_CAMPAIGN_DAYS) {
        phase = "COMPLETED";
        statusMsg = "สิ้นสุดแคมเปญ 50 วัน";
      } else {
        currentDay += 1;
        phase = "PRE_OPEN";
        // Natural overnight sleep restores +6 Stamina
        story.stamina = Math.min(100, story.stamina + 6);

        // Check if a milestone Mentor Career Story Scene triggers on this new day
        const dueScene = STORY_SCENES.find(
          (sc) =>
            sc.triggerDay === currentDay &&
            !story.completedSceneIds.includes(sc.id)
        );
        if (dueScene) {
          story.activeSceneId = dueScene.id;
        }

        // Clear yesterday's active banner and dispatch 2 morning headlines (including chained & pre-whispered events!)
        market = {
          ...market,
          activeNewsToday: [],
        };
        market = dispatchNewsForPhase(market, currentDay, "PRE_OPEN", 2);

        // Roll Affinity-based Mentor Foresight Whispers for the new day!
        const morningWhisperRoll = rollAffinityMentorWhispers({
          day: currentDay,
          story,
          market,
          portfolio,
        });
        market = morningWhisperRoll.updatedMarket;
        story.activeWhispers = morningWhisperRoll.newWhispers;
        if (morningWhisperRoll.newWhispers.length > 0) {
          story.whisperArchive = [
            ...morningWhisperRoll.newWhispers,
            ...story.whisperArchive,
          ].slice(0, 40);
        }

        const whisperNotice =
          morningWhisperRoll.newWhispers.length > 0
            ? ` (✨ พี่เลี้ยงส่งคำใบ้ลับ ${morningWhisperRoll.newWhispers.length} เรื่อง!)`
            : "";
        statusMsg = `อรุณสวัสดิ์ Day ${currentDay}/50 [ก่อนตลาดเปิด PRE-OPEN] — ข่าวเช้ารอบใหม่มาแล้ว!${whisperNotice}`;
      }
    }

    const [updated] = await db
      .update(gameSessions)
      .set({
        currentDay,
        phase,
        cashUsd,
        highWaterMark,
        maxDrawdownPct,
        marketStateJson: market,
        portfolioStateJson: portfolio,
        storyStateJson: story,
        updatedAt: new Date(),
      })
      .where(eq(gameSessions.id, row.id))
      .returning();

    if (updated.userId) await syncAutoSaveSlotForRow(updated);

    return {
      ok: true,
      messageTh: statusMsg,
      session: await hydrateSessionRow(updated),
    };
  }

  return { ok: false, messageTh: "ไม่รองรับคำสั่งนี้" };
}

async function recordCampaignLeaderboardIfCompleted(params: {
  sessionId: string;
  playerName: string;
  fundName: string;
  cashUsd: number;
  initialCapital: number;
  highWaterMark: number;
  maxDrawdownPct: number;
  market: MarketSystemState;
  portfolio: PortfolioState;
  story: StoryState;
}) {
  const existing = await db
    .select()
    .from(fundLeaderboard)
    .where(eq(fundLeaderboard.sessionId, params.sessionId))
    .limit(1);

  if (existing.length > 0) return;

  const metrics = calculateHedgeFundMetrics({
    cashUsd: params.cashUsd,
    initialCapital: params.initialCapital,
    highWaterMark: params.highWaterMark,
    recordedMaxDrawdownPct: params.maxDrawdownPct,
    currentDay: MAX_CAMPAIGN_DAYS,
    market: params.market,
    portfolio: params.portfolio,
  });

  const ending = evaluate50DayEnding({
    totalReturnPct: metrics.totalReturnPct,
    maxDrawdownPct: metrics.maxDrawdownPct,
    sharpeRatio: metrics.sharpeRatio,
    story: params.story,
  });

  await db.insert(fundLeaderboard).values({
    sessionId: params.sessionId,
    playerName: params.playerName,
    fundName: params.fundName,
    finalNavUsd: metrics.navUsd,
    totalReturnPct: metrics.totalReturnPct,
    maxDrawdownPct: metrics.maxDrawdownPct,
    sharpeRatio: metrics.sharpeRatio,
    endingRank: ending.rank,
    completedDays: MAX_CAMPAIGN_DAYS,
  });
}
