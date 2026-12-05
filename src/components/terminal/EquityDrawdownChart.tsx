"use client";

import { DailyNavSnapshot } from "@/trade-system/types";
import React from "react";

interface EquityDrawdownChartProps {
  history: DailyNavSnapshot[];
  initialCapital: number;
}

export function EquityDrawdownChart({
  history,
  initialCapital,
}: EquityDrawdownChartProps) {
  const width = 680;
  const navTop = 16;
  const navH = 135;
  const ddTop = 172;
  const ddH = 62;
  const totalH = 252;
  const padL = 58;
  const padR = 18;
  const plotW = width - padL - padR;

  const snaps = history.length > 0 ? history : [
    {
      day: 0,
      navUsd: initialCapital,
      cashUsd: initialCapital,
      drawdownPct: 0,
      dailyReturnPct: 0,
      spotExposureUsd: 0,
      perpNotionalUsd: 0,
      optionNetValueUsd: 0,
      benchmarkNavUsd: initialCapital,
    },
  ];

  const allNavs = snaps.flatMap((s) => [
    s.navUsd,
    s.benchmarkNavUsd,
    initialCapital,
  ]);
  const minNav = Math.min(...allNavs) * 0.985;
  const maxNav = Math.max(...allNavs) * 1.015;
  const maxDd = Math.max(5, ...snaps.map((s) => s.drawdownPct)) * 1.15;

  const toX = (idx: number) => {
    if (snaps.length <= 1) return padL + plotW / 2;
    return padL + (idx / (snaps.length - 1)) * plotW;
  };

  const toYNav = (val: number) =>
    navTop + navH - ((val - minNav) / Math.max(1, maxNav - minNav)) * navH;

  const toYDd = (ddPct: number) =>
    ddTop + (ddPct / Math.max(0.5, maxDd)) * ddH;

  const navPoints = snaps
    .map((s, i) => `${toX(i)},${toYNav(s.navUsd)}`)
    .join(" ");
  const benchPoints = snaps
    .map((s, i) => `${toX(i)},${toYNav(s.benchmarkNavUsd)}`)
    .join(" ");

  const ddPolygon = [
    `${toX(0)},${ddTop}`,
    ...snaps.map((s, i) => `${toX(i)},${toYDd(s.drawdownPct)}`),
    `${toX(snaps.length - 1)},${ddTop}`,
  ].join(" ");

  return (
    <div
      className="rounded border p-3"
      style={{
        backgroundColor: "var(--bbg-panel)",
        borderColor: "var(--bbg-border)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs font-mono-num">
        <span className="font-bold" style={{ color: "var(--bbg-accent)" }}>
          HEDGE FUND EQUITY CURVE & UNDERWATER DRAWDOWN (USD)
        </span>
        <div className="flex items-center gap-3">
          <span style={{ color: "var(--bbg-up)" }}>━ กองทุนของคุณ (Fund NAV)</span>
          <span style={{ color: "var(--bbg-muted)" }}>
            ┅ ดัชนีโภคภัณฑ์ 10 ชนิด (Benchmark)
          </span>
          <span style={{ color: "var(--bbg-down)" }}>■ Drawdown %</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${totalH}`} className="w-full h-auto">
        {/* Initial Capital Baseline */}
        <line
          x1={padL}
          y1={toYNav(initialCapital)}
          x2={width - padR}
          y2={toYNav(initialCapital)}
          stroke="var(--bbg-border)"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        <text
          x={padL - 6}
          y={toYNav(initialCapital) + 3}
          textAnchor="end"
          fontSize="9.5"
          fill="var(--bbg-muted)"
          className="font-mono-num"
        >
          $100k
        </text>
        <text
          x={padL - 6}
          y={navTop + 8}
          textAnchor="end"
          fontSize="9.5"
          fill="var(--bbg-up)"
          className="font-mono-num"
        >
          ${(maxNav / 1000).toFixed(1)}k
        </text>
        <text
          x={padL - 6}
          y={navTop + navH}
          textAnchor="end"
          fontSize="9.5"
          fill="var(--bbg-muted)"
          className="font-mono-num"
        >
          ${(minNav / 1000).toFixed(1)}k
        </text>

        {/* Benchmark Curve */}
        {snaps.length > 1 && (
          <polyline
            fill="none"
            stroke="var(--bbg-muted)"
            strokeDasharray="4 3"
            strokeWidth={1.3}
            points={benchPoints}
          />
        )}

        {/* Fund NAV Curve */}
        {snaps.length > 1 ? (
          <polyline
            fill="none"
            stroke="var(--bbg-up)"
            strokeWidth={2.2}
            points={navPoints}
          />
        ) : (
          <circle
            cx={toX(0)}
            cy={toYNav(snaps[0].navUsd)}
            r={4}
            fill="var(--bbg-up)"
          />
        )}

        {/* Drawdown Panel Divider */}
        <line
          x1={padL}
          y1={ddTop}
          x2={width - padR}
          y2={ddTop}
          stroke="var(--bbg-border)"
          strokeWidth={1}
        />
        <text
          x={padL - 6}
          y={ddTop + 8}
          textAnchor="end"
          fontSize="9"
          fill="var(--bbg-muted)"
          className="font-mono-num"
        >
          0%
        </text>
        <text
          x={padL - 6}
          y={ddTop + ddH}
          textAnchor="end"
          fontSize="9"
          fill="var(--bbg-down)"
          className="font-mono-num"
        >
          -{maxDd.toFixed(1)}%
        </text>

        {/* Underwater Drawdown Area */}
        {snaps.length > 1 && (
          <polygon
            points={ddPolygon}
            fill="rgba(255, 59, 92, 0.24)"
            stroke="var(--bbg-down)"
            strokeWidth={1.2}
          />
        )}

        {/* Day Markers */}
        {snaps.map((s, i) => {
          const step = Math.max(1, Math.ceil(snaps.length / 6));
          if (i % step !== 0 && i !== snaps.length - 1) return null;
          return (
            <text
              key={i}
              x={toX(i)}
              y={totalH - 4}
              textAnchor="middle"
              fontSize="9.5"
              fill="var(--bbg-muted)"
              className="font-mono-num"
            >
              Day {s.day}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
