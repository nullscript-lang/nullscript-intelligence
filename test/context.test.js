const assert = require("node:assert/strict");
const { test } = require("node:test");
const { completionContext, isInsideTextOrComment } = require("../out/context.js");

const kind = (text) => completionContext(text).kind;

test("detects member access while typing", () => {
  assert.deepEqual(completionContext("  terminal.err"), {
    kind: "member",
    object: "terminal",
  });
  assert.equal(kind("my.terminal."), "none");
  assert.equal(kind("f(...it"), "statement");
});

test("detects import positions", () => {
  assert.equal(kind("importing "), "import-clause");
  assert.equal(kind("importing { a, b"), "imported-names");
  assert.equal(kind("importing { a } from '"), "module");
  assert.equal(kind("incase (because importing "), "statement");
});

test("detects text and comments", () => {
  const inside = (text) => isInsideTextOrComment(text, text.length);
  assert.ok(inside("terminal.log('it is"));
  assert.ok(inside("a(); // it's"));
  assert.ok(inside("/* a\nb"));
  assert.ok(inside("`a ${b} c"));
  assert.ok(!inside("`a ${"));
  assert.ok(!inside("`${{ a: 1 }"));
  assert.ok(!inside('a("it\'s"); '));
  assert.ok(!inside("a(); // it's\nb"));
  assert.ok(!inside("'http://x'; "));
});
