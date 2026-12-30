import assert from "node:assert/strict";
import { test } from "node:test";
import katex from "katex";
import { DECK, TOPIC_NAMES } from "./deck.ts";

const inlineText = (card: (typeof DECK)[number]) => [
  card.question,
  card.answer,
  card.trap ?? "",
  ...(card.options ?? []),
  ...(card.points ?? []),
  ...(card.steps ?? []).map(([, note]) => note),
];

test("card names are unique, because progress is stored under them", () => {
  assert.equal(new Set(DECK.map((card) => card.name)).size, DECK.length);
});

test("the mixed deck starts with one card from every topic", () => {
  assert.deepEqual(
    DECK.slice(0, TOPIC_NAMES.length).map((card) => card.topic),
    TOPIC_NAMES,
  );
});

for (const card of DECK) {
  test(`${card.name} renders and is complete`, () => {
    const inline = inlineText(card).flatMap((text) => {
      const plain = text.replace(/`[^`]+`/g, "");
      assert.equal(plain.split("$").length % 2, 1, `unclosed $ in: ${text}`);
      assert.equal(plain.split("**").length % 2, 1, `unclosed ** in: ${text}`);
      return [...plain.matchAll(/\$([^$]+)\$/g)].map((match) => match[1]);
    });
    const display = [...(card.formula ?? []), ...(card.steps ?? []).map(([line]) => line)];
    for (const source of [...inline, ...display]) {
      assert.doesNotThrow(() => katex.renderToString(source, { throwOnError: true, strict: "error" }), source);
    }

    assert.equal(card.kind === "Multiple choice", card.options !== undefined);
    if (card.options) assert.ok(card.options[card.correct ?? -1], "correct points at an option");
    if (card.kind === "Code review") assert.ok(card.code);
    if (card.kind === "Coding") assert.ok(card.solution);
  });
}
