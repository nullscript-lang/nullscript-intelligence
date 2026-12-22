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
  const { keywords } = read(
    "syntaxes/nullscript.tmLanguage.json",
  ).repository;
  const highlights = (text, word) =>
    keywords.patterns.some(({ match }) =>
      new RegExp(match).exec(text)?.[0].includes(word),
    );
  const positions = {
    func: "func a(",
    construct: "construct (",
    getter: "getter a",
    setter: "setter a",
    typename: "typename a",
    terminal: "terminal.log",
  };
  const operators = [
    "equals", "notequals", "above", "below", "atleast", "atmost",
    "isinstance", "within", "outof",
  ];
  for (const { nullscript } of compilerKeywords) {
    const text = operators.includes(nullscript)
      ? `a ${nullscript} b`
      : (positions[nullscript] ?? nullscript);
    assert.ok(highlights(text, nullscript), nullscript);
  }
  for (const word of ["whatever", "speak", "above", "func(", "equals("]) {
    assert.ok(!highlights(word, word), word);
  }
});
