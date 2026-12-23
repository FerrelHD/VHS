"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "@/lib/audio";
import { emitVcrOsd } from "./VcrOsdToast";

export type CrtColorMode = "clr" | "bw" | "amber";

const MODE_ORDER: CrtColorMode[] = ["clr", "bw", "amber"];

const MODE_META: Record<CrtColorMode, { label: string; osd: string; colorClass: string }> = {
  clr: { label: "[CLR]", osd: "COLOR: FULL CRT", colorClass: "text-crt-amber font-bold" },
  bw: { label: "[B&W]", osd: "COLOR: MONO B&W", colorClass: "text-crt-phosphor font-bold" },
  amber: { label: "[AMBER]", osd: "COLOR: P3 AMBER", colorClass: "text-amber-300 font-bold" },
};

function applyColorMode(mode: CrtColorMode) {
  document.documentElement.classList.toggle("bw", mode === "bw");
  document.documentElement.classList.toggle("amber", mode === "amber");
}

export function BwToggle() {
  const [mode, setMode] = useState<CrtColorMode>("clr");
  const modeRef = useRef<CrtColorMode>("clr");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("oldtape_bw");
      const initial: CrtColorMode =
        saved === "1" || saved === "bw"
          ? "bw"
          : saved === "amber"
          ? "amber"
          : "clr";
      modeRef.current = initial;
      setMode(initial);
      applyColorMode(initial);
    } catch {
      // Storage unavailable
    }
  }, []);

  const cycleMode = useCallback(() => {
    audio.playSwitch();
    const next =
      MODE_ORDER[(MODE_ORDER.indexOf(modeRef.current) + 1) % MODE_ORDER.length];
    modeRef.current = next;
    setMode(next);
    applyColorMode(next);
    try {
      localStorage.setItem("oldtape_bw", next);
    } catch {
      // Storage unavailable
    }
    emitVcrOsd(MODE_META[next].osd);
  }, []);

  useEffect(() => {
    const onCycle = () => cycleMode();
    window.addEventListener("oldtape:cycle-color", onCycle);
    return () => window.removeEventListener("oldtape:cycle-color", onCycle);
  }, [cycleMode]);

  const meta = MODE_META[mode];

  return (
    <button
      type="button"
      onClick={cycleMode}
      className="text-xs tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1.5 py-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
      aria-label={`Cycle CRT phosphor mode, current ${meta.label}`}
    >
      <span className="text-crt-phosphor/60">COLOR:</span>
      <span className={meta.colorClass}>{meta.label}</span>
    </button>
  );
}

