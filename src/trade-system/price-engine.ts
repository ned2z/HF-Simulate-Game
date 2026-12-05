import {
  COMMODITIES,
  COMMODITY_ORDER,
  CROSS_COMMODITY_SPILLOVER,
} from "./commodities";
import { ALL_NEWS_EVENTS, NEWS_EVENTS_BY_ID } from "./news-catalog";
import {
  ActiveDispatchedNews,
  AssetMoveSummary,
  CommodityCode,
  CommodityMarketFeed,
  MarketSystemState,
  NewsEventDefinition,
  OHLCBar,
} from "./types";

/**
 * Box-Muller standard normal random variate
 */
function randNormal(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function roundPrice(price: number, asset: CommodityCode): number {
  const tick = COMMODITIES[asset].tickSize;
  const decimals = tick < 0.2 ? 2 : tick < 1 ? 2 : 2;
  const rounded = Math.max(tick * 4, price);
  return Number(rounded.toFixed(decimals));
}

function determineRegime(
  history: OHLCBar[],
  baseVol: number,
  currentIv: number
): CommodityMarketFeed["trendRegime"] {
  if (currentIv > baseVol * 1.28) return "VOLATILE";
  if (history.length < 6) return "RANGING";
  const recent = history[history.length - 1].close;
  const prev5 = history[history.length - 6].close;
  const chg = (recent - prev5) / prev5;
  if (chg > 0.03) return "BULLISH";
  if (chg < -0.03) return "BEARISH";
  return "RANGING";
}

function toDispatchedNews(
  ev: NewsEventDefinition,
  day: number,
  phaseDispatched: "PRE_OPEN" | "MARKET_OPEN"
): ActiveDispatchedNews {
  return {
    eventId: ev.id,
    day,
    phaseDispatched,
    terminalCode: ev.terminalCode,
    category: ev.category,
    severity: ev.severity,
    headlineTh: ev.headlineTh,
    summaryTh: ev.summaryTh,
    educationalHintTh: ev.educationalHintTh,
    recommendedStrategyId: ev.recommendedStrategyId,
    directImpacts: ev.directImpacts,
    chainId: ev.chainId,
    chainStep: ev.chainStep,
    resolvedAtClose: false,
  };
}

/**
 * Draws N distinct news events, prioritizing scheduled multi-day chain follow-ups due today.
 */
export function dispatchNewsForPhase(
  state: MarketSystemState,
  day: number,
  phase: "PRE_OPEN" | "MARKET_OPEN",
  count: number
): MarketSystemState {
  const nextState: MarketSystemState = {
    ...state,
    activeNewsToday: [...state.activeNewsToday],
    newsArchive: [...state.newsArchive],
    usedEventIds: [...state.usedEventIds],
    scheduledChains: [...state.scheduledChains],
    feeds: { ...state.feeds },
  };

  const newlySelected: NewsEventDefinition[] = [];

  // 1. Check scheduled multi-day chain events due on or before today (during PRE_OPEN)
  if (phase === "PRE_OPEN") {
    const dueChains = nextState.scheduledChains.filter(
      (sc) => sc.triggerDay <= day
    );
    nextState.scheduledChains = nextState.scheduledChains.filter(
      (sc) => sc.triggerDay > day
    );

    for (const sc of dueChains) {
      const def = NEWS_EVENTS_BY_ID[sc.eventId];
      if (def && newlySelected.length < count + 1) {
        newlySelected.push(def);
        if (!nextState.usedEventIds.includes(def.id)) {
          nextState.usedEventIds.push(def.id);
        }
      }
    }
  }

  // 2. Fill remaining slots from unused Step-1 chains or Standalone events
  const needed = Math.max(0, count - newlySelected.length);
  if (needed > 0) {
    const eligiblePool = ALL_NEWS_EVENTS.filter((ev) => {
      // Never randomly pick step 2 or step 3 of a chain out of order!
      if (ev.chainStep && ev.chainStep > 1) return false;
      // Avoid repeating already used events unless catalog exhausted
      if (nextState.usedEventIds.includes(ev.id)) return false;
      // Avoid duplicate chain already scheduled
      if (
        ev.chainId &&
        nextState.scheduledChains.some((s) => s.sourceChainId === ev.chainId)
      ) {
        return false;
      }
      return true;
    });

    const fallbackPool =
      eligiblePool.length >= needed
        ? eligiblePool
        : ALL_NEWS_EVENTS.filter((ev) => !ev.chainStep || ev.chainStep === 1);

    const shuffled = [...fallbackPool].sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(needed, shuffled.length); i++) {
      const chosen = shuffled[i];
      newlySelected.push(chosen);
      if (!nextState.usedEventIds.includes(chosen.id)) {
        nextState.usedEventIds.push(chosen.id);
      }
    }
  }

  // 3. Register dispatched news, schedule next chain steps, and apply subtle pre-settlement IV/price whisper
  for (const ev of newlySelected) {
    const dispatched = toDispatchedNews(ev, day, phase);
    nextState.activeNewsToday.unshift(dispatched);
    nextState.newsArchive = [dispatched, ...nextState.newsArchive].slice(0, 60);

    // Queue follow-up chain step if applicable
    if (ev.nextEventId && ev.chainId) {
      const prob = ev.nextEventProbability ?? 0.85;
      if (Math.random() <= prob) {
        nextState.scheduledChains.push({
          eventId: ev.nextEventId,
          triggerDay: day + (ev.nextEventDelayDays ?? 2),
          sourceChainId: ev.chainId,
        });
      }
    }

    // Subtle pre-settlement IV reaction (35% of IV shift) + tiny order-flow whisper (12% of drift)
    // so options re-price uncertainty slightly while leaving ~88% of the fundamental move for settlement!
    for (const impact of ev.directImpacts) {
      const feed = nextState.feeds[impact.asset];
      if (!feed) continue;
      const spec = COMMODITIES[impact.asset];
      const whisperPct = (impact.priceDriftPct * 0.12) / 100;
      const newSpot = roundPrice(feed.spotPrice * (1 + whisperPct), impact.asset);
      const newIv = Number(
        Math.min(
          1.4,
          Math.max(0.08, feed.impliedVol + impact.ivShiftPct * 0.35)
        ).toFixed(4)
      );

      nextState.feeds[impact.asset] = {
        ...feed,
        spotPrice: newSpot,
        changePct: Number(
          (((newSpot - feed.prevClose) / feed.prevClose) * 100).toFixed(2)
        ),
        impliedVol: newIv,
        trendRegime: determineRegime(feed.history, spec.baseAnnualVol, newIv),
      };
    }
  }

  return nextState;
}

