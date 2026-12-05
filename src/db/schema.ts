import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  jsonb,
  timestamp,
  boolean,
} from "drizzle-orm/pg-core";

export const SAVE_SCHEMA_VERSION = 1;

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(), // normalized lowercase
  displayName: text("display_name").notNull(), // preserves user's capitalization
  passwordHash: text("password_hash").notNull(), // format: scrypt:<saltHex>:<hashHex>
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const authSessions = pgTable("auth_sessions", {
  tokenHash: text("token_hash").primaryKey(), // SHA-256 hex of raw cookie token
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gameSessions = pgTable("game_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  schemaVersion: integer("schema_version").notNull().default(SAVE_SCHEMA_VERSION),
  saveSlotName: text("save_slot_name").notNull().default("AUTO-SAVE"),
  playerName: text("player_name").notNull().default("TRADER-01"),
  fundName: text("fund_name").notNull().default("ALPHA-9 QUANT FUND"),
  currentDay: integer("current_day").notNull().default(1),
  phase: text("phase").notNull().default("PRE_OPEN"), // PRE_OPEN | MARKET_OPEN | POST_CLOSE | COMPLETED
  cashUsd: doublePrecision("cash_usd").notNull().default(100000),
  initialCapital: doublePrecision("initial_capital").notNull().default(100000),
  highWaterMark: doublePrecision("high_water_mark").notNull().default(100000),
  maxDrawdownPct: doublePrecision("max_drawdown_pct").notNull().default(0),
  marketStateJson: jsonb("market_state_json").notNull(),
  portfolioStateJson: jsonb("portfolio_state_json").notNull(),
  storyStateJson: jsonb("story_state_json").notNull(),
  terminalConfigJson: jsonb("terminal_config_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const gameSaveSlots = pgTable("game_save_slots", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  slotLabel: text("slot_label").notNull(),
  isAutoSave: boolean("is_auto_save").notNull().default(false),
  schemaVersion: integer("schema_version").notNull().default(SAVE_SCHEMA_VERSION),
  playerName: text("player_name").notNull().default("TRADER-01"),
  fundName: text("fund_name").notNull().default("ALPHA-9 QUANT FUND"),
  currentDay: integer("current_day").notNull().default(1),
  phase: text("phase").notNull().default("PRE_OPEN"),
  cashUsd: doublePrecision("cash_usd").notNull().default(100000),
  initialCapital: doublePrecision("initial_capital").notNull().default(100000),
  highWaterMark: doublePrecision("high_water_mark").notNull().default(100000),
  navUsd: doublePrecision("nav_usd").notNull().default(100000),
  totalReturnPct: doublePrecision("total_return_pct").notNull().default(0),
  maxDrawdownPct: doublePrecision("max_drawdown_pct").notNull().default(0),
  sharpeRatio: doublePrecision("sharpe_ratio").notNull().default(0),
  openPositionsCount: integer("open_positions_count").notNull().default(0),
  marketStateJson: jsonb("market_state_json").notNull(),
  portfolioStateJson: jsonb("portfolio_state_json").notNull(),
  storyStateJson: jsonb("story_state_json").notNull(),
  terminalConfigJson: jsonb("terminal_config_json").notNull(),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
});

export const tradeLogs = pgTable("trade_logs", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  day: integer("day").notNull(),
  phase: text("phase").notNull(),
  instrumentType: text("instrument_type").notNull(), // SPOT | PERP | OPTION | STRATEGY
  asset: text("asset").notNull(),
  action: text("action").notNull(),
  strategyTag: text("strategy_tag").notNull().default("MANUAL"),
  quantity: doublePrecision("quantity").notNull(),
  priceUsd: doublePrecision("price_usd").notNull(),
  notionalUsd: doublePrecision("notional_usd").notNull(),
  realizedPnlUsd: doublePrecision("realized_pnl_usd").notNull().default(0),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const fundLeaderboard = pgTable("fund_leaderboard", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  playerName: text("player_name").notNull(),
  fundName: text("fund_name").notNull(),
  finalNavUsd: doublePrecision("final_nav_usd").notNull(),
  totalReturnPct: doublePrecision("total_return_pct").notNull(),
  maxDrawdownPct: doublePrecision("max_drawdown_pct").notNull(),
  sharpeRatio: doublePrecision("sharpe_ratio").notNull(),
  endingRank: text("ending_rank").notNull(),
  completedDays: integer("completed_days").notNull().default(50),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
