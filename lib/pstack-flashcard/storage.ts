import { State } from "ts-fsrs";
import type { Platform } from "./deck.ts";
import { EMPTY_PROGRESS, type NewCardDay, type Progress, type SeenCard } from "./schedule.ts";

export const STORAGE_KEY = "pstack-flashcard";
export const BACKUP_KEY = "pstack-flashcard.backup";

export interface ParsedProgress {
  readonly progress: Progress;
  readonly intact: boolean;
}

export interface Snapshot {
  readonly progress: Progress;
  readonly persistent: boolean;
}

export interface ProgressStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): Snapshot;
  getServerSnapshot(): null;
  update(change: (progress: Progress) => Progress): void;
}

type Browser = Pick<Window, "localStorage" | "addEventListener" | "removeEventListener">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isWithin(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && value >= min && value <= max;
}

function isPlatform(value: unknown): value is Platform {
  return value === "claude" || value === "codex";
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseCard(value: unknown): SeenCard | null {
  if (!isRecord(value)) return null;
  const { stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state } = value;
  const due = parseDate(value.due);
  const last_review = parseDate(value.last_review);
  if (
    !due ||
    !last_review ||
    !isWithin(stability, 0.001, 36_500) ||
    !isWithin(difficulty, 1, 10) ||
    !isCount(elapsed_days) ||
    !isCount(scheduled_days) ||
    !isCount(learning_steps) ||
    !isCount(reps) ||
    !isCount(lapses) ||
    (state !== State.Learning && state !== State.Review && state !== State.Relearning)
  ) {
    return null;
  }
  return { due, last_review, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state };
}

function parseNewCards(value: unknown): NewCardDay | null {
  if (!isRecord(value)) return null;
  const { date, introduced, limit } = value;
  return typeof date === "string" && isCount(introduced) && isCount(limit)
    ? { date, introduced, limit }
    : null;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function parseProgress(text: string): ParsedProgress {
  const data = parseJson(text);
  if (!isRecord(data)) return { progress: EMPTY_PROGRESS, intact: false };

  const entries = isRecord(data.cards) ? Object.entries(data.cards) : [];
  const cards = entries.flatMap(([name, value]) => {
    const card = parseCard(value);
    return card ? [[name, card] as const] : [];
  });
  const newCards = parseNewCards(data.newCards);
  const platform = isPlatform(data.platform) ? data.platform : null;

  return {
    progress: {
      version: 1,
      cards: Object.fromEntries(cards),
      newCards: newCards ?? EMPTY_PROGRESS.newCards,
      platform: platform ?? EMPTY_PROGRESS.platform,
    },
    intact:
      data.version === 1 &&
      isRecord(data.cards) &&
      cards.length === entries.length &&
      newCards !== null &&
      platform !== null,
  };
}

export function createProgressStore(browser: () => Browser): ProgressStore {
  const listeners = new Set<() => void>();
  let stored: { text: string | null; intact: boolean; snapshot: Snapshot } | null = null;
  let unsaved: Snapshot | null = null;

  function getSnapshot(): Snapshot {
    if (unsaved) return unsaved;
    try {
      const text = browser().localStorage.getItem(STORAGE_KEY);
      if (!stored || stored.text !== text) {
        const { progress, intact } =
          text === null ? { progress: EMPTY_PROGRESS, intact: true } : parseProgress(text);
        stored = { text, intact, snapshot: { progress, persistent: true } };
      }
      return stored.snapshot;
    } catch {
      unsaved = { progress: stored?.snapshot.progress ?? EMPTY_PROGRESS, persistent: false };
      return unsaved;
    }
  }

  function update(change: (progress: Progress) => Progress) {
    const progress = change(getSnapshot().progress);
    if (!unsaved) {
      try {
        const { localStorage } = browser();
        if (stored?.text && !stored.intact) localStorage.setItem(BACKUP_KEY, stored.text);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      } catch {
        unsaved = { progress, persistent: false };
      }
    } else {
      unsaved = { progress, persistent: false };
    }
    listeners.forEach((listener) => listener());
  }

  return {
    getSnapshot,
    getServerSnapshot: () => null,
    update,
    subscribe(listener) {
      listeners.add(listener);
      browser().addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        browser().removeEventListener("storage", listener);
      };
    },
  };
}

export const progressStore = createProgressStore(() => window);
