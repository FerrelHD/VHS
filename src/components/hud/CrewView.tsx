"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  CHARACTERS,
  CHARACTER_STATUSES,
  CharacterDossier,
  CharacterStatus,
} from "@/data/characters";
import { TAPE_PROJECTS } from "@/data/tapes";
import { audio } from "@/lib/audio";
import { useCrtBend } from "@/lib/useCrtBend";

interface CrewViewProps {
  initialCharacterId?: string;
  onBack: () => void;
  onSelectEpisode?: (episodeId: string) => void;
  onCharacterChange?: (characterId: string) => void;
}

const STATUS_STYLE: Record<CharacterDossier["status"], string> = {
  KIA: "text-red-400 border-red-500/40",
  SURVIVED: "text-emerald-400 border-emerald-500/40",
  ACTIVE: "text-amber-400 border-amber-500/40",
};

/**
 * Night City Operative Dossier Console.
 * Displays all 11 Cyberpunk: Edgerunners character records with CRT portraits,
 * cyberware loadouts, voice credits, and operational status telemetry.
 */
export function CrewView({
  initialCharacterId,
  onBack,
  onSelectEpisode,
  onCharacterChange,
}: CrewViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const initialCharacter =
    CHARACTERS.find((c) => c.id === initialCharacterId) || CHARACTERS[0];
  const [activeId, setActiveId] = useState<string>(initialCharacter.id);
  const [statusFilter, setStatusFilter] = useState<"ALL" | CharacterStatus>("ALL");
  const [query, setQuery] = useState("");

  useCrtBend(0.09, containerRef);

  // Last id this view reported upward, so its own echo is not mistaken for outside navigation
  const reportedIdRef = useRef<string | null>(null);

  // Outside navigation (browser Back/Forward): show that operative and clear the filters
  useEffect(() => {
    if (initialCharacterId === reportedIdRef.current) return;
    if (initialCharacterId && CHARACTERS.some((c) => c.id === initialCharacterId)) {
      setActiveId(initialCharacterId);
      setStatusFilter("ALL");
      setQuery("");
    }
  }, [initialCharacterId]);

  const filteredCharacters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHARACTERS.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.alias.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.affiliation.toLowerCase().includes(q) ||
        c.cyberware.some((cw) => cw.toLowerCase().includes(q))
      );
    });
  }, [statusFilter, query]);

  const active =
    filteredCharacters.find((c) => c.id === activeId) ||
    filteredCharacters[0] ||
    null;

  useEffect(() => {
    if (active) {
      reportedIdRef.current = active.id;
      onCharacterChange?.(active.id);
    }
  }, [active, onCharacterChange]);

  useEffect(() => {
    const revealItem = (id: string) =>
      containerRef.current
        ?.querySelector(`[data-item="${id}"]`)
        ?.scrollIntoView({ block: "nearest" });

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (e.key === "/" && !inInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (inInput || filteredCharacters.length === 0) return;

      const currentIdx = filteredCharacters.findIndex((c) => c.id === active?.id);
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        const next = filteredCharacters[(currentIdx + 1) % filteredCharacters.length];
        if (next) {
          audio.playClick(1.1);
          setActiveId(next.id);
          revealItem(next.id);
        }
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        const prev =
          filteredCharacters[
            (currentIdx - 1 + filteredCharacters.length) % filteredCharacters.length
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
  }, [filteredCharacters, active]);

  return (
    <div
      ref={containerRef}
      className="pj-view pj-scroll no-scrollbar select-none font-mono text-crt-phosphor"
      tabIndex={0}
    >
      <div className="max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6">
        {/* Top Broadcast Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-crt-phosphor/20 pb-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[9px] sm:text-[10px] text-crt-phosphor/60 tracking-widest uppercase">
              <span className="text-amber-400 font-bold">[NCPD • OPERATIVE MATRIX]</span>
              <span>•</span>
              <span>{CHARACTERS.length} RECORDS INDEXED</span>
            </div>
            <h1 className="font-bit text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold leading-none text-crt-phosphor phosphor-glow uppercase tracking-tight">
              EDGERUNNERS CREW DOSSIERS
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              audio.playClick(0.9);
              onBack();
            }}
            className="self-start sm:self-auto text-white hover:text-amber-400 font-bold tracking-wider transition-colors cursor-pointer text-[10px] sm:text-xs py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
          >
            [ ← RETURN / ESC ]
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-crt-phosphor/15 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            {CHARACTER_STATUSES.map((st) => {
              const isCurrent = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => {
                    audio.playClick(1.0);
                    setStatusFilter(st.id);
                  }}
                  className={`text-[10px] sm:text-[11px] uppercase tracking-wider transition-colors cursor-pointer py-1 px-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm ${
                    isCurrent
                      ? "text-amber-400 font-bold phosphor-glow border-b border-amber-400"
                      : "text-crt-phosphor/55 hover:text-white"
                  }`}
                >
                  [{st.label}]
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="crew-search" className="sr-only">
              Search operatives
            </label>
            <input
              id="crew-search"
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="SEARCH NAME / CYBERWARE..."
              className="w-full sm:w-56 bg-black/50 border border-crt-phosphor/25 focus:border-amber-400/80 px-2.5 py-1 text-[10px] sm:text-[11px] text-crt-phosphor placeholder:text-crt-phosphor/35 uppercase tracking-wider focus:outline-none rounded-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  audio.playClick(0.9);
                  setQuery("");
                }}
                className="text-[10px] text-crt-phosphor/60 hover:text-white cursor-pointer py-1 px-1"
                aria-label="Clear operative search"
              >
                [CLR]
              </button>
            )}
          </div>
        </div>

        {/* Mobile Horizontal Roster Strip (visible below lg) */}
        {filteredCharacters.length > 0 && (
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {filteredCharacters.map((char) => {
              const isSelected = active?.id === char.id;
              return (
                <button
                  key={`mob-${char.id}`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    audio.playClick(1.1);
                    setActiveId(char.id);
                  }}
                  className={`shrink-0 px-2.5 py-1.5 text-[10px] uppercase tracking-wider border rounded-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 ${
                    isSelected
                      ? "border-amber-400 text-amber-400 bg-white/[0.06] font-bold"
                      : "border-crt-phosphor/20 text-crt-phosphor/65 hover:text-white"
                  }`}
                >
                  {char.code} {char.name.split(" ")[0]}
                </button>
              );
            })}
          </div>
        )}

        {/* Main Dossier Split */}
        {active ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left: Active Operative Dossier */}
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="lg:col-span-8 flex flex-col gap-4"
          >
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-start">
              {/* CRT Portrait Frame */}
              <div className="relative w-36 sm:w-44 aspect-[3/4] bg-[#0d0d10] border border-crt-phosphor/30 rounded-sm overflow-hidden shrink-0 shadow-[0_14px_30px_rgba(0,0,0,0.8)] group">
                <img
                  src={active.image}
                  alt={active.name}
                  decoding="async"
                  className="w-full h-full object-cover contrast-[1.1] brightness-95 grayscale-[30%] group-hover:grayscale-0 transition-[filter] duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[9px] tracking-widest uppercase">
                  <span className="text-crt-phosphor/90 font-bold">{active.code}</span>
                  <span className={`font-bold ${STATUS_STYLE[active.status].split(" ")[0]}`}>
                    {active.status}
                  </span>
                </div>
              </div>

              {/* Core Identity */}
              <div className="flex-1 flex flex-col gap-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-widest uppercase">
                  <span className={`font-bold ${active.accentColor.split(" ")[0]}`}>
                    [{active.code}]
                  </span>
                  <span className="text-crt-phosphor/50">{active.japaneseName}</span>
                  <span className="text-crt-phosphor/30">•</span>
                  <span className={`font-bold ${STATUS_STYLE[active.status].split(" ")[0]}`}>
                    STATUS: {active.status}
                  </span>
                </div>

                <h2 className="font-bit text-2xl sm:text-3xl md:text-4xl font-bold leading-none text-crt-phosphor phosphor-glow uppercase tracking-tight">
                  {active.name}
                </h2>

                <p className="text-[11px] sm:text-xs text-amber-300/90 uppercase tracking-wider">
                  {active.alias}
                </p>

                <p className="text-[11px] sm:text-xs text-crt-phosphor/85 leading-relaxed pt-1">
                  {active.bio}
                </p>
              </div>
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-crt-phosphor/20 py-2.5 text-[10px] sm:text-[11px]">
              <div>
                <span className="text-crt-phosphor/40 block text-[9px] tracking-wider uppercase">
                  ROLE
                </span>
                <span className="text-crt-phosphor font-bold block">{active.role}</span>
              </div>
              <div>
                <span className="text-crt-phosphor/40 block text-[9px] tracking-wider uppercase">
                  AFFILIATION
                </span>
                <span className="text-crt-phosphor font-bold block">{active.affiliation}</span>
              </div>
              <div>
                <span className="text-crt-phosphor/40 block text-[9px] tracking-wider uppercase">
                  JP VOICE
                </span>
                <span className="text-crt-phosphor font-bold block">{active.japaneseVoice}</span>
              </div>
              <div>
                <span className="text-crt-phosphor/40 block text-[9px] tracking-wider uppercase">
                  EN VOICE
                </span>
                <span className="text-crt-phosphor font-bold block">{active.englishVoice}</span>
              </div>
            </div>

            {/* Cyberware Loadout */}
            <div className="flex flex-col gap-2">
              <span className="text-[9px] sm:text-[10px] text-crt-phosphor/50 tracking-widest uppercase">
                [CYBERWARE LOADOUT • LAST KNOWN: {active.statusLocation}]
              </span>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] sm:text-xs">
                {active.cyberware.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 border-l border-crt-phosphor/25 pl-2.5 py-0.5 text-crt-phosphor/85"
                  >
                    <span className="text-amber-400 font-bold shrink-0">+</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recorded Quote */}
            <blockquote className="border-l-2 border-amber-400/60 pl-3 py-1 text-[11px] sm:text-xs text-crt-phosphor/80 italic">
              &ldquo;{active.quote}&rdquo;
            </blockquote>

            {/* Featured Episodes Cross-Links */}
            {active.relatedEpisodes.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-crt-phosphor/15">
                <span className="text-[9px] sm:text-[10px] text-crt-phosphor/50 tracking-widest uppercase">
                  [APPEARS IN BRAINDANCE SHARDS • JUMP TO REEL]
                </span>
                <div className="flex flex-wrap gap-2">
                  {active.relatedEpisodes.map((epId) => {
                    const ep = TAPE_PROJECTS.find((t) => t.id === epId);
                    if (!ep) return null;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => {
                          audio.playClick(1.2);
                          onSelectEpisode?.(ep.id);
                        }}
                        className="text-[10px] sm:text-[11px] text-crt-phosphor/80 hover:text-amber-400 border border-crt-phosphor/25 hover:border-amber-400/70 px-2 py-1 rounded-sm transition-colors cursor-pointer uppercase tracking-wider focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70"
                      >
                        {ep.code} • {ep.title} ↗
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>

          {/* Right: Operative Roster Selector (Desktop sidebar) */}
          <div className="hidden lg:flex lg:col-span-4 flex-col gap-1.5">
            <span className="text-[9px] sm:text-[10px] text-crt-phosphor/40 tracking-widest uppercase mb-0.5">
              [OPERATIVE ROSTER • {filteredCharacters.length} OF {CHARACTERS.length}]
            </span>
            <div className="space-y-1">
              {filteredCharacters.map((char) => {
                const isSelected = char.id === active.id;
                return (
                  <button
                    key={char.id}
                    data-item={char.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      audio.playClick(1.1);
                      setActiveId(char.id);
                    }}
                    className={`w-full text-left py-1.5 px-2 transition-all cursor-pointer border-l-2 border-b border-b-crt-phosphor/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 ${
                      isSelected
                        ? "text-white phosphor-glow bg-white/[0.05] border-l-amber-400 pl-2.5"
                        : "text-crt-phosphor/65 hover:text-white hover:bg-white/[0.015] border-l-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[8px] sm:text-[9px] tracking-wider">
                      <span className="font-bold">
                        {isSelected ? "► " : ""}
                        {char.code}
                      </span>
                      <span className={STATUS_STYLE[char.status].split(" ")[0]}>
                        [{char.status}]
                      </span>
                    </div>
                    <div className="font-bit text-sm sm:text-base font-bold uppercase leading-tight">
                      {char.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        ) : (
          <div className="border border-crt-phosphor/20 bg-black/40 p-6 sm:p-10 flex flex-col items-center justify-center text-center gap-3">
            <span className="text-[10px] text-red-400 tracking-widest uppercase font-bold">
              [NO MATCHING OPERATIVE RECORDS]
            </span>
            <p className="text-xs text-crt-phosphor/70 max-w-md">
              No NCPD dossier matches &ldquo;{query || statusFilter}&rdquo;. Reset filters to view all {CHARACTERS.length} indexed Edgerunners.
            </p>
            <button
              type="button"
              onClick={() => {
                audio.playClick(1.0);
                setStatusFilter("ALL");
                setQuery("");
              }}
              className="text-amber-400 hover:text-white font-bold text-xs tracking-wider uppercase cursor-pointer py-1.5 px-3 border border-amber-400/50 rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70"
            >
              [ RESET ROSTER FILTERS ]
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
