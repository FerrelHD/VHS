"use client";

import { useEffect, useState } from "react";

export interface OsdEventDetail {
  label: string;
  detail?: string;
}

const OSD_EVENT_NAME = "oldtape:osd";

/**
 * Dispatches a transient VCR On-Screen Display status message inside the CRT viewport.
 */
export function emitVcrOsd(label: string, detail?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<OsdEventDetail>(OSD_EVENT_NAME, {
      detail: { label, detail },
    })
  );
}

/**
 * Authentic VCR On-Screen Display (OSD) status indicator.
 * Renders brief hardware telemetry overlays (channel switches, audio mute, phosphor mode)
 * in the upper-right corner of the CRT chamber.
 */
export function VcrOsdToast() {
  const [message, setMessage] = useState<OsdEventDetail | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const handleOsd = (e: Event) => {
      const custom = e as CustomEvent<OsdEventDetail>;
      if (!custom.detail?.label) return;
      setMessage(custom.detail);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setMessage(null);
      }, 1700);
    };

    window.addEventListener(OSD_EVENT_NAME, handleOsd);
    return () => {
      window.removeEventListener(OSD_EVENT_NAME, handleOsd);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute top-[calc(var(--pj-top)+6px)] right-[var(--margin)] z-40 select-none font-mono text-right"
    >
      <div className="inline-flex flex-col items-end bg-black/70 border border-emerald-400/45 px-2.5 py-1 rounded-sm shadow-[0_0_16px_rgba(16,185,129,0.22)]">
        <span className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-emerald-400">
          {message.label}
        </span>
        {message.detail && (
          <span className="text-[9px] sm:text-[10px] tracking-wider uppercase text-crt-phosphor/75">
            {message.detail}
          </span>
        )}
      </div>
    </div>
  );
}
