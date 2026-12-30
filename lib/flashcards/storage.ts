import { State } from "ts-fsrs";
import type { BaseProgress, NewCardDay, SeenCard } from "./schedule.ts";

export interface ProgressFormat<P extends BaseProgress> {
  readonly key: string;
  readonly empty: P;
  readonly parseSettings: (data: Record<string, unknown>) => Omit<P, keyof BaseProgress> | null;
}

export interface ParsedProgress<P> {
  readonly progress: P;
  readonly intact: boolean;
}

export interface Snapshot<P> {
  readonly progress: P;
  readonly persistent: boolean;
}

export interface ProgressStore<P> {
  subscribe(listener: () => void): () => void;
  getSnapshot(): Snapshot<P>;
  getServerSnapshot(): null;
  update(change: (progress: P) => P): void;
}

export type Browser = Pick<Window, "localStorage" | "addEventListener" | "removeEventListener">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isWithin(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && value >= min && value <= max;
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

export function parseProgress<P extends BaseProgress>(
  text: string,
  { empty, parseSettings }: ProgressFormat<P>,
): ParsedProgress<P> {
  const data = parseJson(text);
  if (!isRecord(data)) return { progress: empty, intact: false };

  const entries = isRecord(data.cards) ? Object.entries(data.cards) : [];
  const cards = entries.flatMap(([name, value]) => {
    const card = parseCard(value);
    return card ? [[name, card] as const] : [];
  });
  const newCards = parseNewCards(data.newCards);
  const settings = parseSettings(data);

  return {
    progress: {
      ...empty,
      ...settings,
      cards: Object.fromEntries(cards),
      newCards: newCards ?? empty.newCards,
    },
    intact:
      data.version === 1 &&
      isRecord(data.cards) &&
      cards.length === entries.length &&
      newCards !== null &&
      settings !== null,
  };
}

export function createProgressStore<P extends BaseProgress>(
  browser: () => Browser,
  format: ProgressFormat<P>,
): ProgressStore<P> {
  const listeners = new Set<() => void>();
  let stored: { text: string | null; intact: boolean; snapshot: Snapshot<P> } | null = null;
  let unsaved: Snapshot<P> | null = null;

  function getSnapshot(): Snapshot<P> {
    if (unsaved) return unsaved;
    try {
      const text = browser().localStorage.getItem(format.key);
      if (!stored || stored.text !== text) {
        const { progress, intact } =
          text === null ? { progress: format.empty, intact: true } : parseProgress(text, format);
        stored = { text, intact, snapshot: { progress, persistent: true } };
      }
      return stored.snapshot;
    } catch {
      unsaved = { progress: stored?.snapshot.progress ?? format.empty, persistent: false };
      return unsaved;
    }
  }

  function update(change: (progress: P) => P) {
    const progress = change(getSnapshot().progress);
    if (!unsaved) {
      try {
        const { localStorage } = browser();
        if (stored?.text && !stored.intact) localStorage.setItem(`${format.key}.backup`, stored.text);
        localStorage.setItem(format.key, JSON.stringify(progress));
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
