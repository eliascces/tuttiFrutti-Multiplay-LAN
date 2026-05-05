import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CATEGORIES, DEFAULT_SECONDS, LETTERS, letterDeck, practicePoints, rankPlayers, scoreRows, wordKey } from "../js/rules.js";

test("practice preserves defaults and validates every answer consistently", () => {
  assert.equal(DEFAULT_SECONDS, 120);
  assert.equal(DEFAULT_CATEGORIES.length, 6);
  assert.equal(practicePoints("A", "A"), 0);
  assert.equal(practicePoints("Ávila", "A"), 10);
  const draw = letterDeck(() => 0);
  assert.equal(Array.from({ length: LETTERS.length }, draw).join(""), LETTERS);
});


test("las tildes se comparan eñe aparte", () => {
  assert.equal(wordKey("  áVILA  "), "AVILA");
  assert.equal(wordKey("a\u0301rbol     alto"), "ARBOL ALTO");
  assert.equal(wordKey("niño"), "NIÑO");
  assert.notEqual(wordKey("niño"), wordKey("nino"));
});


test("distingue duplicados, únicos e inválidos dentro de cada categoría", () => {
  const words = [["place","Ávila"],["place","  avila "],["place","Arequipa"],["name","Avila"],["name","A"],["name",""]];
  const rows = scoreRows(words.map(([category,word]) => ({ category, word })), "A");
  assert.deepEqual(rows.map(row => row.points), [5, 5, 10, 10, 0, 0]);
});


test("recalcula duplicados y comparte puestos en el empate", () => {
  const a = { category: "place", word: "Ávila" };
  assert.deepEqual(scoreRows([a,{...a,rejected:true}], "A").map(row=>row.points), [10,0]);
  assert.deepEqual(rankPlayers([{total:5},{total:10},{total:10}]).map(row=>row.rank), [1,1,3]);
});
