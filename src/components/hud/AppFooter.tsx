"use client";

import { useEffect, useRef, useState } from "react";
import { BwToggle } from "./BwToggle";
import { AudioToggle } from "./AudioToggle";
import { ActiveSection } from "./AppHeader";
import { emitVcrOsd } from "./VcrOsdToast";
import { audio } from "@/lib/audio";
import { Reveal } from "./Reveal";

const MY_EMAIL = "ferrelrashad15@gmail.com";

const WIB_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatWibTime(): string {
  try {
    return `${WIB_FORMATTER.format(new Date())} WIB`;
  } catch {
    return "13:00 WIB";
  }
}

function WibClock() {
  const [timeStr, setTimeStr] = useState("13:00 WIB");

  useEffect(() => {
    const updateTime = () => {
      const next = formatWibTime();
      setTimeStr((prev) => (prev === next ? prev : next));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <span className="text-crt-phosphor/70 tracking-widest whitespace-nowrap">
      {timeStr}
    </span>
  );
}

interface AppFooterProps {
  intro?: boolean;
  activeView?: ActiveSection;
  activeCode?: string;
  onOpenShortcuts?: () => void;
}

function getChannelStamp(activeView?: ActiveSection, activeCode?: string): string {
  if (activeView === "work" && activeCode) return `PLAY: ${activeCode}`;
  if (activeView === "archive") return "CH-02: VAULT";
  if (activeView === "crew") return "CH-03: CREW";
  if (activeView === "news") return "CH-04: N54";
  if (activeView === "contact" || activeView === "credits") return "CH-05: CREDITS";
  return "CH-01: VHS-SP";
}

export function AppFooter({
  intro = true,
  activeView = "deck",
  activeCode,
  onOpenShortcuts,
}: AppFooterProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyEmail = () => {
    audio.playClick(1.3);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(MY_EMAIL).catch(() => {});
    }
    emitVcrOsd("EMAIL COPIED", MY_EMAIL);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <footer className="w-full flex items-center justify-between select-none z-40 tracking-wider shrink-0 font-mono text-[clamp(11px,1.15vw,16px)] pointer-events-none">
      {/* 1. Left: Local Timezone Clock & B&W Mode Switch (Adaptive gap) */}
      <div className="flex items-center gap-[clamp(12px,2.5vw,36px)] pointer-events-auto">
        <Reveal on={intro} i={3} inline>
          <WibClock />
        </Reveal>
        <Reveal on={intro} i={4} inline>
          <BwToggle />
        </Reveal>
        <Reveal on={intro} i={4} inline>
          <AudioToggle />
        </Reveal>
      </div>

      {/* 2. Right: Dynamic Channel Stamp, Controls Manual & Interactive Email Copy */}
      <div className="flex items-center gap-[clamp(14px,3.2vw,48px)] pointer-events-auto">
        <Reveal on={intro} i={4} inline className="hidden md:inline-flex">
          <span className="text-crt-phosphor/55 tracking-wider whitespace-nowrap">
            {getChannelStamp(activeView, activeCode)}
          </span>
        </Reveal>

        {onOpenShortcuts && (
          <Reveal on={intro} i={4} inline className="hidden sm:inline-flex">
            <button
              type="button"
              onClick={() => {
                audio.playClick(1.1);
                onOpenShortcuts();
              }}
              className="text-crt-phosphor/65 hover:text-amber-400 transition-colors cursor-pointer tracking-wider whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
              aria-label="Open keyboard shortcuts manual"
            >
              [ ? KEYS ]
            </button>
          </Reveal>
        )}

        <Reveal on={intro} i={5} inline>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="text-crt-phosphor/80 hover:text-white transition-colors cursor-pointer border-b border-crt-phosphor/30 hover:border-white pb-0.5 tracking-wider active:scale-95 pointer-events-auto whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
            aria-label={`Copy email ${MY_EMAIL}`}
          >
            {copied ? "[ COPIED ]" : "EMAIL"}
          </button>
        </Reveal>
      </div>
    </footer>
  );
}
