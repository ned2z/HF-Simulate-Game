import { db } from "@/db";
import {
  gameSaveSlots,
  gameSessions,
  SAVE_SCHEMA_VERSION,
} from "@/db/schema";
import { calculateHedgeFundMetrics } from "@/trade-system/hedge-fund-metrics";
import { MarketSystemState, PortfolioState } from "@/trade-system/types";
import crypto from "crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import {
  DEFAULT_TERMINAL_CONFIG,
  HydratedSessionPayload,
  hydrateSessionRow,
  syncAutoSaveSlotForRow,
  TerminalConfig,
} from "./session-service";
import { StoryState } from "./story-system";

const MAX_MANUAL_SLOTS_PER_USER = 10;

export interface SaveSlotSummary {
  id: string;
  slotLabel: string;
  isAutoSave: boolean;
  schemaVersion: number;
  playerName: string;
  fundName: string;
  currentDay: number;
  phase: string;
  cashUsd: number;
  navUsd: number;
  totalReturnPct: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  openPositionsCount: number;
  savedAt: string;
}

export interface PortableSaveBackupFile {
  format: "ALPHA9_SAVE_BACKUP";
  schemaVersion: number;
  exportedAt: string;
  slotLabel: string;
  playerName: string;
  fundName: string;
  currentDay: number;
  phase: string;
  cashUsd: number;
  initialCapital: number;
  highWaterMark: number;
  maxDrawdownPct: number;
  marketStateJson: MarketSystemState;
  portfolioStateJson: PortfolioState;
  storyStateJson: StoryState;
  terminalConfigJson: TerminalConfig;
}

