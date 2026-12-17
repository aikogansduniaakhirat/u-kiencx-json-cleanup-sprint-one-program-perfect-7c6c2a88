// main.ts — make.fun bounty "JSON Cleanup Sprint: One Program, Perfect Output".
//
// Writes one text (1000 characters at most) to ${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt:
// the source of a Node.js 22 program that reads a JSON array of objects from stdin,
// keeps the first record for each id, sorts the survivors by ascending numeric id and
// writes the resulting array to stdout with every field intact.
//
// Node 22 runs this TypeScript directly (type stripping); stdlib only, no network.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The judged artifact is composed line by line so every decision stays visible:
// the stdin read, the single indexing pass that keeps the first record per id, the
// numeric sort and the bare JSON write with no other output.
const SOLUTION_LINES: string[] = [
  "// Reads a JSON array of objects from stdin, keeps the first record for each id,",
  "// sorts the survivors by ascending numeric id, writes the array to stdout.",
  "// Standard library only; ids are safe integers, so a - b orders them numerically.",
  "const fs = require('node:fs');",
  "",
  "const records = JSON.parse(fs.readFileSync(0, 'utf8'));",
  "",
  "// One pass: the first record for each id survives, later duplicates are dropped.",
  "const byId = new Map();",
  "for (const record of records) {",
  "  if (!byId.has(record.id)) byId.set(record.id, record);",
  "}",
  "",
  "const sorted = [...byId.values()].sort((a, b) => a.id - b.id);",
  "",
  "// The records are kept whole: nothing is mapped to new objects, so no field is lost.",
  "process.stdout.write(JSON.stringify(sorted));",
  "",
];

const SOLUTION = SOLUTION_LINES.join("\n");

// Guard the house gate locally: UTF-8 text of 1 to 1000 characters, not only space.
const bytes = Buffer.byteLength(SOLUTION, "utf8");
if (bytes > 1000 || SOLUTION.trim() === "") {
  throw new Error("solution text is outside the gate window");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), SOLUTION, "utf8");
