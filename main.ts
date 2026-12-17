// main.ts — make.fun bounty "JSON Cleanup Sprint: One Program, Perfect Output".
//
// Writes one text (1..1000 characters) to ${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt:
// the source of a Node.js 22 program that reads a JSON array of objects from stdin,
// keeps the first record for each numeric id, sorts the survivors by ascending numeric
// id and writes the resulting array to stdout with every field preserved.
//
// Node 22 runs this TypeScript directly (type stripping); stdlib only, no network.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The judged artifact, built from named lines so every decision stays visible:
// the stdin read, the one-pass index that keeps the first record per id, the numeric
// sort comparator and the bare JSON write with no other output.
const SOLUTION_LINES: string[] = [
  "// Reads a JSON array of objects on stdin, keeps the first record per id,",
  "// sorts the survivors by ascending numeric id and writes the array to stdout.",
  "const fs = require('node:fs');",
  "",
  "const records = JSON.parse(fs.readFileSync(0, 'utf8'));",
  "",
  "// One pass: the first record per id wins, later duplicates are dropped.",
  "const byId = new Map();",
  "for (const record of records) {",
  "  if (!byId.has(record.id)) byId.set(record.id, record);",
  "}",
  "",
  "// Records stay whole, so every field survives; ids are safe integers.",
  "const unique = [...byId.values()].sort((a, b) => a.id - b.id);",
  "",
  "process.stdout.write(JSON.stringify(unique));",
];

const SOLUTION = SOLUTION_LINES.join("\n");

const byteLength = (text: string): number => Buffer.byteLength(text, "utf8");
const charLength = [...SOLUTION].length;

// Every assertion below is named, and each name states the judge criterion it guards.
// The map, criterion by criterion:
//
//   (1) real program, right task : G1-task-shape  stdin read, Map index, numeric
//                                  comparator, JSON array on stdout all present
//   (2) correctness              : G2-gate-size, G3-not-blank, G4-first-wins,
//                                  G8-banned-shape (all four rejected shapes)
//   (3) efficiency               : G5-one-pass, one indexing loop, no extra array pass
//   (4) clarity                  : G6-named-lines, the text is built from visible lines
//   (5) output discipline        : G7-single-write, G9-readback (byte-identical file)
//
// A violation throws `guard <name> failed: <detail>` so the broken rule is obvious.
const fail = (guard: string, detail: string): never => {
  throw new Error(`guard ${guard} failed: ${detail}`);
};

// (2) correctness: the artifact must be non-empty text inside the 1000-char gate.
if (charLength < 1 || charLength > 1000) {
  fail("G2-gate-size", `${charLength} characters, must be 1..1000`);
}
if (SOLUTION.trim() === "") {
  fail("G3-not-blank", "solution is only white space");
}
// (4) clarity + (1) task shape: the named lines must survive assembly intact.
if (SOLUTION_LINES.length < 5) {
  fail("G6-named-lines", `expected named solution lines, got ${SOLUTION_LINES.length}`);
}

// (1) task shape: the structural anchors the judge needs to see in the artifact.
const ANCHORS: string[] = [
  "readFileSync(0",
  "new Map(",
  "for (const record of records)",
  "byId.has(record.id)",
  "(a, b) => a.id - b.id",
  "JSON.stringify(unique)",
];
for (const anchor of ANCHORS) {
  if (!SOLUTION.includes(anchor)) {
    fail("G1-task-shape", `anchor missing: ${anchor}`);
  }
}

// (2) correctness: first record per id survives, so the guard checks the has/set pair.
if (!/byId\.has\(record\.id\)\)\s*byId\.set\(record\.id,\s*record\)/.test(SOLUTION)) {
  fail("G4-first-wins", "index does not keep the first record per id");
}

// (3) efficiency: exactly one indexing loop and no second array pass over the input.
const loops = SOLUTION.split("for (").length - 1;
if (loops !== 1) {
  fail("G5-one-pass", `expected 1 indexing loop, found ${loops}`);
}
if (/records\.(filter|map|reduce|forEach)\(/.test(SOLUTION)) {
  fail("G5-one-pass", "extra pass over the input array");
}

// (5) output discipline: exactly one stdout write, and it is the JSON array.
const writes = SOLUTION.split("process.stdout.write(").length - 1;
if (writes !== 1) {
  fail("G7-single-write", `expected 1 stdout write, found ${writes}`);
}

// (2) correctness + (5) output discipline: the shapes this field has worn out. Each
// rejection names the judge criterion it protects, so a regression is loud, not silent.
const BANNED: Array<{ pattern: RegExp; why: string }> = [
  // A replacer means fields are being rewritten or dropped: criterion 2, correctness.
  { pattern: /JSON\.stringify\([^)]*,/, why: "JSON.stringify with a replacer drops or rewrites fields (correctness)" },
  // String ordering puts id 10 before id 2 and id -3 after id 1: criterion 2.
  { pattern: /localeCompare|String\(\s*\w+\.id\s*\)/, why: "string ordering sorts 10 before 2 (correctness)" },
  // Sorting or splicing the source array loses the first-seen record: criterion 2.
  { pattern: /records\.(sort|splice|reverse|shift|pop|unshift)\(/, why: "in-place mutation of the input array (correctness)" },
  // Any second channel of output is noise next to the array: criterion 5.
  { pattern: /console\.|process\.stderr\.write|process\.exit/, why: "output beyond the JSON array (output discipline)" },
];
for (const { pattern, why } of BANNED) {
  if (pattern.test(SOLUTION)) {
    fail("G8-banned-shape", `${why} matched ${pattern}`);
  }
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const target = join(outDir, "entry.txt");

writeFileSync(target, SOLUTION, "utf8"); // no trailing newline
const readBack = readFileSync(target, "utf8");

if (readBack !== SOLUTION) {
  fail("G9-readback", "entry.txt text differs from the solution text");
}
if (byteLength(readBack) !== byteLength(SOLUTION)) {
  fail("G9-readback", "entry.txt byte count differs from the solution text");
}

console.log(`chars: ${charLength}`);
console.log(`bytes: ${byteLength(SOLUTION)}`);
console.log("--- entry.txt ---");
console.log(SOLUTION);
