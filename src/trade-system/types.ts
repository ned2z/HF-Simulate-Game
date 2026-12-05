export type CommodityCode =
  | "GOLD"
  | "OIL"
  | "RICE"
  | "COCOA"
  | "CORN"
  | "NATGAS"
  | "SILVER"
  | "COPPER"
  | "WHEAT"
  | "COFFEE";

export type MarketFactor =
  | "MONETARY_RATES"
  | "USD_STRENGTH"
  | "GEOPOLITICS"
  | "ENERGY_SUPPLY"
  | "WEATHER_TROPICAL"
  | "WEATHER_TEMPERATE"
  | "SHIPPING_LOGISTICS"
  | "INDUSTRIAL_DEMAND"
  | "INFLATION_EXPECTATION";

export interface CommoditySpec {
  code: CommodityCode;
  nameTh: string;
  nameEn: string;
  unitLabel: string;
  sector: "PRECIOUS_METAL" | "ENERGY" | "GRAIN" | "SOFT" | "INDUSTRIAL_METAL";
  sectorTh: string;
  initialPriceUsd: number;
  baseAnnualVol: number; // e.g., 0.22 = 22% annualized IV
  tickSize: number;
  lotStep: number;
  descriptionTh: string;
  keyDriversTh: string[];
  factorSensitivities: Partial<Record<MarketFactor, number>>;
}

export interface OHLCBar {
  day: number; // negative or 0 for pre-seeded history, 1..50 for campaign days
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  impliedVol: number; // annualized IV e.g. 0.25
  fundingRateDaily: number; // e.g. 0.0006 = +0.06% per day paid by Longs to Shorts
}

export interface CommodityMarketFeed {
  code: CommodityCode;
  spotPrice: number;
  prevClose: number;
  changePct: number;
  impliedVol: number;
  fundingRateDaily: number;
  trendRegime: "BULLISH" | "BEARISH" | "VOLATILE" | "RANGING";
  history: OHLCBar[];
}

export interface DirectNewsImpact {
  asset: CommodityCode;
  priceDriftPct: number; // expected directional impulse (%) applied at market settlement
  ivShiftPct: number; // relative IV change, e.g. +0.06 means +6 vol points
  rationaleTh: string;
}

export interface NewsEventDefinition {
  id: string;
  terminalCode: string;
  category:
    | "MONETARY"
    | "ENERGY"
    | "WEATHER"
    | "GEOPOLITICS"
    | "SUPPLY_CHAIN"
    | "INDUSTRIAL"
    | "INVENTORY";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  headlineTh: string;
  summaryTh: string;
  educationalHintTh: string;
  recommendedStrategyId?: StrategyTemplateId;
  directImpacts: DirectNewsImpact[];
  // Multi-day event chain metadata
  chainId?: string;
  chainStep?: number;
  nextEventId?: string;
  nextEventDelayDays?: number;
  nextEventProbability?: number; // 0..1
  laggedFactorShocks?: Partial<Record<MarketFactor, number>>;
}

export interface ActiveDispatchedNews {
  eventId: string;
  day: number;
  phaseDispatched: "PRE_OPEN" | "MARKET_OPEN";
  terminalCode: string;
  category: NewsEventDefinition["category"];
  severity: NewsEventDefinition["severity"];
  headlineTh: string;
  summaryTh: string;
  educationalHintTh: string;
  recommendedStrategyId?: StrategyTemplateId;
  directImpacts: DirectNewsImpact[];
  chainId?: string;
  chainStep?: number;
  resolvedAtClose: boolean;
}

export interface ScheduledChainEvent {
  eventId: string;
  triggerDay: number;
  sourceChainId: string;
}

export interface PendingFactorImpulse {
  targetDay: number;
  factors: Partial<Record<MarketFactor, number>>;
}

export interface MarketSystemState {
  feeds: Record<CommodityCode, CommodityMarketFeed>;
  activeNewsToday: ActiveDispatchedNews[];
  newsArchive: ActiveDispatchedNews[]; // recent historical dispatches
  usedEventIds: string[];
  scheduledChains: ScheduledChainEvent[];
  pendingFactorImpulses: PendingFactorImpulse[];
  riskFreeRate: number; // e.g., 0.045 (4.5% USD simulated rate)
  lastSettlementSummary?: DailySettlementSummary;
}

export interface AssetMoveSummary {
  asset: CommodityCode;
  prevPrice: number;
  newPrice: number;
  changePct: number;
  prevIv: number;
  newIv: number;
}

export interface DailySettlementSummary {
  day: number;
  navBefore: number;
  navAfter: number;
  dailyPnlUsd: number;
  dailyPnlPct: number;
  spotPnlChange: number;
  perpPnlChange: number;
  fundingNetUsd: number;
  optionPnlChange: number;
  expiredOptionsCount: number;
  liquidatedPerpsCount: number;
  assetMoves: AssetMoveSummary[];
  keyTakeawayTh: string;
}

export interface SpotPosition {
  id: string;
  asset: CommodityCode;
  quantity: number;
  avgEntryPrice: number;
  openedDay: number;
  strategyTag: string;
  strategyGroupId?: string;
  strategyTemplateId?: StrategyTemplateId;
  strategyNameTh?: string;
  entryUnderlyingPrice?: number;
  entryImpliedVol?: number;
}