/**
 * Initializes complete MarketSystemState with 25 days of pre-campaign OHLC history (Days -24..0)
 * plus Day 1 PRE_OPEN news!
 */
export function createInitialMarketState(): MarketSystemState {
  const feeds = {} as Record<CommodityCode, CommodityMarketFeed>;

  for (const code of COMMODITY_ORDER) {
    const spec = COMMODITIES[code];
    const history: OHLCBar[] = [];
    let price = spec.initialPriceUsd * (0.94 + Math.random() * 0.1);
    let iv = spec.baseAnnualVol;

    for (let d = -24; d <= 0; d++) {
      const dailySigma = iv / Math.sqrt(252);
      // Gentle mean reversion toward initialPriceUsd on day 0 so GOLD lands right around $1,000!
      const pullToAnchor =
        d >= -4 ? ((spec.initialPriceUsd - price) / price) * 0.45 : 0;
      const ret = pullToAnchor + dailySigma * randNormal() * 0.85;
      const open = roundPrice(price, code);
      const close =
        d === 0
          ? spec.initialPriceUsd
          : roundPrice(open * (1 + ret), code);
      const intraSwing = Math.abs(open * dailySigma * (0.55 + Math.random() * 0.7));
      const high = roundPrice(Math.max(open, close) + intraSwing * 0.65, code);
      const low = roundPrice(
        Math.max(spec.tickSize * 4, Math.min(open, close) - intraSwing * 0.65),
        code
      );
      iv = Number(
        Math.max(
          0.1,
          Math.min(
            1.1,
            iv + (spec.baseAnnualVol - iv) * 0.25 + randNormal() * 0.01
          )
        ).toFixed(4)
      );
      const funding = Number(
        (0.0002 + ((close - open) / open) * 0.015).toFixed(5)
      );

      history.push({
        day: d,
        open,
        high,
        low,
        close,
        volume: Math.round(1200 + Math.random() * 1600),
        impliedVol: iv,
        fundingRateDaily: funding,
      });

      price = close;
    }

    const lastBar = history[history.length - 1];
    const prevBar = history[history.length - 2];

    feeds[code] = {
      code,
      spotPrice: lastBar.close,
      prevClose: prevBar.close,
      changePct: Number(
        (((lastBar.close - prevBar.close) / prevBar.close) * 100).toFixed(2)
      ),
      impliedVol: spec.baseAnnualVol,
      fundingRateDaily: 0.0003,
      trendRegime: determineRegime(history, spec.baseAnnualVol, spec.baseAnnualVol),
      history,
    };
  }

  const baseState: MarketSystemState = {
    feeds,
    activeNewsToday: [],
    newsArchive: [],
    usedEventIds: [],
    scheduledChains: [],
    pendingFactorImpulses: [],
    riskFreeRate: 0.045,
  };

  // Dispatch 2 rich morning headlines for Day 1 PRE_OPEN
  return dispatchNewsForPhase(baseState, 1, "PRE_OPEN", 2);
}

/**
 * Resolves daily market close (POST_CLOSE):
 * Converts all unresolved news shocks + cross-commodity correlations + stochastic volatility
 * into the day's official OHLCV bar for all 10 commodities.
 */
