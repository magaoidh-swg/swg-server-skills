// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { RECORD_PATH } from "./install-skills.mjs";
import { makeInventory, makeLock } from "./release.mjs";
import { gitIn, initRepo, skillText, sourceRepo, tempDir, writeFile } from "./test-fixture.mjs";

const installer = fileURLToPath(new URL("./install-skills.mjs", import.meta.url));

function run(...args) {
  const r = spawnSync(process.execPath, [installer, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}

// Every file under a folder with its size and modification time: proves "nothing was written".
function snapshot(dir) {
  const out = {};
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else { const s = statSync(p); out[relative(dir, p).split(sep).join("/")] = `${s.size}:${s.mtimeMs}`; }
    }
  };
  if (existsSync(dir)) walk(dir);
  return out;
}

function setup(t, plugins = "alpha,beta") {
  const src = sourceRepo(t);
  const first = src.commit("first");
  const work = tempDir(t, "swg target with spaces ");
  const lockA = join(work, "lock a.json");
  writeFileSync(lockA, JSON.stringify(makeLock(src.repo, { release: "v0.1.0", plugins, ref: first, source: src.repo })));
  const target = join(work, "checkout root");
  mkdirSync(target);
  return { ...src, first, work, lockA, target };
}

function secondRelease(ctx) {
  rmSync(join(ctx.repo, "plugins", "alpha", "skills", "alpha-two"), { recursive: true });
  writeFile(ctx.repo, "plugins/alpha/skills/alpha-one/references/note.md", "# Note\n\nRevised.\n");
  const second = ctx.commit("remove alpha-two");
  const lockB = join(ctx.work, "lock b.json");
  writeFileSync(lockB, JSON.stringify(makeLock(ctx.repo, { release: "v0.2.0", plugins: "alpha,beta", ref: second, source: ctx.repo })));
  return lockB;
}

test("a clean root installs whole skill folders, pointers and a record; check passes", (t) => {
  const { lockA, target, first } = setup(t);
  const r = run("apply", "--lock", lockA, "--target", target);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /3 skill\(s\) installed/);
  const skill = join(target, ".agents", "skills", "alpha-one");
  const text = readFileSync(join(skill, "SKILL.md"), "utf8");
  // The skill opens its own reference and finds its bundled script, offline.
  const link = /\]\(([^)]+)\)/.exec(text)[1];
  assert.match(readFileSync(join(skill, link), "utf8"), /A reference/);
  assert.ok(existsSync(join(skill, "scripts", "run.ps1")));
  // Each pointer names the same revision and resolves from the target root.
  for (const name of ["alpha-one", "alpha-two", "beta-one"]) {
    const ptr = readFileSync(join(target, ".claude", "skills", name, "SKILL.md"), "utf8");
    assert.match(ptr, new RegExp(`^---\\nname: ${name}\\ndescription: Sample skill ${name}\\.`));
    assert.match(ptr, new RegExp(`at commit ${first} \\(release v0\\.1\\.0\\)`));
    const rel = /\[open it\]\(([^)]+)\)/.exec(ptr)[1];
    assert.equal(readFileSync(join(target, ".claude", "skills", name, rel), "utf8"), readFileSync(join(target, ".agents", "skills", name, "SKILL.md"), "utf8"));
  }
  const check = run("check", "--lock", lockA, "--target", target);
  assert.equal(check.code, 0, check.out);
  assert.match(check.out, new RegExp(`check: OK, v0\\.1\\.0 at ${first}`));
});

test("dry-run and check never write", (t) => {
  const { lockA, target } = setup(t);
  const before = snapshot(target);
  const dry = run("dry-run", "--lock", lockA, "--target", target);
  assert.equal(dry.code, 0, dry.out);
  assert.match(dry.out, /nothing written/);
  assert.equal(run("check", "--lock", lockA, "--target", target).code, 1);
  assert.deepEqual(snapshot(target), before);
});

test("a second apply changes nothing", (t) => {
  const { lockA, target } = setup(t);
  assert.equal(run("apply", "--lock", lockA, "--target", target).code, 0);
  const before = snapshot(join(target, ".agents", "skills"));
  const again = run("apply", "--lock", lockA, "--target", target);
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /0 to add, 0 to update, 0 to remove/);
  assert.deepEqual(snapshot(join(target, ".agents", "skills")), before);
});

