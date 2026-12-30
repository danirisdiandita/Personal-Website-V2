import { createSchedule, type BaseProgress } from "../flashcards/schedule.ts";
import { DECK, type DeckCard, type Platform } from "./deck.ts";

export type { RatingName } from "../flashcards/schedule.ts";

export const NEW_CARDS_PER_DAY = 10;

export interface Progress extends BaseProgress {
  readonly platform: Platform;
}

export const EMPTY_PROGRESS: Progress = {
  version: 1,
  cards: {},
  newCards: { date: "", introduced: 0, limit: NEW_CARDS_PER_DAY },
  platform: "claude",
};

const PACE = { newCardsPerDay: NEW_CARDS_PER_DAY, moreCards: NEW_CARDS_PER_DAY };

export const schedule = createSchedule<DeckCard, Progress>(DECK, () => PACE);
export const { nextCard, stats, rate, allowMoreNewCards, previewIntervals } = schedule;
