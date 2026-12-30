import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProgress } from "../flashcards/storage.ts";
import { DECK } from "./deck.ts";
import { EMPTY_PROGRESS, scheduleFor, setPace, type Progress } from "./schedule.ts";
import { FORMAT } from "./storage.ts";

const at = (day: number, hour = 9, minute = 0) => new Date(2026, 0, day, hour, minute);
const all = scheduleFor(null);
const DAY = 86_400_000;

function studyDay(progress: Progress, day: number, rating: "good" | "easy" = "good") {
  let now = at(day);
  let ratings = 0;
  for (let card = all.nextCard(progress, now); card; card = all.nextCard(progress, now)) {
    progress = all.rate(progress, card.name, rating, now);
    now = new Date(now.getTime() + 60_000);
    ratings += 1;
    assert.ok(ratings < 1000, "the session ends");
  }
  return progress;
}

test("test soon covers the whole deck in three days and brings every card back each day", () => {
  let progress: Progress = EMPTY_PROGRESS;
  for (const day of [1, 2, 3]) progress = studyDay(progress, day);
  assert.equal(all.stats(progress, at(3, 23)).unseen, 0);
  assert.equal(all.stats(progress, at(4)).due, DECK.length);
});

test("test soon never schedules past a day, whatever the rating", () => {
  let progress: Progress = EMPTY_PROGRESS;
  for (const day of [1, 2, 3, 4]) {
    progress = all.rate(progress, DECK[0].name, "easy", at(day));
    const due = progress.cards[DECK[0].name]?.due.getTime() ?? 0;
    assert.ok(due - at(day).getTime() <= DAY);
  }
  assert.equal(all.previewIntervals(progress, DECK[0].name, at(5)).easy, "1d");
});

test("switching to test soon pulls far cards in, and long term lets gaps grow again", () => {
  const steady = setPace(EMPTY_PROGRESS, "steady");
  const far = all.rate(steady, DECK[0].name, "easy", at(1));
  assert.ok((far.cards[DECK[0].name]?.due.getTime() ?? 0) > at(5).getTime());
  const near = setPace(far, "sprint");
  assert.equal(near.cards[DECK[0].name]?.due.getTime(), at(2).getTime());
  assert.notEqual(all.previewIntervals(setPace(near, "steady"), DECK[0].name, at(2)).easy, "1d");
});

test("a topic shows only its own cards", () => {
  const coding = scheduleFor("Coding");
  assert.equal(coding.nextCard(EMPTY_PROGRESS, at(1))?.topic, "Coding");
  assert.equal(coding.stats(EMPTY_PROGRESS, at(1)).total, DECK.filter((card) => card.topic === "Coding").length);
});

test("extra practice goes through the weakest cards once, then stops", () => {
  const [strong, weak] = DECK.map((card) => card.name);
  const empty = { ...EMPTY_PROGRESS, newCards: { date: at(1).toDateString(), introduced: 0, limit: 0 } };
  let progress = all.rate(all.rate(empty, strong, "easy", at(1)), weak, "hard", at(1));
  progress = all.rate(progress, weak, "easy", at(1, 9, 10));
  const practice = { names: all.weakest(progress, 2), startedAt: at(1, 10) };
  assert.deepEqual(practice.names, [weak, strong]);
  assert.equal(all.nextCard(progress, at(1, 10)), null);
  for (const name of practice.names) {
    assert.equal(all.nextCard(progress, at(1, 10), practice)?.name, name);
    progress = all.rate(progress, name, "good", at(1, 10, 1));
  }
  assert.equal(all.nextCard(progress, at(1, 10, 2), practice), null);
});

test("progress and pace survive a save", () => {
  const progress = setPace(all.rate(EMPTY_PROGRESS, DECK[0].name, "good", at(1)), "steady");
  assert.deepEqual(parseProgress(JSON.stringify(progress), FORMAT), { progress, intact: true });
});
