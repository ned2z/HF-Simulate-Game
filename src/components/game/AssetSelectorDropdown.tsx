"use client";

import {
  ASSET_VISUAL_COLORS,
  COMMODITIES,
  COMMODITY_ORDER,
} from "@/trade-system/commodities";
import {
  CommodityCode,
  CommodityMarketFeed,
  OHLCBar,
  PortfolioState,
} from "@/trade-system/types";
import {
  ChevronDown,
  Flame,
  Search,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";

interface AssetSelectorDropdownProps {
  selectedAsset: CommodityCode;
  feeds: Record<CommodityCode, CommodityMarketFeed>;
  portfolio: PortfolioState;
  activeNewsAssets: CommodityCode[];
  onSelectAsset: (asset: CommodityCode) => void;
}

type SectorFilter =
  | "ALL"
  | "NEWS"
  | "PRECIOUS_METAL"
  | "ENERGY"
  | "GRAIN"
  | "SOFT"
  | "INDUSTRIAL_METAL";

const SECTOR_TABS: Array<{ id: SectorFilter; label: string }> = [
  { id: "ALL", label: "ทั้งหมด (10)" },
  { id: "NEWS", label: "🔥 มีข่าววันนี้" },
  { id: "PRECIOUS_METAL", label: "โลหะมีค่า" },
  { id: "ENERGY", label: "พลังงาน" },
  { id: "GRAIN", label: "ธัญพืช" },
  { id: "SOFT", label: "Softs" },
  { id: "INDUSTRIAL_METAL", label: "อุตสาหกรรม" },
];

const REGIME_META: Record<
  CommodityMarketFeed["trendRegime"],
  { label: string; color: string; bg: string }
> = {
  BULLISH: {
    label: "BULLISH",
    color: "#00E676",
    bg: "rgba(0, 230, 118, 0.14)",
  },
  BEARISH: {
    label: "BEARISH",
    color: "#FF4766",
    bg: "rgba(255, 71, 102, 0.14)",
  },
  VOLATILE: {
    label: "VOLATILE",
    color: "#FF9900",
    bg: "rgba(255, 153, 0, 0.16)",
  },
  RANGING: {
    label: "RANGING",
    color: "#94A3B8",
    bg: "rgba(148, 163, 184, 0.14)",
  },
};

function MiniSparkline({ bars, isUp }: { bars: OHLCBar[]; isUp: boolean }) {
  const slice = bars.slice(-14);
  if (slice.length < 2) return null;
  const w = 68;
  const h = 24;
  const vals = slice.map((b) => b.close);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = Math.max(0.01, hi - lo);
  const pts = vals
    .map((v, i) => {
      const x = 2 + (i / (vals.length - 1)) * (w - 4);
      const y = h - 3 - ((v - lo) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0">
      <polyline
        fill="none"
        stroke={isUp ? "#00E676" : "#FF4766"}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export function AssetSelectorDropdown({
  selectedAsset,
  feeds,
  portfolio,
  activeNewsAssets,
  onSelectAsset,
}: AssetSelectorDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sectorFilter, setSectorFilter] = useState<SectorFilter>("ALL");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Close on click outside or Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    // Focus search input smoothly
    const timer = setTimeout(() => searchInputRef.current?.focus(), 40);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      clearTimeout(timer);
    };
  }, [isOpen]);

  // Count how many open positions exist per asset
  const positionCountByAsset = useMemo(() => {
    const counts: Partial<Record<CommodityCode, number>> = {};
    for (const s of portfolio.spots) {
      counts[s.asset] = (counts[s.asset] ?? 0) + 1;
    }
    for (const p of portfolio.perps) {
      counts[p.asset] = (counts[p.asset] ?? 0) + 1;
    }
    for (const o of portfolio.options) {
      counts[o.asset] = (counts[o.asset] ?? 0) + 1;
    }
    return counts;
  }, [portfolio]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COMMODITY_ORDER.filter((code) => {
      const spec = COMMODITIES[code];
      if (sectorFilter === "NEWS" && !activeNewsAssets.includes(code)) {
        return false;
      }
      if (
        sectorFilter !== "ALL" &&
        sectorFilter !== "NEWS" &&
        spec.sector !== sectorFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        code.toLowerCase().includes(q) ||
        spec.nameTh.toLowerCase().includes(q) ||
        spec.nameEn.toLowerCase().includes(q) ||
        spec.sectorTh.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, sectorFilter, activeNewsAssets]);

  const curSpec = COMMODITIES[selectedAsset];
  const curFeed = feeds[selectedAsset];
  const curTheme = ASSET_VISUAL_COLORS[selectedAsset];
  const curLastBar = curFeed.history[curFeed.history.length - 1];
  const curIsUp = curFeed.changePct >= 0;
  const curRegime = REGIME_META[curFeed.trendRegime];
  const curHasNews = activeNewsAssets.includes(selectedAsset);
  const curPosCount = positionCountByAsset[selectedAsset] ?? 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* =================================================================== */}
      {/* TRADING PLATFORM HEADER BAR (CLICK TO OPEN DROPDOWN)                */}
      {/* =================================================================== */}
      <div
        className="w-full rounded-xl border-2 px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 transition shadow-md"
        style={{
          backgroundColor: "var(--bbg-panel-alt)",
          borderColor: isOpen ? curTheme.hex : "var(--bbg-border)",
        }}
      >
        {/* Left: Clickable Market Pair Switcher Button */}
        <button
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          className="flex items-center gap-3 text-left cursor-pointer group pr-3 sm:border-r"
          style={{ borderColor: "var(--bbg-border)" }}
        >
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-xl font-bold shrink-0 border-2"
            style={{
              backgroundColor: curTheme.bgSoft,
              borderColor: curTheme.hex,
            }}
          >
            {curTheme.emoji}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="font-mono-num text-lg sm:text-xl font-extrabold tracking-wide"
                style={{ color: curTheme.hex }}
              >
                {selectedAsset}
                <span
                  className="text-sm font-semibold ml-1"
                  style={{ color: "var(--bbg-muted)" }}
                >
                  / USDF
                </span>
              </span>
              <span
                className="px-2 py-0.5 rounded-md text-xs font-bold flex items-center gap-1 border group-hover:brightness-125 transition"
                style={{
                  backgroundColor: "var(--bbg-panel-solid)",
                  borderColor: isOpen ? curTheme.hex : "var(--bbg-border)",
                  color: "var(--bbg-text)",
                }}
              >
                เปลี่ยนสินค้า
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs mt-0.5">
              <span className="font-semibold">{curSpec.nameTh}</span>
              <span style={{ color: "var(--bbg-muted)" }}>
                • {curSpec.sectorTh}
              </span>
              {curHasNews && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold flex items-center gap-0.5">
                  <Flame className="w-3 h-3" /> มีข่าววันนี้
                </span>
              )}
              {curPosCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-bold flex items-center gap-0.5">
                  <Wallet className="w-3 h-3" /> ถืออยู่ {curPosCount}
                </span>
              )}
            </div>
          </div>
        </button>

        {/* Right: Live Exchange Telemetry Strip (Spot, 1D Chg, H/L, IV, Funding, Regime) */}
        <div
          onClick={() => setIsOpen((o) => !o)}
          className="flex-1 flex flex-wrap items-center justify-between sm:justify-start gap-x-6 gap-y-2 font-mono-num cursor-pointer"
        >
          <div>
            <div
              className="text-xl sm:text-2xl font-extrabold leading-none"
              style={{
                color: curIsUp ? "var(--bbg-up)" : "var(--bbg-down)",
              }}
            >
              ${curFeed.spotPrice.toFixed(2)}
            </div>
            <div
              className="text-xs font-bold mt-0.5"
              style={{
                color: curIsUp ? "var(--bbg-up)" : "var(--bbg-down)",
              }}
            >
              {curIsUp ? "▲ +" : "▼ "}
              {curFeed.changePct.toFixed(2)}% (1D)
            </div>
          </div>

          {curLastBar && (
            <div className="text-xs">
              <div style={{ color: "var(--bbg-muted)" }}>ช่วงราคา 1D (L–H)</div>
              <div className="font-bold text-sm mt-0.5">
                ${curLastBar.low.toFixed(1)} – ${curLastBar.high.toFixed(1)}
              </div>
            </div>
          )}

          <div className="text-xs">
            <div style={{ color: "var(--bbg-muted)" }}>Implied Vol (IV)</div>
            <div
              className="font-bold text-sm mt-0.5"
              style={{ color: "var(--bbg-secondary)" }}
            >
              {(curFeed.impliedVol * 100).toFixed(1)}%
              <span
                className="ml-1 text-[11px] font-sans"
                style={{ color: "var(--bbg-muted)" }}
              >
                (ฐาน {(curSpec.baseAnnualVol * 100).toFixed(0)}%)
              </span>
            </div>
          </div>

          <div className="text-xs">
            <div style={{ color: "var(--bbg-muted)" }}>Perp Funding / วัน</div>
            <div
              className="font-bold text-sm mt-0.5"
              style={{
                color:
                  curFeed.fundingRateDaily >= 0
                    ? "var(--bbg-accent)"
                    : "var(--bbg-up)",
              }}
            >
              {curFeed.fundingRateDaily >= 0 ? "+" : ""}
              {(curFeed.fundingRateDaily * 100).toFixed(3)}%
            </div>
          </div>

          <div className="text-xs">
            <div style={{ color: "var(--bbg-muted)" }}>หน่วยสัญญา</div>
            <div className="font-bold text-sm mt-0.5">{curSpec.unitLabel}</div>
          </div>

          <div className="ml-auto hidden md:flex items-center gap-2">
            <span
              className="px-2.5 py-1 rounded-lg text-xs font-extrabold"
              style={{
                backgroundColor: curRegime.bg,
                color: curRegime.color,
              }}
            >
              {curRegime.label}
            </span>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* DROPDOWN POPOVER MARKET TABLE (PRO PLATFORM STYLE)                  */}
      {/* =================================================================== */}
      {isOpen && (
        <div
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 rounded-2xl border-2 shadow-2xl overflow-hidden animate-game-window"
          style={{
            backgroundColor: "var(--bbg-panel-solid)",
            borderColor: "var(--bbg-accent)",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.78)",
          }}
        >
          {/* Search Bar & Sector Filters */}
          <div
            className="p-3.5 border-b space-y-2.5"
            style={{
              backgroundColor: "var(--bbg-panel-alt)",
              borderColor: "var(--bbg-border)",
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--bbg-muted)" }}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาสินทรัพย์ เช่น GOLD, ทอง, น้ำมัน, COCOA, กาแฟ..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl border text-sm outline-none focus:border-amber-400"
                  style={{
                    backgroundColor: "var(--bbg-panel-solid)",
                    borderColor: "var(--bbg-border)",
                    color: "var(--bbg-text)",
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer opacity-70 hover:opacity-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer hover:bg-white/5"
                style={{ borderColor: "var(--bbg-border)" }}
              >
                ปิด (ESC)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {SECTOR_TABS.map((tab) => {
                const active = sectorFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSectorFilter(tab.id)}
                    className="px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition"
                    style={{
                      backgroundColor: active
                        ? "var(--bbg-accent)"
                        : "var(--bbg-panel-solid)",
                      borderColor: active
                        ? "var(--bbg-accent)"
                        : "var(--bbg-border)",
                      color: active ? "#05080F" : "var(--bbg-text)",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Market Pairs Table */}
          <div className="max-h-[410px] overflow-y-auto overflow-x-auto">
            {filteredAssets.length === 0 ? (
              <div
                className="p-8 text-center text-sm"
                style={{ color: "var(--bbg-muted)" }}
              >
                ไม่พบสินค้าโภคภัณฑ์ที่ตรงกับคำค้นหา &ldquo;{searchQuery}&rdquo;
              </div>
            ) : (
              <table className="w-full text-xs sm:text-sm font-mono-num border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr
                    className="border-b text-[11px] uppercase tracking-wider"
                    style={{
                      backgroundColor: "var(--bbg-panel-solid)",
                      borderColor: "var(--bbg-border)",
                      color: "var(--bbg-muted)",
                    }}
                  >
                    <th className="py-2.5 px-4 text-left">คู่สินค้า / กลุ่ม (Asset)</th>
                    <th className="py-2.5 px-3 text-center hidden md:table-cell">
                      กราฟ 14 วัน
                    </th>
                    <th className="py-2.5 px-3 text-right">ราคาล่าสุด (USD)</th>
                    <th className="py-2.5 px-3 text-right">เปลี่ยนแปลง 1D</th>
                    <th className="py-2.5 px-3 text-right">IV (%)</th>
                    <th className="py-2.5 px-3 text-right hidden lg:table-cell">
                      Funding / วัน
                    </th>
                    <th className="py-2.5 px-3 text-right hidden xl:table-cell">
                      ช่วงราคา (L – H)
                    </th>
                    <th className="py-2.5 px-4 text-center">สภาวะตลาด</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((code) => {
                    const spec = COMMODITIES[code];
                    const f = feeds[code];
                    const th = ASSET_VISUAL_COLORS[code];
                    const isSelected = code === selectedAsset;
                    const isUp = f.changePct >= 0;
                    const lastBar = f.history[f.history.length - 1];
                    const regime = REGIME_META[f.trendRegime];
                    const hasNews = activeNewsAssets.includes(code);
                    const posCount = positionCountByAsset[code] ?? 0;
                    const highIv = f.impliedVol > spec.baseAnnualVol * 1.18;

                    return (
                      <tr
                        key={code}
                        onClick={() => {
                          onSelectAsset(code);
                          setIsOpen(false);
                        }}
                        className="border-b cursor-pointer transition hover:bg-white/8"
                        style={{
                          borderColor: "var(--bbg-border)",
                          backgroundColor: isSelected
                            ? th.bgSoft
                            : "transparent",
                        }}
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 border"
                              style={{
                                backgroundColor: th.bgSoft,
                                borderColor: th.borderSoft,
                              }}
                            >
                              {th.emoji}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="font-extrabold text-sm"
                                  style={{ color: th.hex }}
                                >
                                  {code}
                                </span>
                                <span
                                  className="text-[11px]"
                                  style={{ color: "var(--bbg-muted)" }}
                                >
                                  /USDF
                                </span>
                                {hasNews && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-sans font-bold bg-amber-500/25 text-amber-300">
                                    NEWS
                                  </span>
                                )}
                                {posCount > 0 && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-sans font-bold bg-cyan-500/20 text-cyan-300">
                                    ถือ {posCount}
                                  </span>
                                )}
                              </div>
                              <div
                                className="text-xs font-sans truncate"
                                style={{ color: "var(--bbg-muted)" }}
                              >
                                {spec.nameTh} • {spec.unitLabel}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 hidden md:table-cell">
                          <div className="flex justify-center">
                            <MiniSparkline bars={f.history} isUp={isUp} />
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-right font-extrabold text-sm">
                          ${f.spotPrice.toFixed(2)}
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          <span
                            className="inline-block px-2 py-0.5 rounded font-bold text-xs"
                            style={{
                              color: isUp ? "var(--bbg-up)" : "var(--bbg-down)",
                              backgroundColor: isUp
                                ? "rgba(0, 230, 118, 0.14)"
                                : "rgba(255, 71, 102, 0.14)",
                            }}
                          >
                            {isUp ? "▲ +" : "▼ "}
                            {f.changePct.toFixed(2)}%
                          </span>
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          <div
                            className="font-bold"
                            style={{
                              color: highIv
                                ? "var(--bbg-accent)"
                                : "var(--bbg-secondary)",
                            }}
                          >
                            {(f.impliedVol * 100).toFixed(1)}%
                          </div>
                          {highIv && (
                            <div className="text-[10px] font-sans text-amber-300 flex items-center justify-end gap-0.5">
                              <Sparkles className="w-2.5 h-2.5" /> IV แพง
                            </div>
                          )}
                        </td>

                        <td
                          className="py-2.5 px-3 text-right hidden lg:table-cell text-xs"
                          style={{
                            color:
                              f.fundingRateDaily >= 0
                                ? "var(--bbg-muted)"
                                : "var(--bbg-up)",
                          }}
                        >
                          {f.fundingRateDaily >= 0 ? "+" : ""}
                          {(f.fundingRateDaily * 100).toFixed(3)}%
                        </td>

                        <td
                          className="py-2.5 px-3 text-right hidden xl:table-cell text-xs"
                          style={{ color: "var(--bbg-muted)" }}
                        >
                          {lastBar
                            ? `$${lastBar.low.toFixed(1)} – $${lastBar.high.toFixed(
                                1
                              )}`
                            : "—"}
                        </td>

                        <td className="py-2.5 px-4 text-center">
                          <span
                            className="px-2 py-0.5 rounded text-[11px] font-extrabold"
                            style={{
                              backgroundColor: regime.bg,
                              color: regime.color,
                            }}
                          >
                            {regime.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
