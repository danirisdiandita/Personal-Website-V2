import assert from "node:assert/strict";
import { test } from "node:test";
import { DECK, type SkillName } from "./deck.ts";
import {
  allowMoreNewCards,
  EMPTY_PROGRESS,
  nextCard,
  previewIntervals,
  rate,
  stats,
  type Progress,
  type RatingName,
} from "./schedule.ts";

process.env.TZ = "Asia/Jakarta";

const at = (day: number, hour = 9, minute = 0) => new Date(2026, 0, day, hour, minute);
const [first, second, third] = DECK.map((card) => card.name);

function rateAll(progress: Progress, names: readonly SkillName[], rating: RatingName, now: Date) {
  return names.reduce((state, name) => rate(state, name, rating, now), progress);
}

function dueIn(progress: Progress, name: SkillName, now: Date) {
  const due = progress.cards[name]?.due;
  assert.ok(due);
  return (due.getTime() - now.getTime()) / 60_000;
}

test("a new card comes back sooner the worse it was recalled", () => {
  const now = at(5);
  const minutes = (rating: RatingName) => dueIn(rate(EMPTY_PROGRESS, first, rating, now), first, now);
  assert.equal(minutes("again"), 1);
  assert.equal(minutes("hard"), 6);
  assert.equal(minutes("good"), 10);
  assert.equal(minutes("easy"), 8 * 24 * 60);
});

test("the preview shows what each rating then does", () => {
  assert.deepEqual(previewIntervals(EMPTY_PROGRESS, first, at(5)), {
    again: "1m",
    hard: "6m",
    good: "10m",
    easy: "8d",
  });
});

test("long intervals are shown in months and years", () => {
  let progress = EMPTY_PROGRESS;
  let now = at(5);
  const labels: string[] = [];
  for (let i = 0; i < 5; i++) {
    labels.push(previewIntervals(progress, first, now).easy);
    progress = rate(progress, first, "easy", now);
    now = progress.cards[first]!.due;
  }
  assert.match(labels.join(" "), /^8d [\d.]+mo .*[\d.]+y$/);
});

test("forgetting a learned card brings it back within minutes and keeps it learned", () => {
  const learned = rate(EMPTY_PROGRESS, first, "easy", at(5));
  const forgotten = rate(learned, first, "again", at(13));
  assert.equal(dueIn(forgotten, first, at(13)), 10);
  assert.equal(stats(forgotten, at(13)).learned, 1);
});

test("unseen cards appear in deck order", () => {
  let progress = EMPTY_PROGRESS;
  assert.equal(nextCard(progress, at(5))?.name, first);
  progress = rate(progress, first, "easy", at(5));
  assert.equal(nextCard(progress, at(5))?.name, second);
});

test("due cards come before unseen ones, earliest due first", () => {
  let progress = rate(EMPTY_PROGRESS, first, "good", at(5, 9, 0));
  progress = rate(progress, second, "again", at(5, 9, 1));
  assert.equal(nextCard(progress, at(5, 9, 1))?.name, third);
  assert.equal(nextCard(progress, at(5, 9, 2))?.name, second);
  assert.equal(nextCard(progress, at(5, 9, 30))?.name, second);
  progress = rate(progress, second, "easy", at(5, 9, 2));
  assert.equal(nextCard(progress, at(5, 9, 10))?.name, first);
});

test("a reviewed card becomes due at the start of its local day", () => {
  const progress = allNewCardsUsed(rate(EMPTY_PROGRESS, first, "easy", at(5, 20)), at(12, 23, 59));
  assert.equal(nextCard(progress, at(12, 23, 59)), null);
  assert.deepEqual(stats(progress, at(12, 23, 59)).nextDueAt, at(13, 0));
  assert.equal(nextCard(progress, at(13, 0))?.name, first);
});

