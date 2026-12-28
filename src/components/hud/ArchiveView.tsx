"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, CSSProperties } from "react";
import { motion } from "motion/react";
import { TAPE_PROJECTS, ARCHIVE_CATEGORIES, ArchiveCategoryFilter } from "@/data/tapes";
import { audio } from "@/lib/audio";
import { useCrtBend } from "@/lib/useCrtBend";
import Floating, { FloatingElement } from "@/components/ui/parallax-floating";

interface ArchiveViewProps {
  onBack: () => void;
  onSelectProject: (index: number) => void;
}

// Horizontal anchors: the inner column always starts past the outer tape, so narrow screens don't stack them.
const OUTER = "max(6px, calc(6% - 12px))";
const INNER = "max(20%, calc(max(6px, 6% - 12px) + var(--tape-w) * 1.1))";

// Floating constellation, placed inside .archive-void (the area between header and footer).
// Rows anchor to its top, middle and bottom, leaving room for the parallax drift.
const SHARD_COORDINATES: { pos: CSSProperties; depth: number; rotY: number; rotX: number; rotate: number }[] = [
  { pos: { top: "4%", left: OUTER }, depth: 1.4, rotY: 14, rotX: -10, rotate: -3 },     // EP.01 - Top Left Outer
  { pos: { top: "7%", left: INNER }, depth: 2.2, rotY: 8, rotX: -7, rotate: 2 },       // EP.02 - Top Left Inner
  { pos: { top: "4%", right: INNER }, depth: 0.9, rotY: -8, rotX: -7, rotate: -2 },    // EP.03 - Top Right Inner
  { pos: { top: "6%", right: OUTER }, depth: 1.8, rotY: -14, rotX: -10, rotate: 3 },    // EP.04 - Top Right Outer
  { pos: { top: "37%", left: "4%" }, depth: 2.6, rotY: 17, rotX: 0, rotate: -2 },      // EP.05 - Mid Left Edge
  { pos: { top: "38%", right: "4%" }, depth: 2.2, rotY: -17, rotX: 0, rotate: 2 },     // EP.06 - Mid Right Edge
  { pos: { bottom: "5%", left: OUTER }, depth: 1.6, rotY: 14, rotX: 9, rotate: 2 },     // EP.07 - Bottom Left Outer
  { pos: { bottom: "3%", left: INNER }, depth: 0.7, rotY: 8, rotX: 7, rotate: -2 },    // EP.08 - Bottom Left Inner
  { pos: { bottom: "7%", right: INNER }, depth: 2.4, rotY: -8, rotX: 7, rotate: 3 },   // EP.09 - Bottom Right Inner
  { pos: { bottom: "5%", right: OUTER }, depth: 1.8, rotY: -14, rotX: 9, rotate: -2 },  // EP.10 - Bottom Right Outer
];

