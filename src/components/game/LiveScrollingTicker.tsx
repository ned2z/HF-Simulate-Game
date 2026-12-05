"use client";

import { GamePhase } from "@/game-engine/session-service";
import { COMMODITIES, COMMODITY_ORDER } from "@/trade-system/commodities";
import { CommodityCode, CommodityMarketFeed } from "@/trade-system/types";
import { Flame, Radio } from "lucide-react";
import React, { useEffect, useState } from "react";

interface LiveScrollingTickerProps {
  feeds: Record<CommodityCode, CommodityMarketFeed>;
  phase: GamePhase;
  selectedAsset: CommodityCode;
  activeNewsAssets: CommodityCode[];
  onSelectAsset: (asset: CommodityCode, openChart?: boolean) => void;
}

interface MicroTickState {
  displayPrice: number;
  flash: "UP" | "DOWN" | "NONE";
}

export function LiveScrollingTicker({
  feeds,
  phase,
  selectedAsset,
  activeNewsAssets,
  onSelectAsset,
}: LiveScrollingTickerProps) {
  const [ticks, setTicks] = useState<Record<CommodityCode, MicroTickState>>(
    () => {
      const init = {} as Record<CommodityCode, MicroTickState>;
      for (const c of COMMODITY_ORDER) {
        init[c] = {
          displayPrice: feeds[c]?.spotPrice ?? COMMODITIES[c].initialPriceUsd,
          flash: "NONE",
        };
      }
      return init;
    }
  );

  // Sync base prices when official feed updates
  useEffect(() => {
    setTicks((prev) => {
      const next = { ...prev };
      for (const c of COMMODITY_ORDER) {
        const official = feeds[c].spotPrice;
        const old = prev[c]?.displayPrice ?? official;
        next[c] = {
          displayPrice: official,
          flash:
            official > old ? "UP" : official < old ? "DOWN" : "NONE",
        };
      }
      return next;
    });
  }, [feeds]);

  // Realistic orderbook micro-tick breathing during PRE_OPEN and MARKET_OPEN
  useEffect(() => {
    if (phase === "POST_CLOSE" || phase === "COMPLETED") return;

    const interval = setInterval(() => {
      // Pick 3-4 random commodities each 1.3s to micro-tick around anchor spotPrice
      const count = phase === "MARKET_OPEN" ? 4 : 2;
      const picked = [...COMMODITY_ORDER]
        .sort(() => Math.random() - 0.5)
        .slice(0, count);

      setTicks((prev) => {
        const next = { ...prev };
        // Clear older flashes first
        for (const c of COMMODITY_ORDER) {
          if (next[c] && next[c].flash !== "NONE" && !picked.includes(c)) {
            next[c] = { ...next[c], flash: "NONE" };
          }
        }

        for (const c of picked) {
          const anchor = feeds[c].spotPrice;
          const vol = feeds[c].impliedVol;
          const intensity = phase === "MARKET_OPEN" ? 0.0022 : 0.0008;
          const jitter =
            anchor * vol * intensity * (Math.random() * 2 - 1);
          const candidate = Number(Math.max(0.05, anchor + jitter).toFixed(2));
          const oldPx = prev[c]?.displayPrice ?? anchor;
          next[c] = {
            displayPrice: candidate,
            flash:
              candidate > oldPx ? "UP" : candidate < oldPx ? "DOWN" : "NONE",
          };
        }
        return next;
      });
    }, 1250);

    return () => clearInterval(interval);
  }, [feeds, phase]);

  // Duplicate list twice for seamless infinite CSS marquee loop
  const doubledAssets = [...COMMODITY_ORDER, ...COMMODITY_ORDER];

  return (
    <div
      className="relative w-full border-b flex items-center overflow-hidden select-none h-11 z-30"
      style={{
        backgroundColor: "var(--bbg-panel-solid)",
        borderColor: "var(--bbg-border)",
      }}
    >
      {/* Left Fixed Live Feed Badge */}
      <div
        className="h-full px-3.5 flex items-center gap-2 border-r shrink-0 z-10 font-mono-num text-sm font-bold"
        style={{
          backgroundColor: "var(--bbg-panel-solid)",
          borderColor: "var(--bbg-border)",
          color: "var(--bbg-accent)",
        }}
      >
        <Radio
          className={`w-4 h-4 ${
            phase === "MARKET_OPEN" ? "animate-ping text-emerald-400" : ""
          }`}
        />
        <span>LIVE USD FEED</span>
      </div>

      {/* Seamless Scrolling Marquee Track (pauses on hover) */}
      <div className="flex-1 overflow-hidden">
        <div className="animate-ticker-marquee items-center py-1">
          {doubledAssets.map((code, idx) => {
            const feed = feeds[code];
            const spec = COMMODITIES[code];
            const tick = ticks[code] ?? {
              displayPrice: feed.spotPrice,
              flash: "NONE",
            };
            const liveChgPct =
              ((tick.displayPrice - feed.prevClose) / feed.prevClose) * 100;
            const isUp = liveChgPct >= 0;
            const isSelected = selectedAsset === code;
            const hasBreaking = activeNewsAssets.includes(code);

            return (
              <button
                key={`${code}_${idx}`}
                type="button"
                onClick={() => onSelectAsset(code, true)}
                className={`mx-2 px-3 py-1 rounded-md flex items-center gap-2.5 font-mono-num text-sm transition cursor-pointer shrink-0 ${
                  tick.flash === "UP"
                    ? "flash-tick-up"
                    : tick.flash === "DOWN"
                    ? "flash-tick-down"
                    : ""
                }`}
                style={{
                  backgroundColor: isSelected
                    ? "var(--bbg-accent-soft)"
                    : "rgba(255,255,255,0.03)",
                  border: isSelected
                    ? "1px solid var(--bbg-accent)"
                    : "1px solid var(--bbg-border)",
                }}
              >
                {hasBreaking && (
                  <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                )}
                <span className="font-bold tracking-wide">{code}</span>
                <span
                  className="text-xs font-sans hidden sm:inline"
                  style={{ color: "var(--bbg-muted)" }}
                >
                  {spec.nameTh.split(" ")[0]}
                </span>
                <span className="font-bold text-base">
                  ${tick.displayPrice.toFixed(2)}
                </span>
                <span
                  className="font-bold px-1.5 py-0.5 rounded text-xs"
                  style={{
                    color: isUp ? "var(--bbg-up)" : "var(--bbg-down)",
                    backgroundColor: isUp
                      ? "rgba(0, 230, 118, 0.14)"
                      : "rgba(255, 71, 102, 0.14)",
                  }}
                >
                  {isUp ? "▲ +" : "▼ "}
                  {liveChgPct.toFixed(2)}%
                </span>
                <span
                  className="text-xs"
                  style={{ color: "var(--bbg-secondary)" }}
                >
                  IV {(feed.impliedVol * 100).toFixed(0)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