test("an update removes a skill, rollback restores it, and unrelated files survive both", (t) => {
  const ctx = setup(t);
  const { lockA, target } = ctx;
  writeFile(target, ".agents/skills/local-skill/SKILL.md", skillText("local-skill"));
  writeFile(target, ".claude/skills/local-skill/SKILL.md", skillText("local-skill"));
  writeFile(target, ".agents/notes.txt", "mine\n");
  assert.equal(run("apply", "--lock", lockA, "--target", target).code, 0);
  const lockB = secondRelease(ctx);
  const up = run("apply", "--lock", lockB, "--target", target);
  assert.equal(up.code, 0, up.out);
  assert.match(up.out, /remove: \.agents\/skills\/alpha-two\/SKILL\.md/);
  assert.ok(!existsSync(join(target, ".agents", "skills", "alpha-two")));
  assert.ok(!existsSync(join(target, ".claude", "skills", "alpha-two")));
  assert.match(readFileSync(join(target, ".agents", "skills", "alpha-one", "references", "note.md"), "utf8"), /Revised/);
  assert.equal(run("check", "--lock", lockB, "--target", target).code, 0);
  const stale = run("check", "--lock", lockA, "--target", target);
  assert.equal(stale.code, 1);
  assert.match(stale.out, /stale: installed v0\.2\.0 at [0-9a-f]{40}; the lock wants v0\.1\.0/);
  const back = run("apply", "--lock", lockA, "--target", target);
  assert.equal(back.code, 0, back.out);
  assert.ok(existsSync(join(target, ".agents", "skills", "alpha-two", "SKILL.md")));
  assert.match(readFileSync(join(target, ".agents", "skills", "alpha-one", "references", "note.md"), "utf8"), /A reference/);
  assert.equal(run("check", "--lock", lockA, "--target", target).code, 0);
  for (const f of [".agents/skills/local-skill/SKILL.md", ".claude/skills/local-skill/SKILL.md", ".agents/notes.txt"]) {
    assert.ok(existsSync(join(target, f)), f);
  }
});

test("a separate worktree gets its own copy and the main checkout is untouched", (t) => {
  const { lockA, work } = setup(t);
  const main = join(work, "consumer main");
  mkdirSync(main);
  initRepo(main);
  writeFile(main, "README.md", "# consumer\n");
  gitIn(main, "add", "-A");
  gitIn(main, "commit", "--quiet", "-m", "consumer");
  const tree = join(work, "consumer worktree");
  gitIn(main, "worktree", "add", "--quiet", "-b", "feature", tree);
  const r = run("apply", "--lock", lockA, "--target", tree);
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(join(tree, ".agents", "skills", "beta-one", "SKILL.md")));
  assert.ok(!existsSync(join(main, ".agents")));
  assert.equal(run("check", "--lock", lockA, "--target", main).code, 1);
  assert.equal(run("check", "--lock", lockA, "--target", tree).code, 0);
});

test("only the selected plugins and skills are installed", (t) => {
  const { lockA, target } = setup(t, "beta");
  assert.equal(run("apply", "--lock", lockA, "--target", target).code, 0);
  assert.deepEqual(readdirSync(join(target, ".agents", "skills")), ["beta-one"]);
  const lock = JSON.parse(readFileSync(lockA, "utf8"));
  writeFileSync(lockA, JSON.stringify({ ...lock, plugins: ["alpha"], skills: ["alpha-two"], claude_pointers: false }));
  assert.equal(run("apply", "--lock", lockA, "--target", target).code, 0);
  assert.deepEqual(readdirSync(join(target, ".agents", "skills")), ["alpha-two"]);
  assert.ok(!existsSync(join(target, ".claude", "skills", "beta-one")));
  assert.ok(!existsSync(join(target, ".claude", "skills", "alpha-two")));
});

