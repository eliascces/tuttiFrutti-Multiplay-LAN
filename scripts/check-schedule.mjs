import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const path = process.argv[2] ?? "../cronograma-tutifruti-lan.json";
const plan = JSON.parse(readFileSync(path, "utf8"));
assert.equal(plan.repo, "tuttiFrutti-Multiplay-LAN");
assert.equal(plan.timezone, "America/Lima");
assert.equal(plan.commits.length, 108);
const history = execFileSync("git", ["log", "--reverse", "--format=%aI%x09%cI%x09%s", plan.base.hash + "..HEAD"], { encoding: "utf8" }).trim().split(/\r?\n/);
assert.deepEqual(history, plan.commits.map(({ n, timestamp, title }, index) => {
  assert.equal(n, index + 1);
  return [timestamp, timestamp, title].join("\t");
}));
console.log("108 pasos verificados, con fecha de autor y de commit en hora de Lima.");