const ArchiveVoid = memo(function ArchiveVoid({
  matchedIds,
  onSelectProject,
  onHoverChange,
}: {
  matchedIds: Set<string>;
  onSelectProject: (index: number) => void;
  onHoverChange: (index: number | null) => void;
}) {
  return (
    <Floating
      sensitivity={-0.6}
      easingFactor={0.06}
      className="[perspective:1200px] [transform-style:preserve-3d]"
    >
      {TAPE_PROJECTS.map((tape, idx) => {
        const coord = SHARD_COORDINATES[idx];
        const isMatch = matchedIds.has(tape.id);

        return (
          <FloatingElement
            key={tape.id}
            depth={coord.depth}
            className={`transition-opacity duration-500 [transform-style:preserve-3d] ${
              isMatch ? "opacity-100" : "opacity-20 pointer-events-none"
            }`}
            style={coord.pos}
          >
            <button
              type="button"
              disabled={!isMatch}
              aria-label={`Play ${tape.code} ${tape.title}`}
              onClick={() => {
                audio.playClick(1.2);
                onSelectProject(idx);
              }}
              onMouseEnter={() => {
                audio.playClick(1.4);
                onHoverChange(idx);
              }}
              onMouseLeave={() => {
                onHoverChange(null);
              }}
              onFocus={() => {
                onHoverChange(idx);
              }}
              onBlur={() => {
                onHoverChange(null);
              }}
              style={{
                transform: `perspective(1000px) rotateY(${coord.rotY}deg) rotateX(${coord.rotX}deg) rotateZ(${coord.rotate}deg)`,
                transformStyle: "preserve-3d",
              }}
              className="group relative cursor-pointer select-none will-change-transform active:scale-95 text-left bg-transparent border-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm"
            >
              {/* Physical VHS Mini Sleeve Poster (Option 3: Analog Plastic Gloss Sheen, zero physical scale) */}
              <div className="relative w-[var(--tape-w)] aspect-[130/196] bg-[#141210] rounded-sm border border-crt-phosphor/30 group-hover:border-crt-phosphor/90 overflow-hidden transition-[border-color,box-shadow] duration-300 shadow-[0_15px_35px_rgba(0,0,0,0.85)] group-hover:shadow-[0_18px_45px_rgba(0,0,0,0.95)]">
                <img
                  src={`/tapes/${tape.id}-front.webp?v=${tape.wearSeed}`}
                  alt={tape.title}
                  className="w-full h-full object-cover rounded-sm pointer-events-none transition-[filter] duration-300 contrast-[1.05] brightness-95 group-hover:contrast-[1.15] group-hover:brightness-105"
                />

                {/* 1. Base Subtle Ambient Sheen */}
                <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 pointer-events-none" />

                {/* 2. Analog Physical Plastic Gloss Reflection (Sweeps across on hover) */}
                <div
                  className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-white/30 pointer-events-none transition-opacity duration-300 opacity-0 group-hover:opacity-100"
                  style={{ mixBlendMode: "overlay" }}
                />

                {/* 3. Shard Play Tag Overlay */}
                <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between text-[8px] font-mono tracking-wider">
                  <span className="font-bold text-white/70 group-hover:text-white group-hover:phosphor-glow transition-colors duration-200">
                    {tape.code}
                  </span>
                  <span className="font-bold text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200">
                    PLAY ↗
                  </span>
                </div>
              </div>
            </button>
          </FloatingElement>
        );
      })}
    </Floating>
  );
});

/**
 * Cyberpunk: Edgerunners Cinematic Floating Vault (Option A).
 * Replaces linear scrolling with an authentic floating 3D cyberspace void.
 * Braindance shards drift with varied parallax depth around a central CRT HUD.
 */