export interface PerpPosition {
  id: string;
  asset: CommodityCode;
  side: "LONG" | "SHORT";
  quantity: number; // underlying units
  entryPrice: number;
  leverage: number; // 1..10
  marginUsd: number;
  liquidationPrice: number;
  cumulativeFundingUsd: number;
  openedDay: number;
  strategyTag: string;
  strategyGroupId?: string;
  strategyNameTh?: string;
  entryUnderlyingPrice?: number;
  entryImpliedVol?: number;
}

export type OptionRight = "CALL" | "PUT";
export type PositionSide = "LONG" | "SHORT";

export interface OptionGreeks {
  delta: number; // per 1 unit
  gamma: number;
  theta: number; // USD change per 1 calendar/trading day
  vega: number; // USD change per +1% (+0.01) IV move
}

export interface OptionQuote extends OptionGreeks {
  asset: CommodityCode;
  right: OptionRight;
  strike: number;
  daysToExpiry: number;
  expiryDay: number;
  spotPrice: number;
  impliedVol: number;
  fairPrice: number;
  bidPrice: number;
  askPrice: number;
  intrinsicValue: number;
  timeValue: number;
  moneynessLabel: "ITM" | "ATM" | "OTM";
}

export interface OptionPosition {
  id: string;
  asset: CommodityCode;
  right: OptionRight;
  side: PositionSide;
  strike: number;
  expiryDay: number;
  openedDay: number;
  quantity: number; // underlying units covered (e.g. 1 unit of GOLD = $1,000 notional)
  entryPremium: number; // per unit
  collateralLockedUsd: number; // >0 for SHORT options
  strategyTag: string;
  strategyGroupId?: string;
  strategyTemplateId?: StrategyTemplateId;
  strategyNameTh?: string;
  entryUnderlyingPrice?: number;
  entryImpliedVol?: number;
}

export type StrategyTemplateId =
  | "PROTECTIVE_PUT"
  | "COLLAR"
  | "COVERED_CALL"
  | "BULL_CALL_SPREAD"
  | "BEAR_PUT_SPREAD"
  | "LONG_STRADDLE"
  | "LONG_STRANGLE"
  | "IRON_CONDOR";

export interface DailyNavSnapshot {
  day: number;
  navUsd: number;
  cashUsd: number;
  drawdownPct: number;
  dailyReturnPct: number;
  spotExposureUsd: number;
  perpNotionalUsd: number;
  optionNetValueUsd: number;
  benchmarkNavUsd: number; // equal-weight commodity index benchmark
}

export interface PortfolioState {
  spots: SpotPosition[];
  perps: PerpPosition[];
  options: OptionPosition[];
  realizedSpotPnl: number;
  realizedPerpPnl: number;
  realizedOptionPnl: number;
  cumulativeFundingUsd: number;
  cumulativeFeesUsd: number;
  totalTradesCount: number;
  winningClosesCount: number;
  losingClosesCount: number;
  grossProfitUsd: number;
  grossLossUsd: number;
  navHistory: DailyNavSnapshot[];
}

export interface PortfolioGreeksSummary {
  netDeltaUsd: number; // $ P&L for a +1% underlying move across portfolio or unit-delta
  byAssetDeltaUnits: Partial<Record<CommodityCode, number>>;
  totalGamma: number;
  totalThetaPerDayUsd: number;
  totalVegaPerVolPtUsd: number;
}

export interface HedgeFundMetrics {
  navUsd: number;
  cashUsd: number;
  lockedMarginUsd: number;
  freeCollateralUsd: number;
  marginUsagePct: number;
  totalReturnUsd: number;
  totalReturnPct: number;
  unrealizedSpotPnl: number;
  unrealizedPerpPnl: number;
  unrealizedOptionPnl: number;
  currentDrawdownPct: number;
  maxDrawdownPct: number;
  highWaterMarkUsd: number;
  sharpeRatio: number;
  sortinoRatio: number;
  calmarRatio: number;
  winRatePct: number;
  profitFactor: number;
  var95DailyUsd: number;
  greeks: PortfolioGreeksSummary;
}

export type TradeOrderPayload =
  | {
      orderType: "SPOT";
      asset: CommodityCode;
      side: "BUY" | "SELL";
      quantity: number;
      strategyTag?: string;
      strategyGroupId?: string;
      strategyTemplateId?: StrategyTemplateId;
      strategyNameTh?: string;
      positionId?: string;
    }
  | {
      orderType: "PERP_OPEN";
      asset: CommodityCode;
      side: "LONG" | "SHORT";
      quantity: number;
      leverage: number;
      strategyTag?: string;
    }
  | {
      orderType: "PERP_CLOSE";
      positionId: string;
    }
  | {
      orderType: "OPTION_OPEN";
      asset: CommodityCode;
      right: OptionRight;
      side: PositionSide;
      strike: number;
      daysToExpiry: number;
      quantity: number;
      strategyTag?: string;
      strategyGroupId?: string;
      strategyTemplateId?: StrategyTemplateId;
      strategyNameTh?: string;
    }
  | {
      orderType: "OPTION_CLOSE";
      positionId: string;
    }
  | {
      orderType: "STRATEGY_TEMPLATE";
      templateId: StrategyTemplateId;
      asset: CommodityCode;
      quantity: number;
      daysToExpiry: number;
      customStrategyNameTh?: string;
    }
  | {
      orderType: "STRATEGY_CLOSE";
      strategyGroupId: string;
      keepSpotLeg?: boolean;
    };
