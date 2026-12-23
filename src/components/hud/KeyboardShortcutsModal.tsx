"use client";

import { useEffect } from "react";
import { audio } from "@/lib/audio";

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: "3D TAPE DECK",
    items: [
      { keys: "← / →", action: "Cycle previous or next VHS tape" },
      { keys: "1 - 9, 0", action: "Jump directly to EP.01 through EP.10" },
      { keys: "ENTER / SPACE", action: "Play active braindance shard" },
    ],
  },
  {
    title: "EXHIBITION & VIEWS",
    items: [
      { keys: "[ / ]", action: "Switch previous or next episode in detail view" },
      { keys: "HOME / END", action: "Jump to start or end of exhibition track" },
      { keys: "/", action: "Focus search input in Vault or Crew view" },
      { keys: "ESC", action: "Close modal or return to 3D deck" },
    ],
  },
  {
    title: "CRT HARDWARE",
    items: [
      { keys: "M", action: "Toggle procedural audio mute" },
      { keys: "B", action: "Cycle phosphor display mode (CLR / B&W / AMBER)" },
      { keys: "?", action: "Toggle this keyboard control manual" },
    ],
  },
];

/**
 * Accessible CRT Remote Control Manual Modal.
 * Triggered via `?` key or the footer `[ ? KEYS ]` control.
 */
export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        audio.playClick(0.85);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CRT Keyboard Controls Manual"
      onClick={() => {
        audio.playClick(0.85);
        onClose();
      }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-8 font-mono text-crt-phosphor select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#0a0a0d] border border-crt-phosphor/35 rounded-sm p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.95)] flex flex-col gap-5"
      >
        <div className="flex items-center justify-between border-b border-crt-phosphor/20 pb-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] sm:text-[10px] text-amber-400 font-bold tracking-widest uppercase">
              [SONY PVM-20M2MDU • OPERATOR MANUAL]
            </span>
            <h2 className="font-bit text-2xl sm:text-3xl font-bold text-crt-phosphor phosphor-glow uppercase leading-none">
              KEYBOARD CONTROLS
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playClick(0.85);
              onClose();
            }}
            className="text-white hover:text-amber-400 font-bold text-[10px] sm:text-xs tracking-wider cursor-pointer py-1 px-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-crt-phosphor/70 rounded-sm"
            aria-label="Close keyboard controls manual"
          >
            [ CLOSE / ESC ]
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div
              key={group.title}
              className={`flex flex-col gap-2 ${
                group.title === "CRT HARDWARE" ? "sm:col-span-2 border-t border-crt-phosphor/15 pt-3" : ""
              }`}
            >
              <span className="text-[9px] sm:text-[10px] text-crt-phosphor/50 tracking-widest uppercase font-bold">
                [{group.title}]
              </span>
              <ul className="flex flex-col gap-1.5">
                {group.items.map((item) => (
                  <li
                    key={item.keys}
                    className="flex items-baseline justify-between gap-3 text-[10px] sm:text-xs"
                  >
                    <kbd className="text-amber-400 font-bold tracking-wider shrink-0">
                      {item.keys}
                    </kbd>
                    <span className="text-crt-phosphor/80 text-right">{item.action}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
