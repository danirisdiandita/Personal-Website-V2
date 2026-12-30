import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from "ts-fsrs";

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

export interface BaseProgress {
  readonly version: 1;
  readonly cards: Readonly<Partial<Record<string, SeenCard>>>;
  readonly newCards: NewCardDay;
}

export interface Pace {
  readonly newCardsPerDay: number;
  readonly moreCards: number;
  readonly maxIntervalDays?: number;
}

export interface Practice {
  readonly names: readonly string[];
  readonly startedAt: Date;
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

export interface Schedule<C extends { readonly name: string }, P extends BaseProgress> {
  nextCard(progress: P, now: Date, practice?: Practice | null): C | null;
  stats(progress: P, now: Date): Stats;
  rate(progress: P, name: C["name"], rating: RatingName, now: Date): P;
  allowMoreNewCards(progress: P, now: Date): P;
  previewIntervals(progress: P, name: C["name"], now: Date): Record<RatingName, string>;
  weakest(progress: P, count: number): string[];
}

const scheduler = fsrs();

// ts-fsrs counts elapsed days by UTC date. Giving it local time as UTC makes a day end at local midnight.
function localAsUtc(date: Date): Date {
  return new Date(date.getTime() - date.getTimezoneOffset() * MINUTE);
}

function review(card: SeenCard | undefined, rating: RatingName, now: Date, maxIntervalDays = Infinity): SeenCard {
  const clock = localAsUtc(now);
  // A device clock that was set back leaves last_review in the future, and ts-fsrs throws on negative elapsed days.
  const input = card
    ? { ...card, last_review: localAsUtc(card.last_review < now ? card.last_review : now) }
    : createEmptyCard(clock);
  const next = scheduler.next(input, clock, GRADES[rating]).card;
  const interval = Math.min(next.due.getTime() - clock.getTime(), maxIntervalDays * DAY);
  return { ...next, due: new Date(now.getTime() + interval), last_review: now };
}

function availableAt(card: SeenCard): Date {
  if (card.state !== State.Review) return card.due;
  return new Date(card.due.getFullYear(), card.due.getMonth(), card.due.getDate());
}

function intervalLabel(ms: number): string {
  if (ms < HOUR) return `${Math.round(ms / MINUTE)}m`;
  if (ms < DAY) return `${Math.round(ms / HOUR)}h`;
  const days = Math.round(ms / DAY);
  if (days < 31) return `${days}d`;
  if (days < 365) return `${Number((days / 30.4).toFixed(1))}mo`;
  return `${Number((days / 365).toFixed(1))}y`;
}

export function practiceLeft(progress: BaseProgress, practice: Practice): string[] {
  return practice.names.filter((name) => {
    const card = progress.cards[name];
    return card && card.last_review < practice.startedAt;
  });
}

export function createSchedule<C extends { readonly name: string }, P extends BaseProgress>(
  deck: readonly C[],
  paceOf: (progress: P) => Pace,
): Schedule<C, P> {
  function newCardDay(progress: P, now: Date): NewCardDay {
    const date = now.toDateString();
    return progress.newCards.date === date
      ? progress.newCards
      : { date, introduced: 0, limit: paceOf(progress).newCardsPerDay };
  }

  function seenCards(progress: P) {
    return deck.flatMap((item) => {
      const card = progress.cards[item.name];
      return card ? [{ item, card, availableAt: availableAt(card) }] : [];
    });
  }

  function plan(progress: P, now: Date) {
    const seen = seenCards(progress).sort((a, b) => a.card.due.getTime() - b.card.due.getTime());
    const waiting = seen.filter((entry) => entry.availableAt > now);
    const day = newCardDay(progress, now);

    return {
      seen,
      waiting,
      due: seen.filter((entry) => entry.availableAt <= now),
      unseen: deck
        .filter((item) => !progress.cards[item.name])
        .slice(0, Math.max(0, day.limit - day.introduced)),
      ahead: waiting.filter(
        ({ card }) => card.state !== State.Review && card.due.getTime() - now.getTime() <= LEARN_AHEAD,
      ),
    };
  }

  return {
    nextCard(progress, now, practice) {
      const { due, unseen, ahead } = plan(progress, now);
      const [practised] = practice ? practiceLeft(progress, practice) : [];
      return (
        due[0]?.item ??
        unseen[0] ??
        deck.find((item) => item.name === practised) ??
        ahead[0]?.item ??
        null
      );
    },

    stats(progress, now) {
      const { seen, waiting, due, unseen, ahead } = plan(progress, now);
      const nextDue = waiting.map((entry) => entry.availableAt.getTime());
      return {
        due: due.length + ahead.length,
        newLeftToday: unseen.length,
        unseen: deck.length - seen.length,
        studiedToday: seen.filter(({ card }) => card.last_review.toDateString() === now.toDateString()).length,
        learned: seen.filter(({ card }) => card.state !== State.Learning).length,
        total: deck.length,
        nextDueAt: nextDue.length ? new Date(Math.min(...nextDue)) : null,
      };
    },

    rate(progress, name, rating, now) {
      const card = progress.cards[name];
      const day = newCardDay(progress, now);
      return {
        ...progress,
        cards: { ...progress.cards, [name]: review(card, rating, now, paceOf(progress).maxIntervalDays) },
        newCards: card ? day : { ...day, introduced: day.introduced + 1 },
      };
    },

    allowMoreNewCards(progress, now) {
      const day = newCardDay(progress, now);
      return { ...progress, newCards: { ...day, limit: day.limit + paceOf(progress).moreCards } };
    },

    previewIntervals(progress, name, now) {
      const label = (rating: RatingName) => {
        const next = review(progress.cards[name], rating, now, paceOf(progress).maxIntervalDays);
        return intervalLabel(next.due.getTime() - now.getTime());
      };
      return { again: label("again"), hard: label("hard"), good: label("good"), easy: label("easy") };
    },

    weakest(progress, count) {
      return seenCards(progress)
        .sort((a, b) => a.card.stability - b.card.stability)
        .slice(0, count)
        .map(({ item }) => item.name);
    },
  };
}
