"use client";

import { TapeProject, TAPE_PROJECTS } from "@/data/tapes";
import { audio } from "@/lib/audio";
import { Reveal } from "./Reveal";

interface TapeSubtitleProps {
  tape: TapeProject;
  currentIndex: number;
  onOpen: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSelectIndex?: (index: number) => void;
  intro?: boolean;
}

/**
 * Centered project summary block beneath the active tape.
 * Accurately scaled to fit comfortably below the 3D tape and above the CRT footer.
 */
export function TapeSubtitle({
  tape,
  currentIndex,
  onOpen,
  onPrev,
  onNext,
  onSelectIndex,
  intro = true,
}: TapeSubtitleProps) {
  return (
    <div
      onClick={onOpen}
      role="region"
      aria-live="polite"
      aria-atomic="true"
      className="flex flex-col items-center justify-center text-center cursor-pointer select-none group transition-transform active:scale-95"
      aria-label={`Active reel: ${tape.title} (${tape.code})`}
    >
      {/* Line 1: NeueBit pixel title */}
      <Reveal on={intro} i={0}>
        <h2 className="font-bit text-2xl sm:text-4xl md:text-5xl font-bold tracking-wider text-crt-phosphor uppercase group-hover:text-white transition-colors phosphor-glow leading-none sm:leading-none md:leading-none whitespace-nowrap">
          {tape.title}
        </h2>
      </Reveal>

      {/* Line 2: Headline. The fixed two-line height keeps the block (and the 3D framing
          above it) still when headlines wrap differently. */}
      <Reveal on={intro} i={1}>
        <p className="flex items-center justify-center min-h-[2lh] max-w-[48ch] mt-1 font-mono text-xs sm:text-[13px] leading-tight sm:leading-tight tracking-wider uppercase text-balance text-crt-phosphor/85 group-hover:text-white transition-colors">
          {tape.headline}
        </p>
      </Reveal>

      {/* Line 3: Telemetry & Call to Action (Plain text without cards or badges) */}
      <Reveal on={intro} i={2}>
        <div className="flex items-center gap-1.5 sm:gap-2.5 mt-1 sm:mt-2 font-mono text-[9px] sm:text-[11px] tracking-widest uppercase text-crt-phosphor/70">
          {onPrev && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPrev();
              }}
              className="text-crt-phosphor/50 hover:text-amber-400 font-bold transition-colors cursor-pointer py-0.5 px-1 active:scale-90 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
              aria-label="Previous reel"
            >
              [ ◀<span className="hidden sm:inline"> PREV</span> ]
            </button>
          )}

          <span>{tape.code}</span>
          <span className="text-crt-phosphor/40">•</span>
          <span>{tape.meta.duration}</span>
          <span className="text-crt-phosphor/40">•</span>
          <span className="text-crt-phosphor group-hover:text-white transition-colors flex items-center gap-1 font-semibold">
            <span className="whitespace-nowrap">PLAY SHARD</span>
            <span className="text-[11px] leading-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">↗</span>
          </span>

          {onNext && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNext();
              }}
              className="text-crt-phosphor/50 hover:text-amber-400 font-bold transition-colors cursor-pointer py-0.5 px-1 active:scale-90 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
              aria-label="Next reel"
            >
              [ <span className="hidden sm:inline">NEXT </span>▶ ]
            </button>
          )}
        </div>
      </Reveal>

      {/* Line 4: 10-Slot Analog Tape Track Counter Pips */}
      {onSelectIndex && (
        <Reveal on={intro} i={3}>
          <div
            className="flex items-center justify-center gap-1.5 mt-2"
            role="tablist"
            aria-label="Select episode reel"
            onClick={(e) => e.stopPropagation()}
          >
            {TAPE_PROJECTS.map((item, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Jump to ${item.code} ${item.title}`}
                  onClick={() => {
                    audio.playClick(1.1);
                    onSelectIndex(idx);
                  }}
                  className={`h-1.5 transition-all cursor-pointer rounded-[1px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 ${
                    isActive
                      ? "w-5 bg-amber-400 shadow-[0_0_8px_rgba(245,167,66,0.75)]"
                      : "w-2 bg-crt-phosphor/25 hover:bg-crt-phosphor/65"
                  }`}
                />
              );
            })}
          </div>
        </Reveal>
      )}
    </div>
  );
}
