"use client";

import React, { Component, ReactNode } from "react";
import { TAPE_PROJECTS, TapeProject } from "@/data/tapes";
import { audio } from "@/lib/audio";

interface DeckErrorBoundaryProps {
  children: ReactNode;
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onOpenProject: (tape: TapeProject) => void;
}

interface DeckErrorBoundaryState {
  hasError: boolean;
}

/**
 * WebGL Resilience Boundary for the 3D TapeDeck Canvas.
 * Falls back to a crisp 2D CRT Cassette Switcher when WebGL initialization fails
 * or a GPU context is unavailable.
 */
export class DeckErrorBoundary extends Component<
  DeckErrorBoundaryProps,
  DeckErrorBoundaryState
> {
  constructor(props: DeckErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): DeckErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn("[TapeDeck] WebGL boundary caught error, activating 2D fallback:", error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { currentIndex, onIndexChange, onOpenProject } = this.props;
    const activeTape = TAPE_PROJECTS[currentIndex] || TAPE_PROJECTS[0];
    const total = TAPE_PROJECTS.length;

    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-4 pb-24 font-mono text-crt-phosphor select-none">
        <span className="text-[10px] tracking-widest uppercase text-amber-400">
          [2D SAFE MODE • WEBGL FALLBACK]
        </span>

        <div className="flex items-center gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => {
              audio.playClick(1.0);
              onIndexChange((currentIndex - 1 + total) % total);
            }}
            className="text-xs sm:text-sm text-crt-phosphor/70 hover:text-amber-400 font-bold cursor-pointer py-2 px-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
            aria-label="Previous cassette"
          >
            [ ◀ ]
          </button>

          <button
            type="button"
            onClick={() => {
              audio.playEject();
              onOpenProject(activeTape);
            }}
            className="group relative w-[160px] sm:w-[210px] aspect-[130/196] bg-[#141210] rounded-sm border border-crt-phosphor/40 hover:border-amber-400 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.9)] cursor-pointer p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label={`Open ${activeTape.code} ${activeTape.title}`}
          >
            <img
              src={`/tapes/${activeTape.id}-front.webp?v=${activeTape.wearSeed}`}
              alt={activeTape.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
          </button>

          <button
            type="button"
            onClick={() => {
              audio.playClick(1.0);
              onIndexChange((currentIndex + 1) % total);
            }}
            className="text-xs sm:text-sm text-crt-phosphor/70 hover:text-amber-400 font-bold cursor-pointer py-2 px-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
            aria-label="Next cassette"
          >
            [ ▶ ]
          </button>
        </div>
      </div>
    );
  }
}