test("the stats count cards studied today and cards never seen", () => {
  const progress = rateAll(EMPTY_PROGRESS, [first, second], "easy", at(5, 23));
  const tonight = stats(rate(progress, first, "good", at(5, 23, 30)), at(5, 23, 59));
  assert.deepEqual([tonight.studiedToday, tonight.unseen], [2, DECK.length - 2]);
  assert.equal(stats(progress, at(6, 0)).studiedToday, 0);
});

test("a morning review counts the night before as another day", () => {
  let progress = rate(EMPTY_PROGRESS, first, "again", at(5, 20, 0));
  progress = rate(progress, first, "good", at(5, 20, 1));
  progress = rate(progress, first, "good", at(5, 20, 11));
  const at6 = rate(progress, first, "good", at(6, 6)).cards[first]!;
  const at8 = rate(progress, first, "good", at(6, 8)).cards[first]!;
  assert.equal(at6.stability, at8.stability);
});

test("ten new cards a day, more on request, and ten again after local midnight", () => {
  const lateEvening = at(5, 23, 50);
  let progress = rateAll(EMPTY_PROGRESS, DECK.slice(0, 10).map((card) => card.name), "easy", lateEvening);
  assert.equal(nextCard(progress, lateEvening), null);
  assert.equal(stats(progress, lateEvening).newLeftToday, 0);
  assert.equal(stats(progress, at(6, 0, 5)).newLeftToday, 10);

  progress = allowMoreNewCards(progress, lateEvening);
  assert.equal(stats(progress, lateEvening).newLeftToday, 10);
  assert.equal(nextCard(progress, lateEvening)?.name, DECK[10].name);
  assert.equal(stats(progress, at(6, 0, 5)).newLeftToday, 10);
});

test("reviewing a seen card does not use up a new card", () => {
  const progress = rateAll(EMPTY_PROGRESS, [first, first, first], "again", at(5));
  assert.equal(stats(progress, at(5)).newLeftToday, 9);
});

test("a card still being learned is shown early instead of ending the session", () => {
  const now = at(5);
  const names = DECK.slice(0, 10).map((card) => card.name);
  let progress = rateAll(EMPTY_PROGRESS, names.slice(0, 9), "easy", now);
  progress = rate(progress, names[9], "good", now);
  assert.equal(nextCard(progress, now)?.name, names[9]);
  assert.equal(stats(progress, now).due, 1);

  progress = rate(progress, names[9], "good", now);
  assert.equal(nextCard(progress, now), null);
  assert.equal(stats(progress, now).due, 0);
});

test("the counts reach zero exactly when the session ends", () => {
  let progress = EMPTY_PROGRESS;
  const now = at(5);
  let shown = 0;
  for (let card = nextCard(progress, now); card; card = nextCard(progress, now)) {
    const { due, newLeftToday } = stats(progress, now);
    assert.ok(due + newLeftToday > 0);
    progress = rate(progress, card.name, "good", now);
    assert.ok(++shown < 100);
  }
  const { due, newLeftToday, learned, total } = stats(progress, now);
  assert.deepEqual({ due, newLeftToday, learned, total }, { due: 0, newLeftToday: 0, learned: 10, total: 60 });
});

test("a clock that was set back does not break rating", () => {
  const progress = rate(EMPTY_PROGRESS, first, "easy", at(9));
  assert.ok(dueIn(rate(progress, first, "good", at(5)), first, at(5)) > 0);
});

test("progress for a skill that left the deck is kept and ignored", () => {
  const card = rate(EMPTY_PROGRESS, first, "again", at(5)).cards[first];
  const progress: Progress = { ...EMPTY_PROGRESS, cards: { "retired-skill": card } };
  assert.equal(nextCard(progress, at(6))?.name, first);
  assert.equal(stats(progress, at(6)).due, 0);
  assert.equal(rate(progress, first, "good", at(6)).cards["retired-skill"], card);
});

function allNewCardsUsed(progress: Progress, now: Date): Progress {
  return { ...progress, newCards: { date: now.toDateString(), introduced: 10, limit: 10 } };
}
