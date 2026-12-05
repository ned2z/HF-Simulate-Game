"use client";

import { COMMODITIES } from "@/trade-system/commodities";
import {
  CommodityCode,
  CommodityMarketFeed,
  OptionPosition,
  PerpPosition,
  SpotPosition,
} from "@/trade-system/types";
import React, { useMemo, useState } from "react";

interface CandlestickChartProps {
  asset: CommodityCode;
  feed: CommodityMarketFeed;
  spots: SpotPosition[];
  perps: PerpPosition[];
  options: OptionPosition[];
}

export function CandlestickChart({
  asset,
  feed,
  spots,
  perps,
  options,
}: CandlestickChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [showSma, setShowSma] = useState(true);
  const [barsCount, setBarsCount] = useState<30 | 50>(30);

  const spec = COMMODITIES[asset];
  const bars = useMemo(
    () => feed.history.slice(-barsCount),
    [feed.history, barsCount]
  );

  const activeSpots = spots.filter((s) => s.asset === asset);
  const activePerps = perps.filter((p) => p.asset === asset);
  const activeOptions = options.filter((o) => o.asset === asset);

  // Compute SMA-7 and SMA-20 across full history then slice
  const smaData = useMemo(() => {
    const full = feed.history;
    const sma7: Array<number | null> = [];
    const sma20: Array<number | null> = [];
    for (let i = 0; i < full.length; i++) {
      if (i >= 6) {
        const s = full.slice(i - 6, i + 1).reduce((a, b) => a + b.close, 0) / 7;
        sma7.push(s);
      } else {
        sma7.push(null);
      }
      if (i >= 19) {
        const s =
          full.slice(i - 19, i + 1).reduce((a, b) => a + b.close, 0) / 20;
        sma20.push(s);
      } else {
        sma20.push(null);
      }
    }
    return {
      sma7: sma7.slice(-barsCount),
      sma20: sma20.slice(-barsCount),
    };
  }, [feed.history, barsCount]);

  // SVG coordinate dimensions
  const width = 760;
  const priceTop = 18;
  const priceHeight = 205;
  const ivTop = 242;
  const ivHeight = 56;
  const totalHeight = 318;
  const leftPad = 12;
  const rightPad = 68;
  const plotW = width - leftPad - rightPad;

  const { minPrice, maxPrice, minIv, maxIv } = useMemo(() => {
    let lo = Math.min(...bars.map((b) => b.low), feed.spotPrice);
    let hi = Math.max(...bars.map((b) => b.high), feed.spotPrice);

    // Include nearby option strikes / perp liq if within +/-25% of spot so user sees them on chart!
    for (const op of activeOptions) {
      if (
        op.strike >= feed.spotPrice * 0.78 &&
        op.strike <= feed.spotPrice * 1.22
      ) {
        lo = Math.min(lo, op.strike);
        hi = Math.max(hi, op.strike);
      }
    }
    for (const pp of activePerps) {
      if (
        pp.liquidationPrice >= feed.spotPrice * 0.78 &&
        pp.liquidationPrice <= feed.spotPrice * 1.22
      ) {
        lo = Math.min(lo, pp.liquidationPrice);
        hi = Math.max(hi, pp.liquidationPrice);
      }
    }

    const pad = Math.max(spec.tickSize * 2, (hi - lo) * 0.1);
    const ivVals = bars.map((b) => b.impliedVol * 100);
    const loIv = Math.max(4, Math.min(...ivVals) - 3);
    const hiIv = Math.max(...ivVals, feed.impliedVol * 100) + 4;

    return {
      minPrice: lo - pad,
      maxPrice: hi + pad,
      minIv: loIv,
      maxIv: hiIv,
    };
  }, [bars, feed.spotPrice, feed.impliedVol, activeOptions, activePerps, spec.tickSize]);

  const yPrice = (px: number) => {
    const ratio = (px - minPrice) / Math.max(0.0001, maxPrice - minPrice);
    return priceTop + priceHeight - ratio * priceHeight;
  };

  const yIv = (ivPct: number) => {
    const ratio = (ivPct - minIv) / Math.max(0.1, maxIv - minIv);
    return ivTop + ivHeight - ratio * ivHeight;
  };

  const xIndex = (idx: number) => {
    if (bars.length <= 1) return leftPad + plotW / 2;
    const step = plotW / bars.length;
    return leftPad + step * (idx + 0.5);
  };

  const candleWidth = Math.max(4, Math.min(14, (plotW / Math.max(1, bars.length)) * 0.62));

  const inspectedBar =
    hoverIdx !== null && bars[hoverIdx]
      ? bars[hoverIdx]
      : bars[bars.length - 1];

  const sma7Points = smaData.sma7
    .map((val, i) => (val !== null ? `${xIndex(i)},${yPrice(val)}` : null))
    .filter(Boolean)
    .join(" ");

  const sma20Points = smaData.sma20
    .map((val, i) => (val !== null ? `${xIndex(i)},${yPrice(val)}` : null))
    .filter(Boolean)
    .join(" ");

  const ivPoints = bars
    .map((b, i) => `${xIndex(i)},${yIv(b.impliedVol * 100)}`)
    .join(" ");

  const gridPrices = [0, 0.25, 0.5, 0.75, 1].map(
    (r) => minPrice + r * (maxPrice - minPrice)
  );

  return (
    <div
      className="rounded border flex flex-col"
      style={{
        backgroundColor: "var(--bbg-panel)",
        borderColor: "var(--bbg-border)",
      }}
    >
      {/* Top Chart Header */}
      <div
        className="px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: "var(--bbg-border)" }}
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <span
            className="px-2 py-0.5 text-xs font-bold rounded font-mono-num"
            style={{
              backgroundColor: "var(--bbg-accent)",
              color: "#07090D",
            }}
          >
            {asset} USDF
          </span>
          <span className="font-semibold text-sm">{spec.nameTh}</span>
          <span className="font-mono-num text-lg font-bold">
            ${feed.spotPrice.toFixed(2)}
          </span>
          <span
            className="font-mono-num text-xs font-bold px-1.5 py-0.5 rounded"
            style={{
              color:
                feed.changePct >= 0 ? "var(--bbg-up)" : "var(--bbg-down)",
              backgroundColor:
                feed.changePct >= 0
                  ? "rgba(0,230,118,0.12)"
                  : "rgba(255,59,92,0.12)",
            }}
          >
            {feed.changePct >= 0 ? "+" : ""}
            {feed.changePct.toFixed(2)}%
          </span>
          <span
            className="text-xs font-mono-num px-2 py-0.5 rounded border"
            style={{
              borderColor: "var(--bbg-border)",
              color: "var(--bbg-secondary)",
            }}
          >
            IV {(feed.impliedVol * 100).toFixed(1)}%
          </span>
          <span
            className="text-xs font-mono-num px-2 py-0.5 rounded border"
            style={{
              borderColor: "var(--bbg-border)",
              color: "var(--bbg-muted)",
            }}
          >
            Funding {(feed.fundingRateDaily * 100).toFixed(3)}%/d
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setShowSma((s) => !s)}
            className="px-2 py-1 rounded border font-mono-num cursor-pointer transition"
            style={{
              borderColor: showSma ? "var(--bbg-accent)" : "var(--bbg-border)",
              color: showSma ? "var(--bbg-accent)" : "var(--bbg-muted)",
            }}
          >
            SMA 7/20
          </button>
          <button
            type="button"
            onClick={() => setBarsCount(30)}
            className="px-2 py-1 rounded border font-mono-num cursor-pointer"
            style={{
              borderColor:
                barsCount === 30 ? "var(--bbg-accent)" : "var(--bbg-border)",
              color:
                barsCount === 30 ? "var(--bbg-accent)" : "var(--bbg-muted)",
            }}
          >
            30D
          </button>
          <button
            type="button"
            onClick={() => setBarsCount(50)}
            className="px-2 py-1 rounded border font-mono-num cursor-pointer"
            style={{
              borderColor:
                barsCount === 50 ? "var(--bbg-accent)" : "var(--bbg-border)",
              color:
                barsCount === 50 ? "var(--bbg-accent)" : "var(--bbg-muted)",
            }}
          >
            50D
          </button>
        </div>
      </div>

      {/* OHLCV Inspector Strip */}
      {inspectedBar && (
        <div
          className="px-3 py-1.5 text-xs font-mono-num flex flex-wrap items-center gap-x-4 gap-y-1 border-b"
          style={{
            backgroundColor: "var(--bbg-panel-alt)",
            borderColor: "var(--bbg-border)",
            color: "var(--bbg-muted)",
          }}
        >
          <span>
            DAY:{" "}
            <strong style={{ color: "var(--bbg-text)" }}>
              {inspectedBar.day <= 0
                ? `T${inspectedBar.day}`
                : `D${inspectedBar.day}`}
            </strong>
          </span>
          <span>
            O:{" "}
            <strong style={{ color: "var(--bbg-text)" }}>
              {inspectedBar.open.toFixed(2)}
            </strong>
          </span>
          <span>
            H:{" "}
            <strong style={{ color: "var(--bbg-up)" }}>
              {inspectedBar.high.toFixed(2)}
            </strong>
          </span>
          <span>
            L:{" "}
            <strong style={{ color: "var(--bbg-down)" }}>
              {inspectedBar.low.toFixed(2)}
            </strong>
          </span>
          <span>
            C:{" "}
            <strong style={{ color: "var(--bbg-text)" }}>
              {inspectedBar.close.toFixed(2)}
            </strong>
          </span>
          <span>
            IV:{" "}
            <strong style={{ color: "var(--bbg-secondary)" }}>
              {(inspectedBar.impliedVol * 100).toFixed(1)}%
            </strong>
          </span>
          {showSma && (
            <>
              <span style={{ color: "#FBBF24" }}>● SMA7</span>
              <span style={{ color: "#38BDF8" }}>● SMA20</span>
            </>
          )}
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <div className="w-full overflow-hidden px-1 py-1">
        <svg
          viewBox={`0 0 ${width} ${totalHeight}`}
          className="w-full h-auto select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal Price Grid */}
          {gridPrices.map((gp, idx) => {
            const y = yPrice(gp);
            return (
              <g key={idx}>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={width - rightPad}
                  y2={y}
                  stroke="var(--bbg-border)"
                  strokeDasharray="3 3"
                  strokeWidth={0.8}
                />
                <text
                  x={width - rightPad + 6}
                  y={y + 3.5}
                  fontSize="10"
                  fill="var(--bbg-muted)"
                  className="font-mono-num"
                >
                  ${gp.toFixed(gp >= 100 ? 0 : 1)}
                </text>
              </g>
            );
          })}

          {/* Separator between Price and IV Sub-panel */}
          <line
            x1={leftPad}
            y1={ivTop - 8}
            x2={width - rightPad}
            y2={ivTop - 8}
            stroke="var(--bbg-border)"
            strokeWidth={1}
          />
          <text
            x={leftPad + 4}
            y={ivTop + 5}
            fontSize="9.5"
            fill="var(--bbg-secondary)"
            className="font-mono-num"
          >
            IMPLIED VOLATILITY (IV %)
          </text>

          {/* Active Position Overlay Lines (Spot Entry, Perp Liquidation, Option Strikes!) */}
          {activeSpots.map((sp) => {
            if (sp.avgEntryPrice < minPrice || sp.avgEntryPrice > maxPrice)
              return null;
            const y = yPrice(sp.avgEntryPrice);
            return (
              <g key={sp.id}>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={width - rightPad}
                  y2={y}
                  stroke="#00E676"
                  strokeDasharray="5 3"
                  strokeWidth={1.1}
                />
                <text
                  x={leftPad + 6}
                  y={y - 3}
                  fontSize="9.5"
                  fill="#00E676"
                  className="font-mono-num"
                >
                  SPOT ENTRY ${sp.avgEntryPrice.toFixed(1)}
                </text>
              </g>
            );
          })}

          {activePerps.map((pp) => {
            if (
              pp.liquidationPrice < minPrice ||
              pp.liquidationPrice > maxPrice
            )
              return null;
            const y = yPrice(pp.liquidationPrice);
            return (
              <g key={pp.id}>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={width - rightPad}
                  y2={y}
                  stroke="#FF3B5C"
                  strokeDasharray="2 2"
                  strokeWidth={1.2}
                />
                <text
                  x={leftPad + 6}
                  y={y - 3}
                  fontSize="9.5"
                  fill="#FF3B5C"
                  className="font-mono-num"
                >
                  PERP LIQ ${pp.liquidationPrice.toFixed(1)}
                </text>
              </g>
            );
          })}

          {activeOptions.slice(0, 4).map((op) => {
            if (op.strike < minPrice || op.strike > maxPrice) return null;
            const y = yPrice(op.strike);
            const color = op.right === "PUT" ? "#F59E0B" : "#38BDF8";
            return (
              <g key={op.id}>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={width - rightPad}
                  y2={y}
                  stroke={color}
                  strokeDasharray="4 4"
                  strokeWidth={1}
                />
                <text
                  x={width - rightPad - 115}
                  y={y - 3}
                  fontSize="9"
                  fill={color}
                  className="font-mono-num"
                >
                  {op.side} {op.right} K=${op.strike}
                </text>
              </g>
            );
          })}

          {/* SMA Polylines */}
          {showSma && sma20Points && (
            <polyline
              fill="none"
              stroke="#38BDF8"
              strokeWidth={1.3}
              points={sma20Points}
              opacity={0.85}
            />
          )}
          {showSma && sma7Points && (
            <polyline
              fill="none"
              stroke="#FBBF24"
              strokeWidth={1.4}
              points={sma7Points}
              opacity={0.9}
            />
          )}

          {/* Candlesticks */}
          {bars.map((bar, idx) => {
            const cx = xIndex(idx);
            const isUp = bar.close >= bar.open;
            const color = isUp ? "var(--bbg-up)" : "var(--bbg-down)";
            const yHi = yPrice(bar.high);
            const yLo = yPrice(bar.low);
            const yOpen = yPrice(bar.open);
            const yClose = yPrice(bar.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyH = Math.max(2, Math.abs(yClose - yOpen));

            return (
              <g key={`${bar.day}_${idx}`}>
                {/* Campaign Start Day 1 Marker */}
                {bar.day === 1 && (
                  <line
                    x1={cx}
                    y1={priceTop}
                    x2={cx}
                    y2={ivTop + ivHeight}
                    stroke="var(--bbg-accent)"
                    strokeDasharray="2 4"
                    strokeWidth={0.9}
                    opacity={0.55}
                  />
                )}
                <line
                  x1={cx}
                  y1={yHi}
                  x2={cx}
                  y2={yLo}
                  stroke={color}
                  strokeWidth={1.3}
                />
                <rect
                  x={cx - candleWidth / 2}
                  y={bodyTop}
                  width={candleWidth}
                  height={bodyH}
                  fill={color}
                  rx={0.6}
                />
                {/* Invisible wide hover target */}
                <rect
                  x={cx - plotW / bars.length / 2}
                  y={priceTop}
                  width={plotW / bars.length}
                  height={totalHeight - priceTop}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}

          {/* Live Spot Price Line */}
          <line
            x1={leftPad}
            y1={yPrice(feed.spotPrice)}
            x2={width - rightPad}
            y2={yPrice(feed.spotPrice)}
            stroke="var(--bbg-accent)"
            strokeDasharray="2 2"
            strokeWidth={1}
          />
          <rect
            x={width - rightPad + 2}
            y={yPrice(feed.spotPrice) - 8}
            width={62}
            height={16}
            rx={2}
            fill="var(--bbg-accent)"
          />
          <text
            x={width - rightPad + 6}
            y={yPrice(feed.spotPrice) + 3.5}
            fontSize="10"
            fontWeight="bold"
            fill="#07090D"
            className="font-mono-num"
          >
            ${feed.spotPrice.toFixed(1)}
          </text>

          {/* IV Curve */}
          {ivPoints && (
            <polyline
              fill="none"
              stroke="var(--bbg-secondary)"
              strokeWidth={1.6}
              points={ivPoints}
            />
          )}
          <text
            x={width - rightPad + 6}
            y={yIv(feed.impliedVol * 100) + 3}
            fontSize="9.5"
            fill="var(--bbg-secondary)"
            className="font-mono-num"
          >
            {(feed.impliedVol * 100).toFixed(0)}%
          </text>

          {/* Crosshair vertical line */}
          {hoverIdx !== null && bars[hoverIdx] && (
            <g>
              <line
                x1={xIndex(hoverIdx)}
                y1={priceTop}
                x2={xIndex(hoverIdx)}
                y2={ivTop + ivHeight}
                stroke="var(--bbg-text)"
                strokeDasharray="2 2"
                strokeWidth={0.9}
                opacity={0.6}
              />
            </g>
          )}

          {/* X-Axis Day Labels */}
          {bars.map((b, idx) => {
            const step = Math.max(4, Math.floor(bars.length / 7));
            if (idx % step !== 0 && idx !== bars.length - 1) return null;
            return (
              <text
                key={`lbl_${idx}`}
                x={xIndex(idx)}
                y={totalHeight - 4}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--bbg-muted)"
                className="font-mono-num"
              >
                {b.day <= 0 ? `T${b.day}` : `Day ${b.day}`}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
