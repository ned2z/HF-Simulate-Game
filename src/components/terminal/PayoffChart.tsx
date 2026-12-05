"use client";

import { PayoffAnalysisResult } from "@/trade-system/black-scholes";
import React, { useState } from "react";

interface PayoffChartProps {
  analysis: PayoffAnalysisResult;
  spotPrice: number;
  assetCode: string;
}

export function PayoffChart({
  analysis,
  spotPrice,
  assetCode,
}: PayoffChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const pts = analysis.points;
  const width = 620;
  const height = 225;
  const padL = 52;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  if (pts.length === 0) {
    return null;
  }

  const allY = pts.flatMap((p) => [p.expiryPnl, p.midLifePnl, 0]);
  const rawMinY = Math.min(...allY);
  const rawMaxY = Math.max(...allY);
  const spanY = Math.max(20, rawMaxY - rawMinY);
  const minY = rawMinY - spanY * 0.14;
  const maxY = rawMaxY + spanY * 0.14;

  const minX = pts[0].underlyingPrice;
  const maxX = pts[pts.length - 1].underlyingPrice;

  const toX = (px: number) =>
    padL + ((px - minX) / Math.max(0.01, maxX - minX)) * plotW;
  const toY = (pnl: number) =>
    padT + plotH - ((pnl - minY) / Math.max(0.01, maxY - minY)) * plotH;

  const zeroY = toY(0);
  const spotX = toX(spotPrice);

  const expiryPolyline = pts
    .map((p) => `${toX(p.underlyingPrice)},${toY(p.expiryPnl)}`)
    .join(" ");
  const midPolyline = pts
    .map((p) => `${toX(p.underlyingPrice)},${toY(p.midLifePnl)}`)
    .join(" ");

  const activePoint =
    hoverIdx !== null && pts[hoverIdx]
      ? pts[hoverIdx]
      : pts[Math.floor(pts.length / 2)];

  return (
    <div
      className="rounded border p-2.5"
      style={{
        backgroundColor: "var(--bbg-panel-alt)",
        borderColor: "var(--bbg-border)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
        <div className="flex items-center gap-3 font-mono-num">
          <span className="font-bold" style={{ color: "var(--bbg-accent)" }}>
            PAYOFF SIMULATOR ({assetCode})
          </span>
          <span style={{ color: "var(--bbg-up)" }}>━ วันหมดอายุ (At Expiry)</span>
          <span style={{ color: "var(--bbg-secondary)" }}>
            ┅ ระหว่างถือ (T+50% BS)
          </span>
        </div>
        {activePoint && (
          <div className="font-mono-num flex items-center gap-3">
            <span>
              ถ้าราคา = <strong>${activePoint.underlyingPrice.toFixed(1)}</strong> (
              {activePoint.pctMove >= 0 ? "+" : ""}
              {activePoint.pctMove.toFixed(1)}%)
            </span>
            <span
              className="font-bold"
              style={{
                color:
                  activePoint.expiryPnl >= 0
                    ? "var(--bbg-up)"
                    : "var(--bbg-down)",
              }}
            >
              P&L วันหมดอายุ: {activePoint.expiryPnl >= 0 ? "+" : ""}$
              {activePoint.expiryPnl.toFixed(2)}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Profit / Loss Zone Tints */}
        {zeroY > padT && zeroY < padT + plotH && (
          <>
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={zeroY - padT}
              fill="rgba(0, 230, 118, 0.04)"
            />
            <rect
              x={padL}
              y={zeroY}
              width={plotW}
              height={padT + plotH - zeroY}
              fill="rgba(255, 59, 92, 0.04)"
            />
          </>
        )}

        {/* Zero P&L Horizontal Line */}
        <line
          x1={padL}
          y1={zeroY}
          x2={width - padR}
          y2={zeroY}
          stroke="var(--bbg-muted)"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
        <text
          x={padL - 6}
          y={zeroY + 3.5}
          textAnchor="end"
          fontSize="9.5"
          fill="var(--bbg-muted)"
          className="font-mono-num"
        >
          $0
        </text>

        {/* Max / Min Y Labels */}
        <text
          x={padL - 6}
          y={padT + 8}
          textAnchor="end"
          fontSize="9.5"
          fill="var(--bbg-up)"
          className="font-mono-num"
        >
          +${Math.max(0, rawMaxY).toFixed(0)}
        </text>
        <text
          x={padL - 6}
          y={padT + plotH - 2}
          textAnchor="end"
          fontSize="9.5"
          fill="var(--bbg-down)"
          className="font-mono-num"
        >
          -${Math.abs(Math.min(0, rawMinY)).toFixed(0)}
        </text>

        {/* Current Spot Vertical Marker */}
        <line
          x1={spotX}
          y1={padT}
          x2={spotX}
          y2={padT + plotH}
          stroke="var(--bbg-accent)"
          strokeDasharray="3 3"
          strokeWidth={1.1}
        />
        <text
          x={spotX}
          y={padT + 10}
          textAnchor="middle"
          fontSize="9.5"
          fill="var(--bbg-accent)"
          className="font-mono-num"
        >
          Spot ${spotPrice.toFixed(0)}
        </text>

        {/* Breakeven Dots */}
        {analysis.breakevenPrices.map((be, i) => {
          if (be < minX || be > maxX) return null;
          const bx = toX(be);
          return (
            <g key={i}>
              <circle
                cx={bx}
                cy={zeroY}
                r={4}
                fill="#FBBF24"
                stroke="#07090D"
                strokeWidth={1}
              />
              <text
                x={bx}
                y={zeroY - 7}
                textAnchor="middle"
                fontSize="9"
                fill="#FBBF24"
                className="font-mono-num"
              >
                BE ${be.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Mid-life Black-Scholes Curve */}
        <polyline
          fill="none"
          stroke="var(--bbg-secondary)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          points={midPolyline}
        />

        {/* Expiry Payoff Curve */}
        <polyline
          fill="none"
          stroke="var(--bbg-up)"
          strokeWidth={2.2}
          points={expiryPolyline}
        />

        {/* Hover Cursor */}
        {hoverIdx !== null && pts[hoverIdx] && (
          <g>
            <line
              x1={toX(pts[hoverIdx].underlyingPrice)}
              y1={padT}
              x2={toX(pts[hoverIdx].underlyingPrice)}
              y2={padT + plotH}
              stroke="var(--bbg-text)"
              strokeWidth={0.9}
              opacity={0.7}
            />
            <circle
              cx={toX(pts[hoverIdx].underlyingPrice)}
              cy={toY(pts[hoverIdx].expiryPnl)}
              r={4}
              fill={
                pts[hoverIdx].expiryPnl >= 0
                  ? "var(--bbg-up)"
                  : "var(--bbg-down)"
              }
            />
          </g>
        )}

        {/* Interactive Hover Columns */}
        {pts.map((pt, idx) => (
          <rect
            key={idx}
            x={toX(pt.underlyingPrice) - plotW / pts.length / 2}
            y={padT}
            width={plotW / pts.length}
            height={plotH}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(idx)}
          />
        ))}

        {/* X-Axis Labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
          const px = minX + r * (maxX - minX);
          return (
            <text
              key={i}
              x={toX(px)}
              y={height - 6}
              textAnchor="middle"
              fontSize="9.5"
              fill="var(--bbg-muted)"
              className="font-mono-num"
            >
              ${px.toFixed(0)}
            </text>
          );
        })}
      </svg>

      {/* Key Strategy Risk Numbers */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 mt-1 border-t text-xs font-mono-num"
        style={{ borderColor: "var(--bbg-border)" }}
      >
        <div>
          <span style={{ color: "var(--bbg-muted)" }}>กำไรสูงสุด (Max Profit): </span>
          <strong style={{ color: "var(--bbg-up)" }}>
            {analysis.maxProfit === "UNLIMITED"
              ? "ไม่จำกัด (Unlimited)"
              : `+$${analysis.maxProfit.toFixed(2)}`}
          </strong>
        </div>
        <div>
          <span style={{ color: "var(--bbg-muted)" }}>ขาดทุนสูงสุด (Max Loss): </span>
          <strong style={{ color: "var(--bbg-down)" }}>
            {analysis.maxLoss === "UNLIMITED"
              ? "ไม่จำกัด!"
              : `$${analysis.maxLoss.toFixed(2)}`}
          </strong>
        </div>
        <div>
          <span style={{ color: "var(--bbg-muted)" }}>จุดคุ้มทุน (Breakeven): </span>
          <strong>
            {analysis.breakevenPrices.length > 0
              ? analysis.breakevenPrices.map((b) => `$${b}`).join(", ")
              : "—"}
          </strong>
        </div>
        <div>
          <span style={{ color: "var(--bbg-muted)" }}>Greeks สุทธิ: </span>
          <span>
            Δ {analysis.netGreeks.delta.toFixed(2)} | Θ{" "}
            {analysis.netGreeks.theta.toFixed(2)}/d
          </span>
        </div>
      </div>
    </div>
  );
}
