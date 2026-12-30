import * as storage from "../flashcards/storage.ts";
import { EMPTY_PROGRESS, type Progress } from "./schedule.ts";

export const STORAGE_KEY = "pstack-flashcard";
export const BACKUP_KEY = "pstack-flashcard.backup";

const FORMAT: storage.ProgressFormat<Progress> = {
  key: STORAGE_KEY,
  empty: EMPTY_PROGRESS,
  parseSettings: ({ platform }) => (platform === "claude" || platform === "codex" ? { platform } : null),
};

export const parseProgress = (text: string) => storage.parseProgress(text, FORMAT);
export const createProgressStore = (browser: () => storage.Browser) => storage.createProgressStore(browser, FORMAT);
export const progressStore = createProgressStore(() => window);
