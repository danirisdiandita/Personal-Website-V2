import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from "ts-fsrs";
import { DECK, type DeckCard, type Platform, type SkillName } from "./deck.ts";

export const NEW_CARDS_PER_DAY = 10;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Anki's default. It is longer than the longest learning step (10m), so a session never ends on a card still in its steps.
const LEARN_AHEAD = 20 * MINUTE;

const GRADES = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
} as const satisfies Record<string, Grade>;

export type RatingName = keyof typeof GRADES;

export interface SeenCard extends Card {
  readonly last_review: Date;
}

export interface NewCardDay {
  readonly date: string;
  readonly introduced: number;
  readonly limit: number;
}

export interface Progress {
  readonly version: 1;
  readonly cards: Readonly<Partial<Record<string, SeenCard>>>;
  readonly newCards: NewCardDay;
  readonly platform: Platform;
}

export interface Stats {
  readonly due: number;
  readonly newLeftToday: number;
  readonly unseen: number;
  readonly studiedToday: number;
  readonly learned: number;
  readonly total: number;
  readonly nextDueAt: Date | null;
}

export const EMPTY_PROGRESS: Progress = {
  version: 1,
  cards: {},
  newCards: { date: "", introduced: 0, limit: NEW_CARDS_PER_DAY },
  platform: "claude",
};

const scheduler = fsrs();

// ts-fsrs counts elapsed days by UTC date. Giving it local time as UTC makes a day end at local midnight.
function localAsUtc(date: Date): Date {
  return new Date(date.getTime() - date.getTimezoneOffset() * MINUTE);
}

function review(card: SeenCard | undefined, rating: RatingName, now: Date): SeenCard {
  const clock = localAsUtc(now);
  // A device clock that was set back leaves last_review in the future, and ts-fsrs throws on negative elapsed days.
  const input = card
    ? { ...card, last_review: localAsUtc(card.last_review < now ? card.last_review : now) }
    : createEmptyCard(clock);
  const next = scheduler.next(input, clock, GRADES[rating]).card;
  return {
    ...next,
    due: new Date(now.getTime() + next.due.getTime() - clock.getTime()),
    last_review: now,
  };
}

function availableAt(card: SeenCard): Date {
  if (card.state !== State.Review) return card.due;
  return new Date(card.due.getFullYear(), card.due.getMonth(), card.due.getDate());
}

function newCardDay(progress: Progress, now: Date): NewCardDay {
  const date = now.toDateString();
  return progress.newCards.date === date
    ? progress.newCards
    : { date, introduced: 0, limit: NEW_CARDS_PER_DAY };
}

function plan(progress: Progress, now: Date) {
  const seen = DECK.flatMap((skill) => {
    const card = progress.cards[skill.name];
    return card ? [{ skill, card, availableAt: availableAt(card) }] : [];
  }).sort((a, b) => a.card.due.getTime() - b.card.due.getTime());
  const waiting = seen.filter((entry) => entry.availableAt > now);
  const day = newCardDay(progress, now);

  return {
    seen,
    waiting,
    due: seen.filter((entry) => entry.availableAt <= now),
    unseen: DECK.filter((skill) => !progress.cards[skill.name]).slice(
      0,
      Math.max(0, day.limit - day.introduced),
    ),
    ahead: waiting.filter(
      ({ card }) =>
        card.state !== State.Review && card.due.getTime() - now.getTime() <= LEARN_AHEAD,
    ),
  };
}

export function nextCard(progress: Progress, now: Date): DeckCard | null {
  const { due, unseen, ahead } = plan(progress, now);
  return due[0]?.skill ?? unseen[0] ?? ahead[0]?.skill ?? null;
}

export function stats(progress: Progress, now: Date): Stats {
  const { seen, waiting, due, unseen, ahead } = plan(progress, now);
  const nextDue = waiting.map((entry) => entry.availableAt.getTime());
  return {
    due: due.length + ahead.length,
    newLeftToday: unseen.length,
    unseen: DECK.length - seen.length,
    studiedToday: seen.filter(({ card }) => card.last_review.toDateString() === now.toDateString())
      .length,
    learned: seen.filter(({ card }) => card.state !== State.Learning).length,
    total: DECK.length,
    nextDueAt: nextDue.length ? new Date(Math.min(...nextDue)) : null,
  };
}

export function rate(
  progress: Progress,
  name: SkillName,
  rating: RatingName,
  now: Date,
): Progress {
  const card = progress.cards[name];
  const day = newCardDay(progress, now);
  return {
    ...progress,
    cards: { ...progress.cards, [name]: review(card, rating, now) },
    newCards: card ? day : { ...day, introduced: day.introduced + 1 },
  };
}

export function allowMoreNewCards(progress: Progress, now: Date): Progress {
  const day = newCardDay(progress, now);
  return { ...progress, newCards: { ...day, limit: day.limit + NEW_CARDS_PER_DAY } };
}

export function previewIntervals(
  progress: Progress,
  name: SkillName,
  now: Date,
): Record<RatingName, string> {
  const label = (rating: RatingName) =>
    intervalLabel(review(progress.cards[name], rating, now).due.getTime() - now.getTime());
  return { again: label("again"), hard: label("hard"), good: label("good"), easy: label("easy") };
}

function intervalLabel(ms: number): string {
  if (ms < HOUR) return `${Math.round(ms / MINUTE)}m`;
  if (ms < DAY) return `${Math.round(ms / HOUR)}h`;
  const days = Math.round(ms / DAY);
  if (days < 31) return `${days}d`;
  if (days < 365) return `${Number((days / 30.4).toFixed(1))}mo`;
  return `${Number((days / 365).toFixed(1))}y`;
}
