// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTaskIndex } from "./task-index.mjs";

const skill = "sample-skill";
const target = "plugins/sample/skills/sample-skill/SKILL.md";
const skills = new Map([[skill, target]]);
const fixture = (name, path) => [
  "## Find a skill by task",
  "",
  "| Task | Skill |",
  "|---|---|",
  name ? "| Sample task | [" + String.fromCharCode(96) + name + String.fromCharCode(96) + "](" + path + ") |" : "",
  "",
  "## Install",
].join("\n");

test("accepts the canonical index entry", () => {
  assert.deepEqual(checkTaskIndex(fixture(skill, target), skills), []);
});

test("rejects an omitted entry", () => {
  assert.deepEqual(checkTaskIndex(fixture(), skills), ["missing task index entry for " + skill]);
});

test("rejects a stale skill name", () => {
  assert.deepEqual(checkTaskIndex(fixture("old-skill", target), skills), [
    "stale task index entry for old-skill",
    "missing task index entry for " + skill,
  ]);
});

test("rejects a broken target", () => {
  assert.deepEqual(checkTaskIndex(fixture(skill, "missing.md"), skills), [
    "incorrect task index target for " + skill,
  ]);
});
