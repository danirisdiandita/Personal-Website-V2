import { createProgressStore, type ProgressFormat } from "../flashcards/storage.ts";
import { EMPTY_PROGRESS, type Progress } from "./schedule.ts";

export const FORMAT: ProgressFormat<Progress> = {
  key: "ml-flashcard",
  empty: EMPTY_PROGRESS,
  parseSettings: ({ pace }) => (pace === "sprint" || pace === "steady" ? { pace } : null),
};

export const progressStore = createProgressStore(() => window, FORMAT);
