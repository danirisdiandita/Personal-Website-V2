import { createSchedule, type BaseProgress, type Pace, type SeenCard } from "../flashcards/schedule.ts";
import { DECK, type MlCard, type Topic } from "./deck.ts";

export type PaceName = "sprint" | "steady";

export interface Progress extends BaseProgress {
  readonly pace: PaceName;
}

export const PACES = {
  sprint: { newCardsPerDay: 90, moreCards: 20, maxIntervalDays: 1 },
  steady: { newCardsPerDay: 15, moreCards: 10 },
} as const satisfies Record<PaceName, Pace>;

export const EMPTY_PROGRESS: Progress = {
  version: 1,
  cards: {},
  newCards: { date: "", introduced: 0, limit: PACES.sprint.newCardsPerDay },
  pace: "sprint",
};

export function scheduleFor(topic: Topic | null) {
  const deck = topic ? DECK.filter((card) => card.topic === topic) : DECK;
  return createSchedule<MlCard, Progress>(deck, ({ pace }) => PACES[pace]);
}

const DAY = 86_400_000;

function dueWithinADay(card: SeenCard): SeenCard {
  return { ...card, due: new Date(Math.min(card.due.getTime(), card.last_review.getTime() + DAY)) };
}

export function setPace(progress: Progress, pace: PaceName): Progress {
  if (pace === progress.pace) return progress;
  const cards =
    pace === "sprint"
      ? Object.fromEntries(
          Object.entries(progress.cards).flatMap(([name, card]) => (card ? [[name, dueWithinADay(card)]] : [])),
        )
      : progress.cards;
  return { ...progress, pace, cards, newCards: { ...progress.newCards, limit: PACES[pace].newCardsPerDay } };
}
