"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import {
  N54_HEADLINES,
  N54_BULLETINS,
  NEWS_CATEGORIES,
  NewsBulletin,
  NewsCategory,
} from "@/data/news";
import { TAPE_PROJECTS } from "@/data/tapes";
import { audio } from "@/lib/audio";
import { useCrtBend } from "@/lib/useCrtBend";

interface NewsViewProps {
  onBack: () => void;
  onSelectEpisode?: (episodeId: string) => void;
}

/**
 * N54 News Watch (Inspired by arcmarumo.com/news-watch).
 * Analog television news broadcast stream with rolling marquee headlines
 * and authentic in-universe Night City emergency bulletins.
 * Tuned with compact, responsive proportions for laptops and desktops.
 */
export function NewsView({ onBack, onSelectEpisode }: NewsViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | NewsCategory>("ALL");
  const [activeId, setActiveId] = useState<string>(N54_BULLETINS[0].id);
  const [autoCycle, setAutoCycle] = useState(false);

  // Apply authentic CRT curvature
  useCrtBend(0.09, containerRef);

  const filteredBulletins = useMemo(() => {
    if (categoryFilter === "ALL") return N54_BULLETINS;
    return N54_BULLETINS.filter((b) => b.category === categoryFilter);
  }, [categoryFilter]);

  const activeBulletin: NewsBulletin =
    filteredBulletins.find((b) => b.id === activeId) ||
    filteredBulletins[0] ||
    N54_BULLETINS[0];

  // Optional auto-cycle broadcast reel every 7 seconds
  useEffect(() => {
    if (!autoCycle || filteredBulletins.length <= 1) return;
    const timer = setInterval(() => {
      setActiveId((prev) => {
        const idx = filteredBulletins.findIndex((b) => b.id === prev);
        const next = filteredBulletins[(idx + 1) % filteredBulletins.length];
        return next ? next.id : prev;
      });
    }, 7000);
    return () => clearInterval(timer);
  }, [autoCycle, filteredBulletins]);

  // Keyboard cycling through dispatch archive
  useEffect(() => {
    const revealItem = (id: string) =>
      containerRef.current
        ?.querySelector(`[data-item="${id}"]`)
        ?.scrollIntoView({ block: "nearest" });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (filteredBulletins.length <= 1) return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;

      const idx = filteredBulletins.findIndex((b) => b.id === activeBulletin.id);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = filteredBulletins[(idx + 1) % filteredBulletins.length];
        if (next) {
          audio.playClick(1.1);
          setActiveId(next.id);
          revealItem(next.id);
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev =
          filteredBulletins[
            (idx - 1 + filteredBulletins.length) % filteredBulletins.length
          ];
        if (prev) {
          audio.playClick(1.1);
          setActiveId(prev.id);
          revealItem(prev.id);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [filteredBulletins, activeBulletin.id]);

  return (
    <div
      ref={containerRef}
      className="pj-view pj-scroll no-scrollbar select-none font-mono text-crt-phosphor"
      tabIndex={0}
    >
      <div className="max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6">
        {/* 1. BROADCAST TOP BANNER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-crt-phosphor/20 pb-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[9px] sm:text-[10px] text-crt-phosphor/60 tracking-widest uppercase">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)]" />
              </span>
              <span className="text-red-400 font-bold">[N54 NEWS LIVE]</span>
              <span>•</span>
              <span>CH-54 NIGHT CITY BROADCAST</span>
            </div>
            <h1 className="font-bit text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold leading-none text-crt-phosphor phosphor-glow uppercase tracking-tight">
              NIGHT CITY NEWS WATCH
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-[9px] sm:text-[10px] text-crt-phosphor/50 tracking-wider">
              FEED FREQUENCY: 142.85 MHZ
            </span>
            <button
              type="button"
              aria-pressed={autoCycle}
              onClick={() => {
                audio.playSwitch();
                setAutoCycle((prev) => !prev);
              }}
              className={`text-[9px] sm:text-[10px] font-bold tracking-wider transition-colors cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm ${
                autoCycle ? "text-emerald-400" : "text-crt-phosphor/65 hover:text-white"
              }`}
            >
              [ AUTO-CYCLE: {autoCycle ? "ON" : "OFF"} ]
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playClick(0.9);
                onBack();
              }}
              className="text-white hover:text-amber-400 font-bold tracking-wider transition-colors cursor-pointer text-[10px] sm:text-xs py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
            >
              [ ← RETURN / ESC ]
            </button>
          </div>
        </div>

        {/* 2. INFINITE ROLLING MARQUEE TICKERS (Compact Retro Stream, Hover-to-Pause) */}
        <div className="flex flex-col gap-1.5 overflow-hidden border-y border-crt-phosphor/30 py-2 sm:py-2.5 bg-black/40">
          {/* Ticker Row 1: Relaxed High-Priority Flash */}
          <div className="group flex overflow-hidden whitespace-nowrap text-[10px] sm:text-xs tracking-wider text-amber-300 font-bold uppercase cursor-pointer">
            <div className="flex animate-[marquee_72s_linear_infinite] group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused] gap-8 shrink-0">
              {N54_HEADLINES.map((h, i) => (
                <span key={`t1-${i}`} className="flex items-center gap-2.5">
                  <span className="text-red-500 font-black">[FLASH]</span>
                  <span>{h}</span>
                  <span className="text-crt-phosphor/40">•</span>
                </span>
              ))}
            </div>
            <div className="flex animate-[marquee_72s_linear_infinite] group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused] gap-8 shrink-0" aria-hidden="true">
              {N54_HEADLINES.map((h, i) => (
                <span key={`t1-dup-${i}`} className="flex items-center gap-2.5">
                  <span className="text-red-500 font-black">[FLASH]</span>
                  <span>{h}</span>
                  <span className="text-crt-phosphor/40">•</span>
                </span>
              ))}
            </div>
          </div>

          {/* Ticker Row 2: Pixel Font Marquee (Scaled for Laptops & Monitors) */}
          <div className="group flex overflow-hidden whitespace-nowrap text-base sm:text-lg md:text-2xl font-bit tracking-wide text-crt-phosphor uppercase cursor-pointer">
            <div className="flex animate-[marquee_92s_linear_infinite_reverse] group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused] gap-8 shrink-0">
              <span className="text-crt-phosphor phosphor-glow">ARASAKA TOWER ALERT &bull; MILITECH HIGHWAY PURSUIT &bull; SANTO DOMINGO INCIDENT &bull; PACIFICA BLACKOUT &bull; LUNAR FLIGHTS 250,000 ED &bull;</span>
              <span className="text-crt-phosphor phosphor-glow">MAX-TAC DISPATCH TO CORONADO BAY &bull; ACID RAIN WARNING PH 3.2 &bull; AFTERLIFE CONTRACTS OPEN &bull;</span>
            </div>
            <div className="flex animate-[marquee_92s_linear_infinite_reverse] group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused] gap-8 shrink-0" aria-hidden="true">
              <span className="text-crt-phosphor phosphor-glow">ARASAKA TOWER ALERT &bull; MILITECH HIGHWAY PURSUIT &bull; SANTO DOMINGO INCIDENT &bull; PACIFICA BLACKOUT &bull; LUNAR FLIGHTS 250,000 ED &bull;</span>
              <span className="text-crt-phosphor phosphor-glow">MAX-TAC DISPATCH TO CORONADO BAY &bull; ACID RAIN WARNING PH 3.2 &bull; AFTERLIFE CONTRACTS OPEN &bull;</span>
            </div>
          </div>
        </div>

        {/* 2.5 CATEGORY FILTER BAR */}
        <div className="flex flex-wrap items-center gap-2 border-b border-crt-phosphor/15 pb-2.5">
          {NEWS_CATEGORIES.map((cat) => {
            const isSelected = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  audio.playClick(1.0);
                  setCategoryFilter(cat.id);
                }}
                className={`text-[9px] sm:text-[10px] uppercase tracking-wider transition-colors cursor-pointer py-1 px-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm ${
                  isSelected
                    ? "text-amber-400 font-bold phosphor-glow border-b border-amber-400"
                    : "text-crt-phosphor/55 hover:text-white"
                }`}
              >
                [{cat.label}]
              </button>
            );
          })}
        </div>

        {/* 3. SPLIT EDITORIAL: Featured Incident + Dispatch Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left Column: Active Highlighted Bulletin */}
          <div className="lg:col-span-7 flex flex-col gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2 text-[9px] sm:text-[10px] text-crt-phosphor/60 tracking-widest uppercase">
              <span className="text-red-400 font-bold">[{activeBulletin.category}]</span>
              <span>•</span>
              <span>{activeBulletin.timestamp}</span>
              <span>•</span>
              <span className="text-crt-phosphor/40">{activeBulletin.source}</span>
            </div>

            <h2 className="font-bit text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold leading-[0.96] text-crt-phosphor phosphor-glow uppercase tracking-tight">
              {activeBulletin.headline}
            </h2>

            <p className="text-[11px] sm:text-xs md:text-[13px] text-crt-phosphor/85 leading-relaxed font-mono pt-1">
              {activeBulletin.body}
            </p>

            <div className="border-t border-crt-phosphor/20 pt-3 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-[10px] text-crt-phosphor/60">
              <span>STATUS: UNCONFIRMED DISPATCH • CORONADO RELAY</span>
              {activeBulletin.relatedTapeId && onSelectEpisode ? (() => {
                const relatedTape = TAPE_PROJECTS.find(
                  (t) => t.id === activeBulletin.relatedTapeId
                );
                if (!relatedTape) return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      audio.playClick(1.2);
                      onSelectEpisode(relatedTape.id);
                    }}
                    className="text-amber-400 hover:text-white font-bold uppercase tracking-wider cursor-pointer py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
                  >
                    [ OPEN SHARD: {relatedTape.code} {relatedTape.title} ↗ ]
                  </button>
                );
              })() : (
                <span className="text-amber-400 font-bold">RESTRICTED FOR PUBLIC RELEASE</span>
              )}
            </div>
          </div>

          {/* Right Column: Bulletin Selector Reel */}
          <div className="lg:col-span-5 flex flex-col gap-1.5">
            <span className="text-[9px] sm:text-[10px] text-crt-phosphor/40 tracking-widest uppercase mb-0.5">
              [DISPATCH ARCHIVE • {filteredBulletins.length} LOGS]
            </span>

            <div className="space-y-1.5">
              {filteredBulletins.map((b) => {
                const isSelected = activeBulletin.id === b.id;

                return (
                  <button
                    key={b.id}
                    data-item={b.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      audio.playClick(1.1);
                      setActiveId(b.id);
                    }}
                    className={`w-full text-left py-1.5 px-2 transition-all cursor-pointer border-l-2 border-b border-b-crt-phosphor/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 ${
                      isSelected
                        ? "text-white phosphor-glow bg-white/[0.05] border-l-amber-400 pl-2.5"
                        : "text-crt-phosphor/60 hover:text-white hover:bg-white/[0.015] border-l-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[8px] sm:text-[9px] tracking-wider mb-0.5">
                      <div className="flex items-center gap-1.5">
                        {isSelected && <span className="text-amber-400 font-bold">►</span>}
                        <span className="font-bold text-amber-300">[{b.category}]</span>
                      </div>
                      <span className="text-crt-phosphor/50">{b.timestamp}</span>
                    </div>
                    <h3 className="font-bit text-sm sm:text-base md:text-lg font-bold uppercase leading-tight line-clamp-1">
                      {b.headline}
                    </h3>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
