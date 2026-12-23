"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { TAPE_PROJECTS, TapeProject } from "@/data/tapes";
import { getCharacterById } from "@/data/characters";
import { CrtGlass } from "@/components/crt/CrtGlass";
import { CrtGlitchBurst } from "@/components/crt/CrtGlitchBurst";
import { AppHeader, ActiveSection } from "@/components/hud/AppHeader";
import { AppFooter } from "@/components/hud/AppFooter";
import { TapeSubtitle } from "@/components/hud/TapeSubtitle";
import { WorkDetailView } from "@/components/work/WorkDetailView";
import { ArchiveView } from "@/components/hud/ArchiveView";
import { CrewView } from "@/components/hud/CrewView";
import { NewsView } from "@/components/hud/NewsView";
import { ContactView } from "@/components/hud/ContactView";
import { VhsLoader } from "@/components/hud/VhsLoader";
import { VcrOsdToast, emitVcrOsd } from "@/components/hud/VcrOsdToast";
import { KeyboardShortcutsModal } from "@/components/hud/KeyboardShortcutsModal";
import { DeckErrorBoundary } from "@/components/deck/DeckErrorBoundary";
import { audio } from "@/lib/audio";
import { parseUrlState, serializeUrlState } from "@/lib/urlState";

// Client-only dynamic import for the WebGL Three.js Canvas to guarantee zero SSR hydration errors
const TapeDeck = dynamic(
  () => import("@/components/deck/TapeDeck").then((mod) => mod.TapeDeck),
  {
    ssr: false,
    loading: () => null,
  }
);

const VIEW_CHANNEL_LABELS: Record<ActiveSection, string> = {
  deck: "CH-01 • TAPE DECK",
  work: "PLAY • SHARD EXHIBITION",
  archive: "CH-02 • BRAINDANCE VAULT",
  crew: "CH-03 • OPERATIVE DOSSIERS",
  news: "CH-04 • N54 BROADCAST",
  contact: "CH-05 • PRODUCTION CREDITS",
  credits: "CH-05 • PRODUCTION CREDITS",
  profile: "CH-05 • PRODUCTION CREDITS",
};

