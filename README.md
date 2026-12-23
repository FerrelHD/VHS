# VHS • CYBERPUNK: EDGERUNNERS (SEASON 1)

> Vintage CRT Studio Monitor & 3D Cylindrical VHS Braindance Shard Archive for **Cyberpunk: Edgerunners**.

An interactive archival experience inspired by analog broadcast studio hardware (Sony Trinitron PVM), curved CRT phosphors, and physical VHS cassette sleeves. Showcasing all 10 episodes and 11 operative dossiers from Studio TRIGGER and CD PROJEKT RED's *Cyberpunk: Edgerunners*.

---

## Architecture & Tech Stack

- **Core Framework**: [Next.js 15](https://nextjs.org/) (App Router) & [React 19](https://react.dev/)
- **3D Graphics & Scene Graph**: [Three.js](https://threejs.org/) & [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber) v9
- **Kinetic Physics Engine**: Custom frame-rate independent exponential-decay inertia & hyperbolic-tangent elastic parallax (`Math.tanh`)
- **Optical Post-Processing**: Custom WebGL2 Offscreen FBO Fragment Shader simulating CRT barrel distortion ($K = 0.07$) with 2D ErrorBoundary fallback
- **Styling & Layout**: [Tailwind CSS](https://tailwindcss.com/) v3 with CRT phosphor display modes (`CLR`, `B&W`, `P3 AMBER`)
- **Audio Synthesis**: Native Web Audio API procedural synthesis (mechanical clicks, cassette snaps, servo ejects, and RF glitch bursts)

---

## Braindance Shard Archives (Season 1 • 10 Episodes)

### Act I: Santo Domingo
1. **`EP.01` : LET YOU DOWN** (2076, David & Gloria Martinez, Sandevistan Mk.V)
2. **`EP.02` : LIKE A BOY** (2076, David Martinez & Lucy, The Moon Braindance)
3. **`EP.03` : SMOOTH CRIMINAL** (2076, Maine, Dorio, Kiwi, Pilar & David, Highway Heist)

### Act II: Crew Runs
4. **`EP.04` : LUCKY YOU** (2076, Rebecca, Pilar, Lucy & David, Maelstrom Laboratory)
5. **`EP.05` : ALL EYEZ ON ME** (2076, Jimmy Kurosaki, David & Faraday, Psychosis Feedback Loop)
6. **`EP.06` : GIRL ON FIRE** (2076, Maine & Dorio, Terminal Berserk Rage & MaxTac Siege)

### Act III: Endgame
7. **`EP.07` : STRONGER** (2076, Chromed David Martinez, Lucy, Rebecca & Falco, Quadra Convoy)
8. **`EP.08` : STAY** (2076, Lucy, Faraday, Kiwi & David, Deep-Net ICE Breaker War)
9. **`EP.09` : HUMANITY** (2076, Prototype Cyberskeleton, Rebecca, Falco & Badlands War)
10. **`EP.10` : MY MOON MY MAN** (2076, David Martinez, Lucy, Rebecca & Adam Smasher, Lunar Horizon)

---

## Key Features

- **3D Cylindrical Tape Deck**: Infinite looping VHS sleeve carousel with 10-slot tactile track counter, numeric quick-jump (`1`–`9`, `0`), and WebGL 2D fallback boundary.
- **Horizontal Exhibition & Frame Inspector**: Full-chamber kinetic gallery exhibiting 40 curated 1080p Studio Trigger stills, chapter scrubber, featured operative links, shareable URLs, and fullscreen CRT Still Lightbox.
- **Braindance Vault (`ARCHIVE`)**: Story Arc filters (`ACT I–III`), live search (`/`), and toggleable **3D Floating Void** or **Compact Grid** views.
- **Operative Dossiers (`CREW`)**: Complete NCPD dossier console for all 11 Edgerunners characters with status filters (`KIA`, `SURVIVED`, `ACTIVE`), cyberware loadouts, JP/EN voice cast, and episode cross-links.
- **N54 News Watch (`NEWS`)**: Rolling Night City broadcast tickers, category-filtered emergency bulletins (`BREAKING`, `CRIME`, `CORPORATE`, `WEATHER`, `CULTURE`), auto-cycle toggle, and direct episode jump links.
- **Production Credits (`CREDITS`)**: Infinite vertical rolling credits with dynamic magnetic text repulsion around a spinning 3D VHS cassette.
- **CRT Hardware Controls**: 3-mode phosphor display switch (`CLR` / `B&W` / `AMBER`), procedural audio toggle, VCR On-Screen Display (OSD) status toasts, URL deep linking (`?view=work&tape=ep-10`), and keyboard shortcuts manual (`?`).

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Installation & Verification

```bash
# Clone repository
git clone https://github.com/FerrelHD/VHS.git
cd VHS

# Install dependencies
npm install

# Start local dev server
npm run dev

# Run TypeScript check & integrity/math self-checks
npm run typecheck
npm test

# Build production bundle
npm run build

# Run Playwright E2E smoke test (with local server running)
npm run test:e2e
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Keyboard Controls

- **`←` / `→`**: Cycle 3D VHS tapes or scrub horizontal exhibition.
- **`1`–`9`, `0`**: Quick-jump directly to `EP.01` through `EP.10` on the deck.
- **`Enter` / `Space`**: Play the active VHS shard.
- **`[` / `]`**: Switch previous or next episode inside exhibition detail view.
- **`Home` / `End`**: Jump to the beginning or end of the exhibition track.
- **`/`**: Focus live search in `ARCHIVE` or `CREW`.
- **`M`**: Toggle procedural audio mute.
- **`B`**: Cycle CRT phosphor display mode (`CLR` / `B&W` / `AMBER`).
- **`?`**: Open or close the CRT Keyboard Controls manual.
- **`Esc`**: Close active modal or return to the 3D tape deck.

---

## Credits & Inspiration

- **Design & Interaction Inspiration**: Inspired by the work and creative direction of [Arc Marumo](https://www.arcmarumo.com/).
- **Original IP & Visuals**: *Cyberpunk: Edgerunners* (c) Studio TRIGGER & CD PROJEKT RED.

---

## License

(c) 2026 Ferrel Rashad Akeyla (FRA c'26) & Studio TRIGGER / CD PROJEKT RED fan project.
