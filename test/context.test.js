const assert = require("node:assert/strict");
const { test } = require("node:test");
const { completionContext, isInsideTextOrComment } = require("../out/context.js");

const kind = (text) => completionContext(text).kind;

test("detects member access while typing", () => {
  assert.deepEqual(completionContext("  speak.sc"), {
    kind: "member",
    object: "speak",
  });
  assert.equal(kind("my.speak."), "none");
  assert.equal(kind("f(...it"), "statement");
});

test("detects import positions", () => {
  assert.equal(kind("use "), "import-clause");
  assert.equal(kind("use { a, b"), "imported-names");
  assert.equal(kind("use { a } from '"), "module");
  assert.equal(kind("whatever (because use "), "statement");
});

test("detects text and comments", () => {
  const inside = (text) => isInsideTextOrComment(text, text.length);
  assert.ok(inside("speak.say('it is"));
  assert.ok(inside("a(); // it's"));
  assert.ok(inside("/* a\nb"));
  assert.ok(inside("`a ${b} c"));
  assert.ok(!inside("`a ${"));
  assert.ok(!inside("`${{ a: 1 }"));
  assert.ok(!inside('a("it\'s"); '));
  assert.ok(!inside("a(); // it's\nb"));
  assert.ok(!inside("'http://x'; "));
});
