"use client";

import { useEffect } from "react";
import { ProjectShot } from "@/data/tapes";
import { audio } from "@/lib/audio";

interface StillLightboxProps {
  shots: ProjectShot[];
  activeIndex: number;
  episodeCode: string;
  fallbackImage: string;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

/**
 * Full-chamber CRT Still Frame Inspector.
 * Allows inspecting curated Studio Trigger 1080p frames with keyboard navigation
 * (ArrowLeft / ArrowRight / Escape) and telemetry metadata.
 */
export function StillLightbox({
  shots,
  activeIndex,
  episodeCode,
  fallbackImage,
  onClose,
  onNavigate,
}: StillLightboxProps) {
  const shot = shots[activeIndex];
  const total = shots.length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        audio.playClick(0.85);
        onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        audio.playClick(1.15);
        onNavigate((activeIndex + 1) % total);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        audio.playClick(1.15);
        onNavigate((activeIndex - 1 + total) % total);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [activeIndex, total, onClose, onNavigate]);

  if (!shot) return null;

  const paddedIdx = String(activeIndex + 1).padStart(2, "0");
  const paddedTotal = String(total).padStart(2, "0");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Frame ${paddedIdx} of ${paddedTotal}: ${shot.title}`}
      onClick={() => {
        audio.playClick(0.85);
        onClose();
      }}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 sm:p-8 font-mono text-crt-phosphor select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl flex flex-col gap-3"
      >
        {/* Top Telemetry Bar */}
        <div className="flex items-center justify-between gap-3 text-[10px] sm:text-xs tracking-widest uppercase border-b border-crt-phosphor/20 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-amber-400 font-bold shrink-0">
              [{episodeCode} • FRAME {paddedIdx}/{paddedTotal}]
            </span>
            <span className="text-crt-phosphor/60 truncate">{shot.tag}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playClick(0.85);
              onClose();
            }}
            className="text-white hover:text-amber-400 font-bold cursor-pointer py-1 px-1.5 shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
            aria-label="Close frame inspector"
          >
            [ CLOSE / ESC ]
          </button>
        </div>

        {/* High-Res Still Frame */}
        <div className="relative w-full aspect-[16/9] bg-black border border-crt-phosphor/35 rounded-sm overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.95)]">
          <img
            src={shot.mediaUrl || fallbackImage}
            alt={shot.title}
            className="w-full h-full object-contain bg-black"
          />
        </div>

        {/* Bottom Caption & Navigation Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-bit text-lg sm:text-2xl text-crt-phosphor phosphor-glow uppercase leading-none">
              {shot.title}
            </span>
            <span className="text-[10px] sm:text-xs text-crt-phosphor/70">
              {shot.caption}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0 text-[10px] sm:text-xs">
            <button
              type="button"
              onClick={() => {
                audio.playClick(1.1);
                onNavigate((activeIndex - 1 + total) % total);
              }}
              className="text-crt-phosphor/80 hover:text-amber-400 font-bold tracking-wider cursor-pointer py-1 px-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
              aria-label="Previous still frame"
            >
              [ ◀ PREV ]
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playClick(1.1);
                onNavigate((activeIndex + 1) % total);
              }}
              className="text-crt-phosphor/80 hover:text-amber-400 font-bold tracking-wider cursor-pointer py-1 px-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
              aria-label="Next still frame"
            >
              [ NEXT ▶ ]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
