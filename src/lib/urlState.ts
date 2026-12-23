import { TAPE_PROJECTS } from "@/data/tapes";
import { CHARACTERS } from "@/data/characters";

export type UrlViewName = "deck" | "work" | "archive" | "crew" | "news" | "credits";

export interface ParsedUrlState {
  view: UrlViewName;
  tapeIndex: number;
  characterId?: string;
}

const VALID_VIEWS = new Set<UrlViewName>([
  "deck",
  "work",
  "archive",
  "crew",
  "news",
  "credits",
]);

/**
 * Parses URL query parameters (e.g. `?view=work&tape=ep-04` or `?view=crew&char=lucy`)
 * into validated CRT monitor application state.
 */
export function parseUrlState(search: string): ParsedUrlState {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const rawView = (params.get("view") || "").toLowerCase();
  const normalizedView =
    rawView === "contact" || rawView === "profile" ? "credits" : rawView;
  const view: UrlViewName = VALID_VIEWS.has(normalizedView as UrlViewName)
    ? (normalizedView as UrlViewName)
    : "deck";

  const rawTape = (params.get("tape") || "").toLowerCase();
  const tapeIndex = rawTape
    ? Math.max(0, TAPE_PROJECTS.findIndex((t) => t.id === rawTape))
    : 0;

  const rawChar = (params.get("char") || "").toLowerCase();
  const characterId =
    rawChar && CHARACTERS.some((c) => c.id === rawChar) ? rawChar : undefined;

  return { view, tapeIndex, characterId };
}

/**
 * Serializes active application state back into a clean relative query URL.
 * Returns `/` when on the default deck & first episode to keep URLs tidy.
 */
export function serializeUrlState(state: {
  view: string;
  tapeIndex: number;
  characterId?: string;
}): string {
  const normalizedView: UrlViewName =
    state.view === "contact" || state.view === "profile"
      ? "credits"
      : VALID_VIEWS.has(state.view as UrlViewName)
      ? (state.view as UrlViewName)
      : "deck";

  const params = new URLSearchParams();
  const tape = TAPE_PROJECTS[state.tapeIndex];

  if (normalizedView !== "deck") {
    params.set("view", normalizedView);
  }

  if (tape && (normalizedView === "work" || (normalizedView === "deck" && state.tapeIndex > 0))) {
    params.set("tape", tape.id);
  }

  if (normalizedView === "crew" && state.characterId) {
    params.set("char", state.characterId);
  }

  const query = params.toString();
  return query ? `/?${query}` : "/";
}
