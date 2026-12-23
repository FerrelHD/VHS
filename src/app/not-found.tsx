import Link from "next/link";

const SMPTE_BARS = [
  "#c0c0c0",
  "#c0c000",
  "#00c0c0",
  "#00c000",
  "#c000c0",
  "#c00000",
  "#0000c0",
];

export default function NotFound() {
  return (
    <main className="relative flex h-screen w-screen flex-col items-center justify-center bg-[#050505] px-6 font-mono text-[#ece9e1] select-none overflow-hidden">
      {/* Subtle SMPTE Broadcast Test Pattern Bar */}
      <div
        className="w-full max-w-md h-3 flex overflow-hidden rounded-sm border border-[#ece9e1]/20 mb-6 opacity-85"
        aria-hidden="true"
      >
        {SMPTE_BARS.map((hex) => (
          <span key={hex} className="flex-1 h-full" style={{ backgroundColor: hex }} />
        ))}
      </div>

      <span className="text-[10px] sm:text-xs tracking-[0.28em] text-amber-400 uppercase font-bold mb-2">
        [CH-404 • NO VIDEO SIGNAL]
      </span>

      <h1 className="font-bit text-4xl sm:text-6xl font-bold uppercase tracking-tight phosphor-glow text-center leading-none mb-3">
        CHANNEL NOT FOUND
      </h1>

      <p className="text-xs sm:text-sm text-[#ece9e1]/70 text-center max-w-md leading-relaxed mb-6">
        The requested RF broadcast frequency is offline or unallocated. Return to the primary Trinitron deck to resume playback.
      </p>

      <Link
        href="/"
        className="text-xs sm:text-sm font-bold tracking-widest uppercase text-amber-400 hover:text-white border border-amber-400/50 hover:border-white px-4 py-2 rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        [ ← RETURN TO CH-01 REELS ]
      </Link>
    </main>
  );
}
