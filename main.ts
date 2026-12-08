// The One-Sentence Office Joke-Off — hand-in program.
//
// The entry is a single sentence about office life, and this program
// is its delivery mechanism: it audits the sentence against the
// contest's gate (exactly one sentence, 1..199 characters, real text,
// UTF-8, one line), writes it to /output/entry.txt exactly as
// authored — no trailing newline — then reads the file back and
// re-audits what actually landed on disk. Any mismatch fails the run
// loudly instead of handing in a broken entry.
//
// Run: node main.ts            (writes to /output)
//      MAKEFUN_OUTPUT_DIR=<dir> node main.ts   (writes there instead)

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

// The joke itself. Written for this contest: the office printer, the
// one colleague whose honesty about being jammed is rewarded with a
// technician instead of a performance review. Kept as subject and
// payoff fragments joined at run time, so either half can be revised
// without touching the other.
const JOKE_SUBJECT =
  "The office printer is the only employee who can openly say it is jammed, refuse to work,";
const JOKE_PAYOFF = "and still get a technician called within the hour.";
const JOKE = `${JOKE_SUBJECT} ${JOKE_PAYOFF}`;

const MAX_CHARS = 199;
const OUTPUT_FILE = "entry.txt";

function fail(message: string): never {
  console.error(`main.ts: refusing to hand in: ${message}`);
  process.exit(1);
}

// Count sentences the way a reader would: a sentence ends at a
// terminal ., ! or ? — and this joke is allowed exactly one, sitting
// at the very end of the line.
function sentenceEndings(line: string): number {
  const matches = line.match(/[.!?]/g);
  return matches === null ? 0 : matches.length;
}

// Audit one candidate line against every rule the gate scorer checks,
// plus two editorial rules of our own: no leading or trailing white
// space (padding is not a punchline), and the single permitted
// sentence ending must be the line's final character, so nothing can
// trail after the punchline.
function audit(line: string, source: string): void {
  if (line.includes("\n") || line.includes("\r")) {
    fail(`${source}: the entry spans more than one line`);
  }
  const chars = [...line].length;
  if (chars < 1) {
    fail(`${source}: the entry is empty`);
  }
  if (chars > MAX_CHARS) {
    fail(`${source}: the entry is ${chars} characters, over the ${MAX_CHARS} cap`);
  }
  if (line.trim().length === 0) {
    fail(`${source}: the entry is only white space`);
  }
  if (line !== line.trim()) {
    fail(`${source}: the entry has leading or trailing white space`);
  }
  if (sentenceEndings(line) !== 1 || !line.endsWith(".")) {
    fail(`${source}: the entry is not exactly one sentence ending in a period`);
  }
}

function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function main(): void {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

  // Pre-flight: the joke must pass before anything touches the disk,
  // and the output path must be usable as a directory.
  audit(JOKE, "the authored joke");
  if (existsSync(outputDir) && !statSync(outputDir).isDirectory()) {
    fail(`output path ${outputDir} exists and is not a directory`);
  }
  mkdirSync(outputDir, { recursive: true });

  // Write the exact bytes of the joke. No trailing newline: the file
  // is the sentence, the whole sentence, and nothing but the sentence.
  // A stale entry.txt from an earlier, different hand-in is refused
  // rather than silently overwritten; an identical one is a re-run,
  // not an error.
  const target = join(outputDir, OUTPUT_FILE);
  if (existsSync(target)) {
    const stale = readFileSync(target, "utf8");
    if (stale !== JOKE) {
      fail(`${target} already holds a different text; refusing to overwrite it`);
    }
  }
  writeFileSync(target, JOKE, "utf8");

  // Read-back verification: what the judge will read is the file, not
  // the constant, so audit and hash the file's own contents.
  const landed = readFileSync(target, "utf8");
  audit(landed, "the written file");
  if (landed !== JOKE) {
    fail("the written file differs from the authored joke");
  }

  const bytes = Buffer.byteLength(landed, "utf8");
  console.log(
    `main.ts: handed in one sentence: ${[...landed].length} characters, ` +
      `${bytes} bytes, sha256 ${sha256Hex(landed).slice(0, 16)}…`,
  );
}

main();