test("a changed source or a missing commit fails before anything is written", (t) => {
  const { lockA, target } = setup(t);
  const lock = JSON.parse(readFileSync(lockA, "utf8"));
  writeFileSync(lockA, JSON.stringify({ ...lock, inventory_sha256: "0".repeat(64) }));
  const changed = run("apply", "--lock", lockA, "--target", target);
  assert.equal(changed.code, 1);
  assert.match(changed.out, /does not match the lock's inventory digest/);
  writeFileSync(lockA, JSON.stringify({ ...lock, commit: "1".repeat(40) }));
  const missing = run("apply", "--lock", lockA, "--target", target);
  assert.equal(missing.code, 1);
  assert.match(missing.out, /does not have commit 1{40}/);
  writeFileSync(lockA, JSON.stringify({ ...lock, commit: "main" }));
  assert.match(run("apply", "--lock", lockA, "--target", target).out, /full 40-character commit id/);
  assert.deepEqual(readdirSync(target), []);
});

for (const [what, change, message] of [
  ["a broken reference", (repo) => writeFile(repo, "plugins/beta/skills/beta-one/SKILL.md", skillText("beta-one", "See [gone](references/gone.md).\n")), /broken reference in beta-one\/SKILL\.md/],
  ["a reference that leaves the skill", (repo) => writeFile(repo, "plugins/beta/skills/beta-one/SKILL.md", skillText("beta-one", "See [up](../../README.md).\n")), /leaves the skill/],
  ["a duplicate skill name", (repo) => writeFile(repo, "plugins/beta/skills/alpha-one/SKILL.md", skillText("alpha-one")), /duplicate skill name alpha-one/],
  ["a link", (repo) => {
    gitIn(repo, "add", "plugins");
    const blob = gitIn(repo, "hash-object", "-w", "--stdin");
    gitIn(repo, "update-index", "--add", "--cacheinfo", `120000,${blob},plugins/beta/skills/beta-one/link`);
    return "staged";
  }, /unexpected link in source/],
]) {
  test(`${what} in the source fails safely`, (t) => {
    const ctx = setup(t);
    if (change(ctx.repo) !== "staged") gitIn(ctx.repo, "add", "plugins");
    gitIn(ctx.repo, "commit", "--quiet", "-m", what);
    const sha = gitIn(ctx.repo, "rev-parse", "HEAD");
    const lock = JSON.parse(readFileSync(ctx.lockA, "utf8"));
    // Pin the bad commit with a matching digest when one can be built, so the content check runs.
    let digest = "0".repeat(64);
    try { digest = makeLock(ctx.repo, { release: "v0.3.0", plugins: "alpha,beta", ref: sha }).inventory_sha256; } catch { /* inventory refused */ }
    writeFileSync(ctx.lockA, JSON.stringify({ ...lock, release: "v0.3.0", commit: sha, inventory_sha256: digest }));
    const r = run("apply", "--lock", ctx.lockA, "--target", ctx.target);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, message);
    assert.deepEqual(readdirSync(ctx.target), []);
  });
}

test("an unexpected link in the target fails safely", (t) => {
  const { lockA, target, work } = setup(t);
  const elsewhere = join(work, "elsewhere");
  mkdirSync(elsewhere);
  mkdirSync(join(target, ".agents"));
  symlinkSync(elsewhere, join(target, ".agents", "skills"), "junction");
  const r = run("apply", "--lock", lockA, "--target", target);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /unexpected link in the target: \.agents\/skills/);
  assert.deepEqual(readdirSync(elsewhere), []);
});

test("a collision with an unrelated file fails and leaves it alone", (t) => {
  const { lockA, target } = setup(t);
  writeFile(target, ".agents/skills/alpha-one/SKILL.md", "someone else's\n");
  const r = run("apply", "--lock", lockA, "--target", target);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /collision with a file the installer did not write: \.agents\/skills\/alpha-one\/SKILL\.md/);
  assert.equal(readFileSync(join(target, ".agents", "skills", "alpha-one", "SKILL.md"), "utf8"), "someone else's\n");
  assert.ok(!existsSync(join(target, RECORD_PATH)));
});

test("check reports modified, missing and extra files; apply refuses to overwrite local edits", (t) => {
  const { lockA, target } = setup(t);
  assert.equal(run("apply", "--lock", lockA, "--target", target).code, 0);
  writeFile(target, ".agents/skills/alpha-one/references/note.md", "edited locally\n");
  rmSync(join(target, ".claude", "skills", "beta-one", "SKILL.md"));
  writeFile(target, ".agents/skills/alpha-two/stray.md", "stray\n");
  const c = run("check", "--lock", lockA, "--target", target);
  assert.equal(c.code, 1);
  assert.match(c.out, /modified: \.agents\/skills\/alpha-one\/references\/note\.md/);
  assert.match(c.out, /missing: \.claude\/skills\/beta-one\/SKILL\.md/);
  assert.match(c.out, /extra: \.agents\/skills\/alpha-two\/stray\.md/);
  const a = run("apply", "--lock", lockA, "--target", target);
  assert.equal(a.code, 1);
  assert.match(a.out, /locally modified: \.agents\/skills\/alpha-one\/references\/note\.md/);
  assert.equal(readFileSync(join(target, ".agents", "skills", "alpha-one", "references", "note.md"), "utf8"), "edited locally\n");
});

test("update-lock moves a lock to a published inventory and keeps its selection", (t) => {
  const ctx = setup(t);
  const lockB = secondRelease(ctx);
  const inventory = join(ctx.work, "inventory.json");
  writeFileSync(inventory, makeInventory(ctx.repo, "v0.2.0"));
  const r = run("update-lock", "--lock", ctx.lockA, "--inventory", inventory);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(JSON.parse(readFileSync(ctx.lockA, "utf8")), JSON.parse(readFileSync(lockB, "utf8")));
});
