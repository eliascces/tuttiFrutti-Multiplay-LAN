import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CATEGORIES, DEFAULT_SECONDS, LETTERS, letterDeck, practicePoints } from "../js/rules.js";

test("practice preserves defaults and validates every answer consistently", () => {
  assert.equal(DEFAULT_SECONDS, 120);
  assert.equal(DEFAULT_CATEGORIES.length, 6);
  assert.equal(practicePoints("A", "A"), 0);
  assert.equal(practicePoints("Ávila", "A"), 10);
  const draw = letterDeck(() => 0);
  assert.equal(Array.from({ length: LETTERS.length }, draw).join(""), LETTERS);
});
