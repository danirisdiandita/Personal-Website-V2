import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_PROGRESS, nextCard, rate, stats, type Progress } from "./schedule.ts";
import { BACKUP_KEY, createProgressStore, parseProgress, STORAGE_KEY } from "./storage.ts";

const now = new Date(2026, 0, 5, 9);
const studied = rate(rate(EMPTY_PROGRESS, "how", "easy", now), "why", "again", now);

function fakeBrowser(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const tabs: EventTarget[] = [];
  return {
    items,
    openTab(overrides: Partial<Storage> = {}) {
      const tab = new EventTarget();
      tabs.push(tab);
      const localStorage: Storage = {
        get length() {
          return items.size;
        },
        clear: () => items.clear(),
        key: (index) => [...items.keys()][index] ?? null,
        getItem: (key) => items.get(key) ?? null,
        removeItem: (key) => void items.delete(key),
        setItem(key, value) {
          items.set(key, value);
          tabs.filter((other) => other !== tab).forEach((other) => other.dispatchEvent(new Event("storage")));
        },
        ...overrides,
      };
      return createProgressStore(() => Object.assign(tab, { localStorage }));
    },
  };
}

const fail = () => {
  throw new DOMException("denied", "QuotaExceededError");
};

function withCards(cards: Record<string, unknown>) {
  return JSON.stringify({ ...studied, cards: { ...studied.cards, ...cards } });
}

test("progress survives a save and reload, dates included", () => {
  const browser = fakeBrowser();
  browser.openTab().update(() => studied);
  assert.deepEqual(browser.openTab().getSnapshot(), { progress: studied, persistent: true });
  assert.ok(browser.openTab().getSnapshot().progress.cards.how?.due instanceof Date);
});

test("a first visit starts empty", () => {
  assert.deepEqual(fakeBrowser().openTab().getSnapshot(), { progress: EMPTY_PROGRESS, persistent: true });
});

test("the snapshot keeps its identity until the data changes", () => {
  const store = fakeBrowser().openTab();
  const before = store.getSnapshot();
  assert.equal(store.getSnapshot(), before);
  store.update((progress) => rate(progress, "how", "good", now));
  assert.notEqual(store.getSnapshot(), before);
  assert.equal(store.getSnapshot(), store.getSnapshot());
});

test("one bad card is dropped and the good ones stay", () => {
  const good = JSON.parse(JSON.stringify(studied.cards.how));
  const broken: Record<string, unknown> = {
    text: "oops",
    empty: {},
    badDate: { ...good, due: "someday" },
    noReview: { ...good, last_review: undefined },
    badStability: { ...good, stability: null },
    badDifficulty: { ...good, difficulty: 11 },
    badState: { ...good, state: 7 },
  };
  for (const [name, card] of Object.entries(broken)) {
    const { progress, intact } = parseProgress(withCards({ [name]: card }));
    assert.deepEqual(progress.cards, studied.cards, name);
    assert.equal(intact, false, name);
  }
});

test("unreadable data starts empty and does not crash", () => {
  for (const text of ["", "{", "null", "[]", "42", '{"cards":[]}']) {
    assert.deepEqual(parseProgress(text), { progress: EMPTY_PROGRESS, intact: false }, text);
  }
});

test("bad settings do not cost any cards", () => {
  const { progress } = parseProgress(JSON.stringify({ ...studied, platform: "vim", newCards: "many" }));
  assert.deepEqual(progress.cards, studied.cards);
  assert.equal(progress.platform, "claude");
  assert.equal(stats(progress, now).newLeftToday, 10);
});

test("damaged data is backed up before the first write replaces it", () => {
  const damaged = withCards({ teach: { due: "someday" } });
  const browser = fakeBrowser({ [STORAGE_KEY]: damaged });
  const store = browser.openTab();
  store.update((progress) => rate(progress, "recall", "good", now));
  store.update((progress) => rate(progress, "arena", "good", now));
  assert.equal(browser.items.get(BACKUP_KEY), damaged);
  assert.deepEqual(Object.keys(store.getSnapshot().progress.cards).sort(), ["arena", "how", "recall", "why"]);
});

test("a card for a retired skill survives new ratings and new skills start unseen", () => {
  const cards = { "retired-skill": studied.cards.how };
  const browser = fakeBrowser({ [STORAGE_KEY]: JSON.stringify({ ...EMPTY_PROGRESS, cards }) });
  const store = browser.openTab();
  assert.equal(nextCard(store.getSnapshot().progress, now)?.name, "poteto-mode");
  store.update((progress) => rate(progress, "poteto-mode", "good", now));
  assert.deepEqual(Object.keys(browser.openTab().getSnapshot().progress.cards), ["retired-skill", "poteto-mode"]);
});

test("two open tabs keep each other's ratings", () => {
  const browser = fakeBrowser();
  const [tabA, tabB] = [browser.openTab(), browser.openTab()];
  tabA.getSnapshot();
  tabB.getSnapshot();
  let seenByB: Progress | null = null;
  const unsubscribe = tabB.subscribe(() => (seenByB = tabB.getSnapshot().progress));

  tabA.update((progress) => rate(progress, "how", "good", now));
  assert.deepEqual(seenByB, tabA.getSnapshot().progress);

  unsubscribe();
  tabB.update((progress) => rate(progress, "why", "good", now));
  const { progress } = tabA.getSnapshot();
  assert.deepEqual(Object.keys(progress.cards), ["how", "why"]);
  assert.equal(progress.newCards.introduced, 2);
});

test("when saving fails, the session goes on in memory and says so", () => {
  const store = fakeBrowser().openTab({ setItem: fail });
  let notified = 0;
  store.subscribe(() => notified++);
  store.update((progress) => rate(progress, "how", "good", now));
  store.update((progress) => rate(progress, "why", "good", now));
  assert.equal(notified, 2);
  assert.equal(store.getSnapshot().persistent, false);
  assert.deepEqual(Object.keys(store.getSnapshot().progress.cards), ["how", "why"]);
});

test("when storage cannot be read at all, the session still works", () => {
  const store = fakeBrowser().openTab({ getItem: fail });
  assert.deepEqual(store.getSnapshot(), { progress: EMPTY_PROGRESS, persistent: false });
  store.update((progress) => rate(progress, "how", "good", now));
  assert.equal(stats(store.getSnapshot().progress, now).newLeftToday, 9);
});
