// SPDX-License-Identifier: MIT
// The example consumer, from an empty checkout: vendored installer, a lock for the commit under
// test, apply, check, then open a skill and its reference. No global configuration is touched.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { makeLock } from "./release.mjs";
import { gitIn, initRepo, tempDir } from "./test-fixture.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const example = join(root, "examples", "consumer");

const node = (cwd, ...args) => {
  const r = spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};

test("the example consumer resolves a skill and its reference from an empty checkout", (t) => {
  const consumer = join(tempDir(t, "swg consumer "), "empty checkout");
  mkdirSync(consumer);
  initRepo(consumer);
  cpSync(example, consumer, { recursive: true });
  mkdirSync(join(consumer, "tools"));
  copyFileSync(join(root, "scripts", "install-skills.mjs"), join(consumer, "tools", "install-skills.mjs"));

  // The placeholder lock fails safely and writes nothing.
  const placeholder = node(consumer, "tools/install-skills.mjs", "apply", "--lock", "swg-agent-skills.lock.json", "--source", root);
  assert.equal(placeholder.code, 1, placeholder.out);
  assert.match(placeholder.out, /does not have commit 0{40}/);
  assert.ok(!existsSync(join(consumer, ".agents")));

  const selected = JSON.parse(readFileSync(join(example, "swg-agent-skills.lock.json"), "utf8")).plugins;
  const lock = makeLock(root, { release: "v0.0.0-test", plugins: selected.join(","), source: root });
  writeFileSync(join(consumer, "swg-agent-skills.lock.json"), JSON.stringify(lock, null, 2) + "\n");
  const apply = node(consumer, "tools/install-skills.mjs", "apply", "--lock", "swg-agent-skills.lock.json");
  assert.equal(apply.code, 0, apply.out);
  const check = node(consumer, "tools/install-skills.mjs", "check", "--lock", "swg-agent-skills.lock.json");
  assert.equal(check.code, 0, check.out);
  assert.match(check.out, new RegExp(`at ${lock.commit}`));

  const skill = join(consumer, ".agents", "skills", "swg-handoff-triage");
  assert.match(readFileSync(join(skill, "SKILL.md"), "utf8"), /^---\nname: swg-handoff-triage\n/);
  assert.match(readFileSync(join(skill, "references", "brief-template.md"), "utf8"), /^# Brief template/);
  // Every task-table path in the example AGENTS.md exists after apply.
  for (const [, path] of readFileSync(join(consumer, "AGENTS.md"), "utf8").matchAll(/`(\.agents\/skills\/[^`]+)`/g)) {
    assert.ok(existsSync(join(consumer, ...path.split("/"))), path);
  }
  // The generated files are ignored by the example's .gitignore.
  assert.equal(gitIn(consumer, "status", "--porcelain", "--", ".agents", ".claude"), "");
});