function generateSaveSlotId(): string {
  return `SAV_${Date.now().toString(36).toUpperCase()}_${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

function generateNewSessionId(): string {
  return `SES_${Date.now().toString(36).toUpperCase()}_${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}

export async function listUserSaveSlots(
  userId: string
): Promise<SaveSlotSummary[]> {
  const rows = await db
    .select({
      id: gameSaveSlots.id,
      slotLabel: gameSaveSlots.slotLabel,
      isAutoSave: gameSaveSlots.isAutoSave,
      schemaVersion: gameSaveSlots.schemaVersion,
      playerName: gameSaveSlots.playerName,
      fundName: gameSaveSlots.fundName,
      currentDay: gameSaveSlots.currentDay,
      phase: gameSaveSlots.phase,
      cashUsd: gameSaveSlots.cashUsd,
      navUsd: gameSaveSlots.navUsd,
      totalReturnPct: gameSaveSlots.totalReturnPct,
      maxDrawdownPct: gameSaveSlots.maxDrawdownPct,
      sharpeRatio: gameSaveSlots.sharpeRatio,
      openPositionsCount: gameSaveSlots.openPositionsCount,
      savedAt: gameSaveSlots.savedAt,
    })
    .from(gameSaveSlots)
    .where(eq(gameSaveSlots.userId, userId))
    .orderBy(desc(gameSaveSlots.isAutoSave), desc(gameSaveSlots.savedAt));

  return rows.map((r) => ({
    ...r,
    savedAt: r.savedAt.toISOString(),
  }));
}

/**
 * Attaches an unowned guest game session to an authenticated user account
 * and immediately creates/updates their AUTO-SAVE snapshot.
 */
export async function claimGuestSessionForUser(params: {
  guestSessionId: string;
  userId: string;
  displayName: string;
}): Promise<HydratedSessionPayload | null> {
  const found = await db
    .select()
    .from(gameSessions)
    .where(
      and(
        eq(gameSessions.id, params.guestSessionId),
        isNull(gameSessions.userId)
      )
    )
    .limit(1);

  if (found.length === 0) return null;

  const row = found[0];
  const nextPlayerName =
    row.playerName === "TRADER-01" ? params.displayName : row.playerName;

  const [claimed] = await db
    .update(gameSessions)
    .set({
      userId: params.userId,
      playerName: nextPlayerName,
      updatedAt: new Date(),
    })
    .where(eq(gameSessions.id, row.id))
    .returning();

  await syncAutoSaveSlotForRow(claimed);
  return hydrateSessionRow(claimed);
}

/**
 * Creates a new named cloud save slot OR overwrites an existing slot owned by the user.
 */
export async function saveSessionToCloudSlot(params: {
  userId: string;
  sessionId: string;
  slotLabel?: string;
  overwriteSlotId?: string;
}): Promise<
  | { ok: true; slot: SaveSlotSummary; messageTh: string }
  | { ok: false; messageTh: string; status: number }
> {
  const rows = await db
    .select()
    .from(gameSessions)
    .where(eq(gameSessions.id, params.sessionId))
    .limit(1);

  if (rows.length === 0) {
    return { ok: false, messageTh: "ไม่พบพอร์ตเกมที่กำลังเล่นอยู่", status: 404 };
  }

  let row = rows[0];
  if (row.userId && row.userId !== params.userId) {
    return {
      ok: false,
      messageTh: "ไม่สามารถบันทึกพอร์ตของบัญชีอื่นได้",
      status: 403,
    };
  }

  // If still an unowned guest row, automatically claim it for this logged-in user
  if (!row.userId) {
    const [claimed] = await db
      .update(gameSessions)
      .set({ userId: params.userId, updatedAt: new Date() })
      .where(eq(gameSessions.id, row.id))
      .returning();
    row = claimed;
  }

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

  // Always refresh AUTO-SAVE too
  await syncAutoSaveSlotForRow(row);

  const defaultLabel = `Day ${row.currentDay} (${row.phase}) • $${Math.round(
    metrics.navUsd
  ).toLocaleString()}`;
  const cleanLabel = (params.slotLabel || defaultLabel).trim().slice(0, 48);

  const snapshotData = {
    userId: params.userId,
    slotLabel: cleanLabel || defaultLabel,
    isAutoSave: false,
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

  if (params.overwriteSlotId) {
    const existing = await db
      .select()
      .from(gameSaveSlots)
      .where(
        and(
          eq(gameSaveSlots.id, params.overwriteSlotId),
          eq(gameSaveSlots.userId, params.userId)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      return { ok: false, messageTh: "ไม่พบช่องเซฟที่ต้องการบันทึกทับ", status: 404 };
    }

    const [updatedSlot] = await db
      .update(gameSaveSlots)
      .set({
        ...snapshotData,
        isAutoSave: existing[0].isAutoSave,
        slotLabel: existing[0].isAutoSave
          ? "AUTO-SAVE (ล่าสุดอัตโนมัติ)"
          : params.slotLabel?.trim()
          ? cleanLabel
          : existing[0].slotLabel,
      })
      .where(eq(gameSaveSlots.id, existing[0].id))
      .returning();

    return {
      ok: true,
      slot: toSummary(updatedSlot),
      messageTh: `บันทึกทับช่องเซฟ "${updatedSlot.slotLabel}" สำเร็จ!`,
    };
  }

  // Enforce max manual slot quota
  const existingManual = await db
    .select({ id: gameSaveSlots.id })
    .from(gameSaveSlots)
    .where(
      and(
        eq(gameSaveSlots.userId, params.userId),
        eq(gameSaveSlots.isAutoSave, false)
      )
    );

  if (existingManual.length >= MAX_MANUAL_SLOTS_PER_USER) {
    return {
      ok: false,
      messageTh: `คุณบันทึกครบ ${MAX_MANUAL_SLOTS_PER_USER} ช่องแล้ว กรุณาลบช่องเก่าหรือกด "บันทึกทับ"`,
      status: 400,
    };
  }

  const slotId = generateSaveSlotId();
  const [created] = await db
    .insert(gameSaveSlots)
    .values({
      id: slotId,
      ...snapshotData,
    })
    .returning();

  return {
    ok: true,
    slot: toSummary(created),
    messageTh: `บันทึกความคืบหน้าลง Cloud Save "${created.slotLabel}" เรียบร้อยแล้ว!`,
  };
}

/**
 * Restores a saved cloud slot into the user's active live game_sessions row
 * (so continuing to play after refresh/closing tab resumes from this loaded save).
 */
export async function loadCloudSlotForUser(params: {
  userId: string;
  slotId: string;
  activeSessionId?: string | null;
}): Promise<
  | { ok: true; session: HydratedSessionPayload; messageTh: string }
  | { ok: false; messageTh: string; status: number }
> {
  const slots = await db
    .select()
    .from(gameSaveSlots)
    .where(
      and(
        eq(gameSaveSlots.id, params.slotId),
        eq(gameSaveSlots.userId, params.userId)
      )
    )
    .limit(1);

  if (slots.length === 0) {
    return { ok: false, messageTh: "ไม่พบข้อมูลเซฟที่เลือก", status: 404 };
  }

  const slot = slots[0];
  let targetRow: typeof gameSessions.$inferSelect | null = null;

  // Try updating user's existing active session row so table stays clean
  if (params.activeSessionId) {
    const owned = await db
      .select()
      .from(gameSessions)
      .where(
        and(
          eq(gameSessions.id, params.activeSessionId),
          eq(gameSessions.userId, params.userId)
        )
      )
      .limit(1);
    if (owned.length > 0) targetRow = owned[0];
  }

  if (!targetRow) {
    const latestOwned = await db
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.userId, params.userId))
      .orderBy(desc(gameSessions.updatedAt))
      .limit(1);
    if (latestOwned.length > 0) targetRow = latestOwned[0];
  }

  const restoredFields = {
    userId: params.userId,
    schemaVersion: SAVE_SCHEMA_VERSION,
    saveSlotName: slot.slotLabel,
    playerName: slot.playerName,
    fundName: slot.fundName,
    currentDay: slot.currentDay,
    phase: slot.phase,
    cashUsd: slot.cashUsd,
    initialCapital: slot.initialCapital,
    highWaterMark: slot.highWaterMark,
    maxDrawdownPct: slot.maxDrawdownPct,
    marketStateJson: slot.marketStateJson,
    portfolioStateJson: slot.portfolioStateJson,
    storyStateJson: slot.storyStateJson,
    terminalConfigJson: {
      ...DEFAULT_TERMINAL_CONFIG,
      ...((slot.terminalConfigJson as Partial<TerminalConfig>) || {}),
    },
    updatedAt: new Date(),
  };

  let activeRow: typeof gameSessions.$inferSelect;
  if (targetRow) {
    const [updated] = await db
      .update(gameSessions)
      .set(restoredFields)
      .where(eq(gameSessions.id, targetRow.id))
      .returning();
    activeRow = updated;
  } else {
    const [inserted] = await db
      .insert(gameSessions)
      .values({
        id: generateNewSessionId(),
        ...restoredFields,
      })
      .returning();
    activeRow = inserted;
  }

  await syncAutoSaveSlotForRow(activeRow);

  return {
    ok: true,
    session: await hydrateSessionRow(activeRow),
    messageTh: `โหลดเซฟ "${slot.slotLabel}" (Day ${slot.currentDay}/50) สำเร็จ! เล่นต่อได้ทันที`,
  };
}

export async function deleteCloudSlotForUser(params: {
  userId: string;
  slotId: string;
}): Promise<{ ok: boolean; messageTh: string; status: number }> {
  const slots = await db
    .select({
      id: gameSaveSlots.id,
      slotLabel: gameSaveSlots.slotLabel,
      isAutoSave: gameSaveSlots.isAutoSave,
    })
    .from(gameSaveSlots)
    .where(
      and(
        eq(gameSaveSlots.id, params.slotId),
        eq(gameSaveSlots.userId, params.userId)
      )
    )
    .limit(1);

  if (slots.length === 0) {
    return { ok: false, messageTh: "ไม่พบช่องเซฟที่ต้องการลบ", status: 404 };
  }

  if (slots[0].isAutoSave) {
    return {
      ok: false,
      messageTh: "ไม่สามารถลบช่อง AUTO-SAVE หลักของบัญชีได้",
      status: 400,
    };
  }

  await db
    .delete(gameSaveSlots)
    .where(
      and(
        eq(gameSaveSlots.id, params.slotId),
        eq(gameSaveSlots.userId, params.userId)
      )
    );

  return {
    ok: true,
    messageTh: `ลบช่องเซฟ "${slots[0].slotLabel}" เรียบร้อยแล้ว`,
    status: 200,
  };
}

/**
 * Validates and imports a portable JSON save backup into the user's cloud save + active session.
 */
export async function importBackupJsonForUser(params: {
  userId: string;
  backup: unknown;
  slotLabel?: string;
}): Promise<
  | { ok: true; session: HydratedSessionPayload; messageTh: string }
  | { ok: false; messageTh: string; status: number }
> {
  if (!params.backup || typeof params.backup !== "object") {
    return { ok: false, messageTh: "ไฟล์สำรอง JSON ไม่ถูกต้อง", status: 400 };
  }
  const b = params.backup as Partial<PortableSaveBackupFile>;
  if (
    b.format !== "ALPHA9_SAVE_BACKUP" ||
    typeof b.currentDay !== "number" ||
    typeof b.cashUsd !== "number" ||
    !b.marketStateJson ||
    !b.portfolioStateJson ||
    !b.storyStateJson ||
    !(b.marketStateJson as MarketSystemState).feeds
  ) {
    return {
      ok: false,
      messageTh: "รูปแบบไฟล์ไม่ตรงกับมาตรฐาน ALPHA-9 Save Backup",
      status: 400,
    };
  }

  const label = (
    params.slotLabel ||
    b.slotLabel ||
    `Imported Day ${b.currentDay}`
  )
    .trim()
    .slice(0, 48);

  const safeDay = Math.max(1, Math.min(50, Math.round(b.currentDay)));
  const safePhase =
    b.phase === "PRE_OPEN" ||
    b.phase === "MARKET_OPEN" ||
    b.phase === "POST_CLOSE" ||
    b.phase === "COMPLETED"
      ? b.phase
      : "PRE_OPEN";

  const initialCap =
    typeof b.initialCapital === "number" && b.initialCapital > 0
      ? b.initialCapital
      : 100000;
  const hwm =
    typeof b.highWaterMark === "number" && b.highWaterMark > 0
      ? b.highWaterMark
      : initialCap;
  const maxDd =
    typeof b.maxDrawdownPct === "number" && b.maxDrawdownPct >= 0
      ? b.maxDrawdownPct
      : 0;

  const [createdSession] = await db
    .insert(gameSessions)
    .values({
      id: generateNewSessionId(),
      userId: params.userId,
      schemaVersion: SAVE_SCHEMA_VERSION,
      saveSlotName: label,
      playerName: (b.playerName || "TRADER-01").slice(0, 32),
      fundName: (b.fundName || "ALPHA-9 QUANT FUND").slice(0, 40),
      currentDay: safeDay,
      phase: safePhase,
      cashUsd: b.cashUsd,
      initialCapital: initialCap,
      highWaterMark: hwm,
      maxDrawdownPct: maxDd,
      marketStateJson: b.marketStateJson,
      portfolioStateJson: b.portfolioStateJson,
      storyStateJson: b.storyStateJson,
      terminalConfigJson: {
        ...DEFAULT_TERMINAL_CONFIG,
        ...((b.terminalConfigJson as Partial<TerminalConfig>) || {}),
        playModeSelected: true,
      },
    })
    .returning();

  await syncAutoSaveSlotForRow(createdSession);

  return {
    ok: true,
    session: await hydrateSessionRow(createdSession),
    messageTh: `นำเข้าไฟล์สำรอง "${label}" (Day ${safeDay}/50) สำเร็จ!`,
  };
}

function toSummary(row: typeof gameSaveSlots.$inferSelect): SaveSlotSummary {
  return {
    id: row.id,
    slotLabel: row.slotLabel,
    isAutoSave: row.isAutoSave,
    schemaVersion: row.schemaVersion,
    playerName: row.playerName,
    fundName: row.fundName,
    currentDay: row.currentDay,
    phase: row.phase,
    cashUsd: row.cashUsd,
    navUsd: row.navUsd,
    totalReturnPct: row.totalReturnPct,
    maxDrawdownPct: row.maxDrawdownPct,
    sharpeRatio: row.sharpeRatio,
    openPositionsCount: row.openPositionsCount,
    savedAt: row.savedAt.toISOString(),
  };
}