export default function Home() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeView, setActiveView] = useState<ActiveSection>("deck");
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | undefined>(undefined);
  const [isGlitching, setIsGlitching] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Entrance & Loading state choreography:
  // 1. HUD (header & footer) reveals
  // 2. 3D Card project carousel glides up smoothly into place
  // 3. Center project subtitle smoothly slides up AFTER cards appear
  const [isReady, setIsReady] = useState(false);
  const [isLoaderFinished, setIsLoaderFinished] = useState(false);
  const [textIntroStarted, setTextIntroStarted] = useState(false);
  const [cardsIntroStarted, setCardsIntroStarted] = useState(false);
  const [subtitleIntroStarted, setSubtitleIntroStarted] = useState(false);

  const cardsTimerRef = useRef<NodeJS.Timeout | null>(null);
  const glitchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasHydratedUrlRef = useRef(false);
  const isPopStateRef = useRef(false);

  // Hydrate initial view, episode, and operative from URL query parameters
  useEffect(() => {
    const parsed = parseUrlState(window.location.search);
    setCurrentIndex(parsed.tapeIndex);
    setActiveView(parsed.view);
    if (parsed.characterId) {
      setSelectedCharacterId(parsed.characterId);
    }
    hasHydratedUrlRef.current = true;

    const handlePopState = () => {
      const next = parseUrlState(window.location.search);
      isPopStateRef.current = true;
      setCurrentIndex(next.tapeIndex);
      setActiveView(next.view);
      setSelectedCharacterId(next.characterId);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Sync URL query string with active state without breaking browser Back/Forward
  useEffect(() => {
    if (!hasHydratedUrlRef.current) return;
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }

    const nextUrl = serializeUrlState({
      view: activeView,
      tapeIndex: currentIndex,
      characterId: selectedCharacterId,
    });
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.pushState(null, "", nextUrl);
    }
  }, [activeView, currentIndex, selectedCharacterId]);

  // Fallback safety: ensure ready within 1.2s even if canvas takes a beat
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReady(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const handleDeckReady = useCallback(() => {
    setIsReady(true);
  }, []);

  const handleLoaderStartOut = useCallback(() => {
    // 1. HUD header/footer starts revealing as loader begins dissolving
    setTextIntroStarted(true);

    // 2. 3D Card carousel entrance launches smoothly after a gentle 180ms beat
    if (cardsTimerRef.current) clearTimeout(cardsTimerRef.current);
    cardsTimerRef.current = setTimeout(() => {
      setCardsIntroStarted(true);
    }, 180);
  }, []);

  // Called directly from WebGL frame-loop when cards reach their resting position
  const handleCardsEntered = useCallback(() => {
    setSubtitleIntroStarted(true);
  }, []);

  useEffect(() => {
    return () => {
      if (cardsTimerRef.current) clearTimeout(cardsTimerRef.current);
      if (glitchTimerRef.current) clearTimeout(glitchTimerRef.current);
    };
  }, []);

  const handleLoaderDone = useCallback(() => {
    setIsLoaderFinished(true);
  }, []);

  const handleIndexChange = useCallback((idx: number) => {
    setCurrentIndex(idx);
  }, []);

  /**
   * Universal CRT view switcher with signal glitch and static sound burst.
   */
  const transitionToView = useCallback((next: ActiveSection) => {
    if (next === activeView) return;

    audio.playGlitch();
    setIsGlitching(true);
    setActiveView(next);
    emitVcrOsd(VIEW_CHANNEL_LABELS[next]);

    if (glitchTimerRef.current) clearTimeout(glitchTimerRef.current);
    glitchTimerRef.current = setTimeout(() => {
      setIsGlitching(false);
    }, 300);
  }, [activeView]);

  const handleOpenProject = useCallback((_tape: TapeProject) => {
    transitionToView("work");
  }, [transitionToView]);

  const handleBackToCarousel = useCallback(() => {
    transitionToView("deck");
  }, [transitionToView]);

  const handleNextProject = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % TAPE_PROJECTS.length);
  }, []);

  const handlePrevProject = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + TAPE_PROJECTS.length) % TAPE_PROJECTS.length);
  }, []);

  const handleSelectFromArchive = useCallback((idx: number) => {
    setCurrentIndex(idx);
    transitionToView("work");
  }, [transitionToView]);

  const handleSelectEpisodeById = useCallback((episodeId: string) => {
    const idx = TAPE_PROJECTS.findIndex((t) => t.id === episodeId);
    if (idx !== -1) {
      setCurrentIndex(idx);
      transitionToView("work");
    }
  }, [transitionToView]);

  const handleOpenCharacter = useCallback((characterId?: string) => {
    setSelectedCharacterId(characterId);
    transitionToView("crew");
  }, [transitionToView]);

  // Keyboard shortcut: Escape returns to carousel deck from sub-views
  useEffect(() => {
    if (activeView === "deck") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !showShortcuts) {
        transitionToView("deck");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeView, showShortcuts, transitionToView]);

  // Global CRT hardware hotkeys: M (mute), B (cycle color mode), ? (controls modal)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;

      if (e.key === "?") {
        e.preventDefault();
        audio.playClick(1.1);
        setShowShortcuts((prev) => !prev);
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        const muted = audio.toggleMute();
        if (!muted) audio.playClick(1.2);
        emitVcrOsd(muted ? "AUDIO: MUTED" : "AUDIO: ON");
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("oldtape:cycle-color"));
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const currentTape = TAPE_PROJECTS[currentIndex] || TAPE_PROJECTS[0];

  // Dynamically reflect active channel, episode, or operative in browser tab title
  useEffect(() => {
    const base = "OLDTAPE • Analog CRT & VHS Archive";
    if (activeView === "work") {
      document.title = `${currentTape.code} ${currentTape.title} • OLDTAPE`;
    } else if (activeView === "archive") {
      document.title = `BRAINDANCE VAULT • OLDTAPE`;
    } else if (activeView === "crew") {
      const char = selectedCharacterId ? getCharacterById(selectedCharacterId) : undefined;
      document.title = char ? `${char.name.toUpperCase()} DOSSIER • OLDTAPE` : `CREW DOSSIERS • OLDTAPE`;
    } else if (activeView === "news") {
      document.title = `N54 NEWS WATCH • OLDTAPE`;
    } else if (activeView === "contact" || activeView === "credits") {
      document.title = `PRODUCTION CREDITS • OLDTAPE`;
    } else {
      document.title = base;
    }
  }, [activeView, currentTape, selectedCharacterId]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#050505] select-none font-mono">
      <CrtGlass>
        {/* Layer 0: Authentic VHS CRT Loading Screen */}
        {!isLoaderFinished && (
          <VhsLoader
            ready={isReady}
            onStartOut={handleLoaderStartOut}
            onDone={handleLoaderDone}
          />
        )}

        {/* Layer 0b: CRT Signal Glitch Transition Burst */}
        <CrtGlitchBurst active={isGlitching} />

        {/* Layer 0c: VCR On-Screen Display Status Toast */}
        <VcrOsdToast />

        {/* Layer 0d: Keyboard Shortcuts Operator Manual */}
        <KeyboardShortcutsModal
          open={showShortcuts}
          onClose={() => setShowShortcuts(false)}
        />

        {/* Layer 1: 3D Cylindrical Tape Deck (Only visible in deck view) */}
        <div
          className={`absolute inset-0 w-full h-full transition-opacity duration-500 z-10 ${
            activeView === "deck"
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        >
          <DeckErrorBoundary
            currentIndex={currentIndex}
            onIndexChange={handleIndexChange}
            onOpenProject={handleOpenProject}
          >
            <TapeDeck
              currentIndex={currentIndex}
              onIndexChange={handleIndexChange}
              onOpenProject={handleOpenProject}
              intro={cardsIntroStarted}
              onReady={handleDeckReady}
              onCardsEntered={handleCardsEntered}
              active={activeView === "deck"}
            />
          </DeckErrorBoundary>
        </div>

        {/* Layer 2: Fixed Header across all views (Adaptive padding from mobile to desktop) */}
        <div className="absolute top-0 left-0 right-0 z-40 pt-[clamp(18px,4vh,56px)] px-[clamp(16px,5vw,100px)] pointer-events-none">
          <AppHeader
            activeView={activeView}
            intro={textIntroStarted}
            onHomeClick={handleBackToCarousel}
            onArchiveClick={() =>
              transitionToView(activeView === "archive" ? "deck" : "archive")
            }
            onCrewClick={() =>
              transitionToView(activeView === "crew" ? "deck" : "crew")
            }
            onNewsClick={() =>
              transitionToView(activeView === "news" ? "deck" : "news")
            }
            onContactClick={() =>
              transitionToView(activeView === "contact" ? "deck" : "contact")
            }
          />
        </div>

        {/* Layer 3: Main Active Views */}
        {/* 3a. Reel Carousel Subtitle (When in Deck mode) */}
        {activeView === "deck" && (
          <div className="absolute bottom-[calc(var(--pad-y)+28px)] sm:bottom-[calc(var(--pad-y)+44px)] left-0 right-0 z-30 flex justify-center pointer-events-auto px-4">
            <TapeSubtitle
              tape={currentTape}
              currentIndex={currentIndex}
              intro={subtitleIntroStarted}
              onOpen={() => handleOpenProject(currentTape)}
              onPrev={handlePrevProject}
              onNext={handleNextProject}
              onSelectIndex={handleIndexChange}
            />
          </div>
        )}

        {/* 3b. Work Detail Exhibition Gallery (Spanning full chamber) */}
        {activeView === "work" && (
          <div className="absolute inset-0 z-20 pointer-events-auto">
            <WorkDetailView
              tape={currentTape}
              onBack={handleBackToCarousel}
              onNextProject={handleNextProject}
              onPrevProject={handlePrevProject}
              onSelectCharacter={handleOpenCharacter}
            />
          </div>
        )}

        {/* 3c. Archive / Braindance Shards View (Unboxed, full chamber) */}
        {activeView === "archive" && (
          <div className="absolute inset-0 z-20 pointer-events-auto">
            <ArchiveView
              onBack={handleBackToCarousel}
              onSelectProject={handleSelectFromArchive}
            />
          </div>
        )}

        {/* 3d. Crew / Edgerunners Operative Dossiers View */}
        {activeView === "crew" && (
          <div className="absolute inset-0 z-20 pointer-events-auto">
            <CrewView
              initialCharacterId={selectedCharacterId}
              onBack={handleBackToCarousel}
              onSelectEpisode={handleSelectEpisodeById}
              onCharacterChange={setSelectedCharacterId}
            />
          </div>
        )}

        {/* 3e. News Watch / N54 Broadcast View (Unboxed, full chamber) */}
        {activeView === "news" && (
          <div className="absolute inset-0 z-20 pointer-events-auto">
            <NewsView
              onBack={handleBackToCarousel}
              onSelectEpisode={handleSelectEpisodeById}
            />
          </div>
        )}

        {/* 3f. Contact / Original Creators Credits View (Unboxed, full chamber) */}
        {(activeView === "contact" || activeView === "credits") && (
          <div className="absolute inset-0 z-30 pointer-events-auto">
            <ContactView onBack={handleBackToCarousel} />
          </div>
        )}

        {/* Layer 4: Fixed Footer across all views */}
        <div className="absolute bottom-0 left-0 right-0 z-40 pb-[clamp(18px,4vh,60px)] px-[clamp(16px,5vw,100px)] pointer-events-none">
          <AppFooter
            intro={textIntroStarted}
            activeView={activeView}
            activeCode={currentTape.code}
            onOpenShortcuts={() => setShowShortcuts(true)}
          />
        </div>
      </CrtGlass>
    </main>
  );
}