export function resolveDailyMarketClose(
  state: MarketSystemState,
  day: number
): { nextMarketState: MarketSystemState; assetMoves: AssetMoveSummary[] } {
  const unresolved = state.activeNewsToday.filter((n) => !n.resolvedAtClose);

  // 1. Aggregate remaining fundamental drift & IV shifts per commodity
  const netDriftPct: Record<CommodityCode, number> = {
    GOLD: 0,
    OIL: 0,
    RICE: 0,
    COCOA: 0,
    CORN: 0,
    NATGAS: 0,
    SILVER: 0,
    COPPER: 0,
    WHEAT: 0,
    COFFEE: 0,
  };

  const netIvShift: Record<CommodityCode, number> = {
    GOLD: 0,
    OIL: 0,
    RICE: 0,
    COCOA: 0,
    CORN: 0,
    NATGAS: 0,
    SILVER: 0,
    COPPER: 0,
    WHEAT: 0,
    COFFEE: 0,
  };

  for (const news of unresolved) {
    for (const imp of news.directImpacts) {
      // Remaining 88% of fundamental move materializes at close!
      const primaryDrift = imp.priceDriftPct * 0.88;
      netDriftPct[imp.asset] += primaryDrift;
      netIvShift[imp.asset] += imp.ivShiftPct * 0.65;

      // Cross-commodity economic spillover!
      const spillovers = CROSS_COMMODITY_SPILLOVER[imp.asset] || {};
      for (const [corrAsset, weight] of Object.entries(spillovers)) {
        const target = corrAsset as CommodityCode;
        netDriftPct[target] += primaryDrift * (weight ?? 0) * 0.45;
        netIvShift[target] += imp.ivShiftPct * Math.abs(weight ?? 0) * 0.25;
      }
    }
  }

  const nextFeeds = {} as Record<CommodityCode, CommodityMarketFeed>;
  const assetMoves: AssetMoveSummary[] = [];

  for (const code of COMMODITY_ORDER) {
    const feed = state.feeds[code];
    const spec = COMMODITIES[code];
    const prevPrice = feed.spotPrice;
    const prevIv = feed.impliedVol;

    const dailySigma = prevIv / Math.sqrt(252);
    // Keep random noise realistic (~0.55x daily sigma) so news analysis genuinely gives an edge,
    // while still preserving authentic market uncertainty that justifies Option risk control!
    const noisePct = dailySigma * randNormal() * 0.58 * 100;
    const totalPctMove = Math.max(
      -18,
      Math.min(20, netDriftPct[code] + noisePct)
    );

    const open = feed.prevClose;
    const close = roundPrice(prevPrice * (1 + totalPctMove / 100), code);
    const wickScale = Math.abs(open * dailySigma * (0.45 + Math.random() * 0.65));
    const high = roundPrice(Math.max(open, prevPrice, close) + wickScale, code);
    const low = roundPrice(
      Math.max(spec.tickSize * 4, Math.min(open, prevPrice, close) - wickScale),
      code
    );

    // Volatility mean-reverts gently toward baseAnnualVol unless shocked upward
    const meanRevertIv = (spec.baseAnnualVol - prevIv) * 0.18;
    const newIv = Number(
      Math.min(
        1.45,
        Math.max(0.09, prevIv + meanRevertIv + netIvShift[code])
      ).toFixed(4)
    );

    // Perp daily funding rate reflects bullish/bearish demand imbalance (-0.25% to +0.28% / day)
    const fundingRateDaily = Number(
      Math.max(
        -0.0025,
        Math.min(0.0028, 0.00025 + (totalPctMove / 100) * 0.018)
      ).toFixed(5)
    );

    const volumeBoost = Math.abs(totalPctMove) > 3 ? 1.8 : 1.0;
    const bar: OHLCBar = {
      day,
      open,
      high,
      low,
      close,
      volume: Math.round((1300 + Math.random() * 1400) * volumeBoost),
      impliedVol: newIv,
      fundingRateDaily,
    };

    const updatedHistory = [...feed.history, bar].slice(-65);
    const dayChangePct = Number(
      (((close - open) / open) * 100).toFixed(2)
    );

    nextFeeds[code] = {
      code,
      spotPrice: close,
      prevClose: open,
      changePct: dayChangePct,
      impliedVol: newIv,
      fundingRateDaily,
      trendRegime: determineRegime(updatedHistory, spec.baseAnnualVol, newIv),
      history: updatedHistory,
    };

    assetMoves.push({
      asset: code,
      prevPrice,
      newPrice: close,
      changePct: Number((((close - prevPrice) / prevPrice) * 100).toFixed(2)),
      prevIv,
      newIv,
    });
  }

  const resolvedToday = state.activeNewsToday.map((n) => ({
    ...n,
    resolvedAtClose: true,
  }));

  const resolvedIds = new Set(resolvedToday.map((n) => n.eventId + "_" + n.day));
  const updatedArchive = state.newsArchive.map((n) =>
    resolvedIds.has(n.eventId + "_" + n.day)
      ? { ...n, resolvedAtClose: true }
      : n
  );

  return {
    nextMarketState: {
      ...state,
      feeds: nextFeeds,
      activeNewsToday: resolvedToday,
      newsArchive: updatedArchive,
    },
    assetMoves,
  };
}
