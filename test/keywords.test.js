const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { KEYWORDS } = require("../out/keywords.js");

const read = (file) =>
  JSON.parse(readFileSync(path.join(__dirname, "..", file), "utf8"));
const compilerKeywords = read("test/fixtures/keywords.json");

test("matches the compiler keyword table", () => {
  const pairs = (keywords) =>
    keywords
      .map(({ nullscript, javascript }) => `${nullscript} → ${javascript}`)
      .sort();
  assert.deepEqual(pairs(KEYWORDS), pairs(compilerKeywords));
});

test("grammar highlights every keyword and nothing invented", () => {
  const { console: consoleRule, keywords } = read(
    "syntaxes/nullscript.tmLanguage.json",
  ).repository;
  const highlights = (text, word) =>
    [consoleRule, ...keywords.patterns].some(({ match }) =>
      new RegExp(match).exec(text)?.[0].endsWith(word),
    );
  const suffixes = { done: ":", test: " {", atLast: " {", grab: " (",
    attempt: " {",
    atlast: " {",
    fallback: ":",
    each: " (",
    during: " (",
    within: " (",
    shared: " x",
    kindof: " x",
  };
  const operators = ["above", "below", "atleast", "atmost", "isa", "among"];
  for (const { nullscript, scope } of compilerKeywords) {
    const text =
      scope === "console"
        ? `speak.${nullscript}`
        : operators.includes(nullscript)
          ? `a ${nullscript} b`
          : `${nullscript}${suffixes[nullscript] ?? ""}`;
    assert.ok(highlights(text, nullscript), nullscript);
  }
  for (const word of ["isnot", "bring", "choose", "above", "shared", "test(", "show("]) {
    assert.ok(!highlights(word, word), word);
  }
});
