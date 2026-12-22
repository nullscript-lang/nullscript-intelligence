const assert = require("node:assert/strict");
const path = require("node:path");
const { test } = require("node:test");
const { bundledAssets } = require("../out/service/assets.js");
const { hoverAt } = require("../out/service/hover.js");
const {
  NullScriptService,
} = require("../out/service/language-service.js");
const { problemsIn, replacementFor } = require("../out/service/problems.js");
const {
  definitionsAt,
  signatureAt,
  suggestionDetails,
  suggestionsAt,
} = require("../out/service/suggestions.js");

const project = path.join(__dirname, "fixtures/project");
const main = path.join(project, "main.ns");
const texts = new Map();
let changes = 0;
const service = new NullScriptService(
  bundledAssets(path.join(__dirname, "..")),
  {
    version: (file) => texts.get(file)?.version,
    text: (file) => texts.get(file)?.text,
  },
);

function edit(text, name = "draft.ns") {
  const file = path.join(project, name);
  changes += 1;
  texts.set(file, { text, version: `edit-${changes}` });
  return file;
}

function atCursor(marked) {
  const offset = marked.indexOf("|");
  return [service, edit(marked.replace("|", "")), offset];
}

const hover = (marked) => hoverAt(...atCursor(marked));
const source = service.open(main).source;
const hoverMain = (text, inside = 0) =>
  hoverAt(service, main, source.indexOf(text) + inside);

test("explains every element of a program", () => {
  const silent = [];
  for (const { 0: word, index } of source.matchAll(
    /[\w$]+|"[^"]*"|[^\s\w(){}[\];,.:"`$]+/g,
  )) {
    if (!hoverAt(service, main, index)) {
      silent.push(`${word} at ${index}`);
    }
  }
  assert.deepEqual(silent, []);
});

test("shows types in NullScript words", () => {
  assert.equal(hoverMain("names =").signature, "constant names: string[]");
  assert.match(hoverMain("greet(id)").signature, /^func greet\(id: any\)/);
  assert.match(hoverMain("Counter()").signature, /^anew Counter\(\): Counter$/);
  assert.match(hoverMain("user.age", 5).signature, /age: number/);
});

test("shows documentation from other files", () => {
  const { signature, text } = hoverMain("loadUser(id)");
  assert.match(signature, /^loadUser\(id: number\)/);
  assert.deepEqual(text, [
    "Loads one user.",
    "`id` The number of the user",
    "Returns the user",
  ]);
});

test("covers built-ins, keywords, literals, and symbols", () => {
  assert.match(hoverMain("includes").text[0], /Determines whether an array/);
  assert.match(hoverMain("readFile(").signature, /^readFile\(path/);
  assert.match(hoverMain("asyncly").text[0], /`async` in JavaScript/);
  assert.match(hoverMain("/a+/gi").text[0], /ignore upper and lower case/);
  assert.match(hoverMain("255").text[0], /0xff/);
  assert.match(hoverMain("??").text[0], /Fallback/);
  assert.match(hover("let a = 1 =|== 2;").text[0], /write `equals`/);
});

test("points at the word under the cursor", () => {
  const { start, length } = hoverMain("names.includes", 2);
  assert.equal(source.slice(start, start + length), "names");
  assert.equal(hover("let a = 1;  | "), undefined);
  assert.equal(hover("// a com|ment"), undefined);
});

test("treats a keyword used as a property as a property", () => {
  assert.match(hover("({ above: 1 }).ab|ove;").signature, /above: number/);
});

test("suggests members while the code is unfinished", () => {
  const names = (marked) =>
    suggestionsAt(...atCursor(marked)).entries.map(({ name }) => name);
  assert.ok(names('constant word = "a";\nword.|').includes("toUpperCase"));
  assert.ok(names("terminal.lo|").includes("log"));
  assert.ok(names("func f(first) { incase (fi| }").includes("first"));
  assert.ok(names('importing { | } from "./users.ns";').includes("loadUser"));
  const cursor = atCursor('constant word = "a";\nword.|');
  assert.match(
    suggestionDetails(...cursor, "toUpperCase").signature,
    /toUpperCase\(\): string/,
  );
});

test("describes the call being written", () => {
  const { signatures, activeParameter } = signatureAt(
    ...atCursor("func add(left, right) {}\nadd(1, |"),
  );
  assert.match(signatures[0].label, /^add\(left: any, right: any\)/);
  assert.equal(activeParameter, 1);
});

test("finds definitions in the NullScript source", () => {
  const [{ file, text, start, length }] = definitionsAt(
    service,
    main,
    source.indexOf("loadUser(id)"),
  );
  assert.equal(path.basename(file), "users.ns");
  assert.equal(text.slice(start, start + length), "loadUser");
});

test("reports no problems in a correct program", () => {
  assert.deepEqual(problemsIn(service, main, true), []);
});

test("reports mistakes that need type information", () => {
  const cases = {
    'terminal.log("a".toUperCase());': ["unknown-property", "toUperCase"],
    "func f(a) {}\nf(1, 2);": ["wrong-value-count", "2"],
    "constant a = 5;\na();": ["not-a-function", "a"],
    'terminal.log("a" * 2);': ["not-a-number", '"a"'],
    'importing { loadUse } from "./users.ns";\nloadUse();': [
      "missing-export",
      "loadUse",
    ],
    'importing "./nowhere.ns";': ["missing-file", '"./nowhere.ns"'],
    'importing x from "nowhere";\nterminal.log(x);': [
      "missing-package",
      '"nowhere"',
    ],
  };
  for (const [text, [code, word]] of Object.entries(cases)) {
    const problems = problemsIn(service, edit(text), true);
    assert.deepEqual(
      problems.map((problem) => [
        problem.code,
        text.slice(problem.start, problem.start + problem.length),
      ]),
      [[code, word]],
      JSON.stringify(problems),
    );
  }
});

test("offers the suggested word as a fix", () => {
  const [problem] = problemsIn(service, edit('"a".toUperCase();'), true);
  assert.equal(replacementFor(problem.help), "toUpperCase");
  const [keyword] = problemsIn(service, edit("const a = 1;"), true);
  assert.equal(replacementFor(keyword.message), "constant");
});
