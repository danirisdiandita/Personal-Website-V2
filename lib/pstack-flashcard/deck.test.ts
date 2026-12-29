import assert from "node:assert/strict";
import { test } from "node:test";
import { commandFor, DECK, sourceUrl } from "./deck.ts";

test("card names are unique", () => {
  assert.equal(new Set(DECK.map((card) => card.name)).size, DECK.length);
});

test("poteto-mode and poteto-help come first and principles come last", () => {
  assert.deepEqual(DECK.slice(0, 2).map((card) => card.name), ["poteto-mode", "poteto-help"]);
  const kinds = DECK.map((card) => card.kind);
  assert.equal(kinds.indexOf("principle"), kinds.lastIndexOf("skill") + 1);
});

test("commands use each platform's own prefix", () => {
  assert.equal(commandFor("poteto-mode", "claude"), "/pstack:poteto-mode");
  assert.equal(commandFor("poteto-mode", "codex"), "$pstack:poteto-mode");
});

test("the source link points at the skill's folder", () => {
  assert.equal(sourceUrl("how"), "https://github.com/cursor/plugins/tree/main/pstack/skills/how");
});

for (const card of DECK) {
  test(`${card.name} is a complete card that does not give itself away`, () => {
    for (const text of [card.usage, card.description, card.example]) {
      assert.equal(text, text.trim());
      assert.notEqual(text, "");
      assert.doesNotMatch(text, /\u2014|\u2013/);
      assert.doesNotMatch(text, /[/$]pstack:/, "the UI adds the command");
    }
    assert.doesNotMatch(card.usage, /[.!?]$/);
    assert.match(card.description, /\.$/);

    const bareName = card.name.replace(/^principle-/, "").replaceAll("-", "[- ]");
    assert.doesNotMatch(card.usage, new RegExp(`\\b${bareName}\\b`, "i"));
    assert.equal(card.kind === "principle", card.name.startsWith("principle-"));
    if (card.kind === "principle") {
      assert.match(card.phrase, /^[a-z].*[a-zA-Z]$/);
      assert.doesNotMatch(card.description, /poteto-mode/, "the UI says how poteto-mode applies it");
    }
  });
}