export function ArchiveView({ onBack, onSelectProject }: ArchiveViewProps) {
  const [filter, setFilter] = useState<ArchiveCategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"void" | "grid">("void");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Apply authentic CRT barrel distortion curvature
  useCrtBend(0.09, containerRef);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if (e.key === "/" && !inInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleHoverChange = useCallback((idx: number | null) => {
    setHoveredIndex((prev) => (prev === idx ? prev : idx));
  }, []);

  const matchedTapes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TAPE_PROJECTS.filter((t) => {
      if (filter !== "all" && t.categoryFilter !== filter) return false;
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.headline.toLowerCase().includes(q) ||
        t.role.toLowerCase().includes(q) ||
        t.client.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [filter, query]);

  const matchedIds = useMemo(
    () => new Set(matchedTapes.map((t) => t.id)),
    [matchedTapes]
  );

  const activeCount = matchedTapes.length;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 select-none font-mono text-crt-phosphor overflow-hidden"
      tabIndex={0}
    >
      {/* 1. CENTRAL COMMAND HUD (Visible in 3D Void mode) */}
      {viewMode === "void" && (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="absolute inset-0 pointer-events-none z-30 flex flex-col items-center justify-center p-4 text-center"
      >
        <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-crt-phosphor/60 tracking-widest uppercase">
            <span className="text-amber-400 font-bold">[VAULT • SHARD MATRIX]</span>
            <span>•</span>
            <span className="text-crt-phosphor/80">TOTAL 10 REELS</span>
          </div>

          <h1 className="font-bit text-3xl sm:text-5xl md:text-6xl font-bold leading-none tracking-tight text-crt-phosphor phosphor-glow uppercase">
            BRAINDANCE VAULT
          </h1>

          {/* Locked height prevents any layout shift on hover */}
          <div className="h-10 flex flex-col items-center justify-center text-[11px] sm:text-xs text-crt-phosphor/85 font-mono tracking-wider uppercase px-2">
            {hoveredIndex !== null && TAPE_PROJECTS[hoveredIndex] ? (
              <>
                <span className="text-amber-400 font-bold phosphor-glow truncate max-w-full">
                  READY TO INITIALIZE: [{TAPE_PROJECTS[hoveredIndex].code} • {TAPE_PROJECTS[hoveredIndex].title}]
                </span>
                <span className="text-[9px] sm:text-[10px] text-crt-phosphor/60 truncate max-w-full">
                  {TAPE_PROJECTS[hoveredIndex].meta.duration} • {TAPE_PROJECTS[hoveredIndex].client}
                </span>
              </>
            ) : (
              <span>SELECT A SHARD TO INITIATE PLAYBACK</span>
            )}
          </div>

          {/* Interactive Category Filter Toggles */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-1">
            {ARCHIVE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={filter === cat.id}
                onClick={() => {
                  audio.playClick(1.0);
                  setFilter(cat.id);
                }}
                className={`text-[10px] sm:text-[11px] uppercase tracking-wider transition-all cursor-pointer py-1 px-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm ${
                  filter === cat.id
                    ? "text-amber-400 font-bold phosphor-glow border-b border-amber-400"
                    : "text-crt-phosphor/50 hover:text-white"
                }`}
              >
                [{cat.label}]
              </button>
            ))}
          </div>

          {/* Search Shards Input */}
          <div className="pointer-events-auto flex items-center justify-center gap-2 pt-1 w-full max-w-xs">
            <label htmlFor="archive-search" className="sr-only">
              Search braindance shards
            </label>
            <input
              id="archive-search"
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="SEARCH EPISODE / CHARACTER / TAG ( / )"
              className="w-full bg-black/60 border border-crt-phosphor/25 focus:border-amber-400/80 px-2.5 py-1 text-[10px] sm:text-[11px] text-crt-phosphor placeholder:text-crt-phosphor/35 uppercase tracking-wider text-center focus:outline-none rounded-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  audio.playClick(0.9);
                  setQuery("");
                }}
                className="text-[10px] text-crt-phosphor/60 hover:text-white cursor-pointer py-1 px-1 shrink-0"
                aria-label="Clear shard search"
              >
                [CLR]
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 pt-0.5 text-[9px] sm:text-[10px] text-crt-phosphor/40">
            {activeCount > 0 ? (
              <span>SHOWING {activeCount} OF {TAPE_PROJECTS.length} SHARDS</span>
            ) : (
              <div className="pointer-events-auto flex items-center gap-2">
                <span className="text-red-400 font-bold">NO SHARDS MATCH QUERY</span>
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick(1.0);
                    setFilter("all");
                    setQuery("");
                  }}
                  className="text-amber-400 hover:text-white font-bold uppercase tracking-wider cursor-pointer underline underline-offset-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70"
                >
                  [RESET]
                </button>
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-3 mt-1">
            <button
              type="button"
              onClick={() => {
                audio.playSwitch();
                setViewMode((prev) => (prev === "void" ? "grid" : "void"));
              }}
              className="text-crt-phosphor/75 hover:text-amber-400 font-bold tracking-wider transition-colors cursor-pointer text-[10px] sm:text-xs py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
              aria-label="Toggle between 3D Void and Grid archive layout"
            >
              [ VIEW: {viewMode === "void" ? "3D VOID" : "GRID"} ]
            </button>

            <button
              type="button"
              onClick={() => {
                audio.playClick(0.9);
                onBack();
              }}
              className="text-white/70 hover:text-amber-400 font-bold tracking-wider transition-colors cursor-pointer text-[10px] sm:text-xs py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
            >
              [ ← RETURN TO REELS / ESC ]
            </button>
          </div>
        </div>
      </motion.div>
      )}

      {/* 2. 3D FLOATING PARALLAX VOID OR COMPACT GRID */}
      {viewMode === "void" ? (
        <div className="archive-void">
          <ArchiveVoid
            matchedIds={matchedIds}
            onSelectProject={onSelectProject}
            onHoverChange={handleHoverChange}
          />
        </div>
      ) : (
        <div className="absolute inset-0 z-30 overflow-y-auto no-scrollbar px-[var(--margin)] pt-[calc(var(--pj-top)+12px)] pb-[calc(var(--pj-bottom)+24px)] bg-[#09090b]/95">
          <div className="max-w-5xl mx-auto flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-crt-phosphor/20 pb-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {ARCHIVE_CATEGORIES.map((cat) => (
                  <button
                    key={`grid-${cat.id}`}
                    type="button"
                    aria-pressed={filter === cat.id}
                    onClick={() => {
                      audio.playClick(1.0);
                      setFilter(cat.id);
                    }}
                    className={`text-[10px] sm:text-[11px] uppercase tracking-wider cursor-pointer py-1 px-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm ${
                      filter === cat.id
                        ? "text-amber-400 font-bold phosphor-glow border-b border-amber-400"
                        : "text-crt-phosphor/55 hover:text-white"
                    }`}
                  >
                    [{cat.label}]
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    audio.playSwitch();
                    setViewMode("void");
                  }}
                  className="text-amber-400 hover:text-white font-bold tracking-wider text-[10px] sm:text-xs cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
                >
                  [ VIEW: 3D VOID ]
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick(0.9);
                    onBack();
                  }}
                  className="text-white/75 hover:text-amber-400 font-bold tracking-wider text-[10px] sm:text-xs cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
                >
                  [ ← ESC ]
                </button>
              </div>
            </div>

            {matchedTapes.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
                {matchedTapes.map((tape) => {
                  const idx = TAPE_PROJECTS.findIndex((t) => t.id === tape.id);
                  return (
                    <button
                      key={`grid-card-${tape.id}`}
                      type="button"
                      onClick={() => {
                        audio.playClick(1.2);
                        onSelectProject(idx);
                      }}
                      className="group text-left flex flex-col gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded-sm"
                    >
                      <div className="relative w-full aspect-[130/196] bg-[#141210] rounded-sm border border-crt-phosphor/30 group-hover:border-amber-400 overflow-hidden transition-colors">
                        <img
                          src={`/tapes/${tape.id}-front.webp?v=${tape.wearSeed}`}
                          alt={tape.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover contrast-[1.06] group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[9px] text-crt-phosphor/60 tracking-wider">
                        <span className="text-amber-400 font-bold">{tape.code}</span>
                        <span>{tape.meta.duration}</span>
                      </div>
                      <span className="font-bit text-sm sm:text-base font-bold uppercase text-crt-phosphor group-hover:text-white leading-tight line-clamp-1">
                        {tape.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="border border-crt-phosphor/20 p-8 text-center flex flex-col items-center gap-3">
                <span className="text-red-400 font-bold text-xs tracking-widest">
                  [NO MATCHING BRAINDANCE SHARDS]
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick(1.0);
                    setFilter("all");
                    setQuery("");
                  }}
                  className="text-amber-400 hover:text-white font-bold text-xs uppercase cursor-pointer"
                >
                  [ RESET FILTERS ]
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. SUBTLE CRT SCANLINE VIGNETTE OVERLAY */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/60 via-transparent to-black/60 z-20" />
    </div>
  );
}
