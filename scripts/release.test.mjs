// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkBump, main, makeInventory, planRelease, verify } from "./release.mjs";
import { gitIn, sourceRepo, tempDir, writeFile, writePlugin } from "./test-fixture.mjs";

const digests = (text) => new Map(JSON.parse(text).plugins.flatMap((p) => [
  ...p.files.map((f) => [`${p.name}/${f.path}`, f.sha256]),
  ...p.skills.flatMap((s) => s.files.map((f) => [`${s.name}/${f.path}`, f.sha256])),
]));

test("two runs on the same commit produce identical inventories", (t) => {
  const { repo, commit } = sourceRepo(t);
  const sha = commit("first");
  const a = makeInventory(repo, "v0.1.0", sha);
  assert.equal(makeInventory(repo, "v0.1.0", sha), a);
  const parsed = JSON.parse(a);
  assert.equal(parsed.commit, sha);
  assert.deepEqual(parsed.plugins.map((p) => [p.name, p.version, p.skills.map((s) => s.name)]),
    [["alpha", "0.1.0", ["alpha-one", "alpha-two"]], ["beta", "0.1.0", ["beta-one"]]]);
});

test("the inventory comes from the commit, not the working tree", (t) => {
  const { repo, commit } = sourceRepo(t);
  const sha = commit("first");
  const before = makeInventory(repo, "v0.1.0", sha);
  writeFile(repo, "plugins/alpha/skills/alpha-one/references/note.md", "uncommitted\r\n");
  assert.equal(makeInventory(repo, "v0.1.0", sha), before);
});

for (const [what, rel] of [["a reference", "plugins/alpha/skills/alpha-one/references/note.md"], ["a script", "plugins/alpha/skills/alpha-one/scripts/run.ps1"]]) {
  test(`changing only ${what} changes only its digest`, (t) => {
    const { repo, commit } = sourceRepo(t);
    const a = digests(makeInventory(repo, "v0.1.0", commit("first")));
    writeFile(repo, rel, "changed\n");
    const b = digests(makeInventory(repo, "v0.1.0", commit("second")));
    const changed = [...a.keys()].filter((k) => a.get(k) !== b.get(k));
    assert.deepEqual(changed, [rel.replace(/^plugins\/alpha\/skills\//, "")]);
  });
}

test("the inventory records the installer's digest when the commit has one", (t) => {
  const { repo, commit } = sourceRepo(t);
  assert.equal(JSON.parse(makeInventory(repo, "v0.1.0", commit("first"))).installer, null);
  writeFile(repo, "scripts/install-skills.mjs", "// installer\n");
  const parsed = JSON.parse(makeInventory(repo, "v0.1.0", commit("installer")));
  assert.deepEqual(parsed.installer, { path: "scripts/install-skills.mjs", sha256: createHash("sha256").update("// installer\n").digest("hex") });
});

test("the first release has a baseline and no errors", (t) => {
  const { repo, commit } = sourceRepo(t);
  commit("first");
  const r = checkBump(repo);
  assert.equal(r.base, null);
  assert.deepEqual(r.errors, []);
  assert.equal(r.notes.length, 2);
});

test("changed plugin contents without a version bump are rejected; unchanged plugins keep theirs", (t) => {
  const { repo, commit } = sourceRepo(t);
  gitIn(repo, "tag", "-a", "v0.1.0", commit("first"), "-m", "v0.1.0");
  writeFile(repo, "plugins/alpha/skills/alpha-one/scripts/run.ps1", "# SPDX-License-Identifier: MIT\n'changed'\n");
  commit("script");
  assert.deepEqual(checkBump(repo).errors, ["alpha: files changed since v0.1.0 but the version is still 0.1.0; raise it in both manifests"]);
  writePlugin(repo, "alpha", "0.1.1");
  commit("bump");
  const r = checkBump(repo);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.notes, ["changed: alpha 0.1.0 -> 0.1.1", "unchanged: beta 0.1.0"]);
});

test("a lower version is rejected", (t) => {
  const { repo, commit } = sourceRepo(t);
  gitIn(repo, "tag", "v0.1.0", commit("first"));
  writePlugin(repo, "beta", "0.0.9");
  commit("down");
  assert.deepEqual(checkBump(repo).errors, ["beta: version 0.0.9 is lower than 0.1.0 in v0.1.0"]);
});

test("mismatched manifests are rejected", (t) => {
  const { repo, commit } = sourceRepo(t);
  writePlugin(repo, "beta", "0.2.0", "0.1.0");
  const sha = commit("mismatch");
  assert.throws(() => makeInventory(repo, "v0.1.0", sha), /manifests disagree on version/);
});

test("verify accepts a release and rejects a moved tag or an inconsistent inventory", (t) => {
  const { repo, commit } = sourceRepo(t);
  const sha = commit("first");
  const inventory = makeInventory(repo, "v0.1.0", sha);
  gitIn(repo, "tag", "-a", "v0.1.0", sha, "-m", "v0.1.0");
  assert.deepEqual(verify(repo, Buffer.from(inventory), "v0.1.0"), []);
  assert.deepEqual(verify(repo, Buffer.from(inventory), "v0.2.0"), ["the inventory names release v0.1.0, not v0.2.0", "tag v0.2.0 does not exist"]);
  const edited = inventory.replace('"version": "0.1.0"', '"version": "0.1.1"');
  assert.deepEqual(verify(repo, Buffer.from(edited), "v0.1.0"), ["the inventory differs from the one rebuilt from its commit"]);
  writeFile(repo, "README.md", "# moved\n");
  const other = commit("second");
  gitIn(repo, "tag", "-f", "-a", "v0.1.0", other, "-m", "moved");
  assert.deepEqual(verify(repo, Buffer.from(inventory), "v0.1.0"), [`tag v0.1.0 moved: it names ${other}, the inventory ${sha}`]);
});

test("a dry run plans a release without tagging and refuses a reused or lower tag", (t) => {
  const { repo, commit } = sourceRepo(t);
  const sha = commit("first");
  const r = planRelease(repo, "v0.1.0");
  assert.equal(r.commit, sha);
  assert.equal(r.previous, null);
  assert.match(r.notes, /Previous release: none \(first release\)/);
  assert.equal(gitIn(repo, "tag", "--list"), "");
  gitIn(repo, "tag", "-a", "v0.1.0", sha, "-m", "v0.1.0");
  assert.throws(() => planRelease(repo, "v0.1.0"), /already exists/);
  assert.throws(() => planRelease(repo, "v0.0.9"), /must be higher/);
  assert.throws(() => planRelease(repo, "main"), /a release tag is v/);
});

test("the plan's inventory is the one verify accepts once tagged", (t) => {
  const { repo, commit } = sourceRepo(t);
  commit("first");
  const r = planRelease(repo, "v0.1.0");
  gitIn(repo, "tag", "-a", "v0.1.0", r.commit, "-m", "v0.1.0");
  assert.deepEqual(verify(repo, Buffer.from(r.inventory), "v0.1.0"), []);
});

test("the plan command writes the inventory and notes into the chosen folder only", (t) => {
  const { repo, commit } = sourceRepo(t);
  commit("first");
  const out = tempDir(t);
  assert.equal(main(["plan", "--release", "v0.1.0", "--out", out], repo), 0);
  assert.equal(readFileSync(join(out, "inventory.json"), "utf8"), makeInventory(repo, "v0.1.0"));
  assert.match(readFileSync(join(out, "notes.md"), "utf8"), /^# v0\.1\.0/);
  assert.equal(gitIn(repo, "status", "--porcelain"), "");
});
