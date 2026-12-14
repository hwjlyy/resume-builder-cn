"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { validateState, blankState, sampleState, escapeHtml } = require("../app.js");

test("sample state validates and round-trips", () => {
  const s = sampleState();
  assert.deepStrictEqual(validateState(JSON.parse(JSON.stringify(s))), s);
});

test("blank state validates", () => {
  assert.ok(validateState(blankState()));
});

test("rejects non-objects and wrong field types", () => {
  assert.strictEqual(validateState(null), null);
  assert.strictEqual(validateState("x"), null);
  assert.strictEqual(validateState({ name: 123 }), null);
  assert.strictEqual(validateState({ theme: "red" }), null);
  assert.strictEqual(validateState({ work: "nope" }), null);
  assert.strictEqual(validateState({ work: [{ org: 1 }] }), null);
});

test("missing lists default to one blank entry", () => {
  const s = validateState({ name: "张三" });
  assert.strictEqual(s.work.length, 1);
  assert.strictEqual(s.project.length, 1);
});

test("escapeHtml neutralizes markup", () => {
  assert.strictEqual(escapeHtml('<img src=x onerror="a">'),
    "&lt;img src=x onerror=&quot;a&quot;&gt;");
});
