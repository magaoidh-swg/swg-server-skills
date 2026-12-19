#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Plugin versions and release inventories. Node built-ins and git only. Docs: docs/releasing.md.
//
//   node scripts/release.mjs check-bump [--base <tag>] [--ref <rev>]
//       Every plugin whose files changed since the last release (the highest v* tag, or --base)
//       has a higher version. With no release yet, reports the first-release baseline.
//   node scripts/release.mjs inventory --release <tag> [--ref <rev>] [--out <file>]
//       Writes the release inventory of a commit (stdout by default).
//   node scripts/release.mjs plan --release <tag> [--ref <rev>] [--out <dir>]
//       Dry run of cutting a release: checks, writes the inventory and notes into <dir>, prints the
//       commands an authorized maintainer runs. Creates no tag and publishes nothing.
//   node scripts/release.mjs verify --inventory <file> [--tag <tag>]
//       Checks a published inventory against its commit, and that the tag still names that commit.
//   node scripts/release.mjs lock --release <tag> --plugins <a,b|all> [--ref <rev>] [--source <url>] [--out <file>]
//       Writes a consumer lock for a commit (for tests and the first adoption of a release).

import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildInventory, inventoryText, InstallError, LOCK_FORMAT, readSnapshot, sha256 } from "./install-skills.mjs";

const fail = (message) => { throw new InstallError(message); };
export const SOURCE = "https://github.com/magaoidh-swg/swg-agent-skills.git";

function git(cwd, args) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) fail(`git ${args.join(" ")} failed: ${r.stderr.trim()}`);
  return r.stdout.trim();
}
const commitOf = (repo, rev) => git(repo, ["rev-parse", "--verify", `${rev}^{commit}`]);
const tagCommit = (repo, tag) => {
  const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `refs/tags/${tag}^{commit}`], { cwd: repo, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
};

export const parseVersion = (v) => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v ?? "");
  return m ? m.slice(1).map(Number) : null;
};
export const compareVersions = (a, b) => {
  const [x, y] = [parseVersion(a), parseVersion(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

export function latestRelease(repo) {
  const tags = git(repo, ["tag", "--list", "v*"]).split("\n").filter((t) => parseVersion(t));
  return tags.sort(compareVersions).pop() ?? null;
}

// Per plugin: its version and one digest over all its files, from a snapshot.
function pluginStates(repo, commit) {
  const inventory = buildInventory(readSnapshot(repo, commit), commit, "check");
  return new Map(inventory.plugins.map((p) => [p.name, { version: p.version, digest: sha256(JSON.stringify(p.skills) + JSON.stringify(p.files)) }]));
}

export function checkBump(repo, { base, ref = "HEAD" } = {}) {
  const head = commitOf(repo, ref);
  const now = pluginStates(repo, head);
  const from = base ?? latestRelease(repo);
  if (!from) {
    return { base: null, errors: [], notes: [...now].map(([name, s]) => `baseline: ${name} ${s.version} (no release yet; the first release publishes these versions)`) };
  }
  const then = pluginStates(repo, commitOf(repo, from));
  const errors = [];
  const notes = [];
  for (const [name, s] of now) {
    const old = then.get(name);
    if (!old) { notes.push(`new plugin: ${name} ${s.version}`); continue; }
    const cmp = compareVersions(s.version, old.version);
    if (cmp < 0) errors.push(`${name}: version ${s.version} is lower than ${old.version} in ${from}`);
    else if (old.digest !== s.digest && cmp === 0) errors.push(`${name}: files changed since ${from} but the version is still ${s.version}; raise it in both manifests`);
    else if (old.digest !== s.digest) notes.push(`changed: ${name} ${old.version} -> ${s.version}`);
    else notes.push(`unchanged: ${name} ${s.version}`);
  }
  for (const name of then.keys()) if (!now.has(name)) notes.push(`removed plugin: ${name}`);
  return { base: from, errors, notes };
}

export function makeInventory(repo, release, ref = "HEAD") {
  const commit = commitOf(repo, ref);
  return inventoryText(buildInventory(readSnapshot(repo, commit), commit, release));
}

export function verify(repo, inventoryBytes, tag) {
  const errors = [];
  let inventory;
  try { inventory = JSON.parse(inventoryBytes.toString("utf8")); } catch { return ["the inventory is not valid JSON"]; }
  if (tag && inventory.release !== tag) errors.push(`the inventory names release ${inventory.release}, not ${tag}`);
  if (tag) {
    const at = tagCommit(repo, tag);
    if (!at) errors.push(`tag ${tag} does not exist`);
    else if (at !== inventory.commit) errors.push(`tag ${tag} moved: it names ${at}, the inventory ${inventory.commit}`);
  }
  try {
    const rebuilt = inventoryText(buildInventory(readSnapshot(repo, inventory.commit), inventory.commit, inventory.release));
    if (rebuilt !== inventoryBytes.toString("utf8")) errors.push("the inventory differs from the one rebuilt from its commit");
  } catch (e) {
    if (!(e instanceof InstallError)) throw e;
    errors.push(e.message);
  }
  return errors;
}

export function planRelease(repo, release, ref = "HEAD") {
  if (!parseVersion(release) || !release.startsWith("v")) fail(`a release tag is v<major>.<minor>.<patch>, not ${release}`);
  if (tagCommit(repo, release)) fail(`tag ${release} already exists; a release tag is never moved or reused`);
  const previous = latestRelease(repo);
  if (previous && compareVersions(release, previous) <= 0) fail(`${release} must be higher than the last release ${previous}`);
  const bump = checkBump(repo, { ref });
  if (bump.errors.length) fail(bump.errors.join("\n"));
  const commit = commitOf(repo, ref);
  const inventory = makeInventory(repo, release, commit);
  const notes = [
    `# ${release}`,
    "",
    `Commit: ${commit}`,
    `Inventory sha256: ${sha256(inventory)}`,
    `Previous release: ${previous ?? "none (first release)"}`,
    "",
    "## Plugins",
    "",
    ...bump.notes.map((n) => `- ${n}`),
    "",
    "## Changes",
    "",
    "- (summarize each changed skill, reference and script)",
    "",
    "## Migration",
    "",
    "- (renamed or removed skills and scripts, or none)",
    "",
    "## Rollback",
    "",
    `- Restore the previous lock (${previous ?? "none"}) in the consumer and run the installer's apply and check.`,
    "",
  ].join("\n");
  return { commit, previous, inventory, notes, bump };
}

export function makeLock(repo, { release, plugins, ref = "HEAD", source = SOURCE }) {
  const inventory = makeInventory(repo, release, ref);
  const parsed = JSON.parse(inventory);
  const names = plugins === "all" ? parsed.plugins.map((p) => p.name) : plugins.split(",");
  return { format: LOCK_FORMAT, source, release, commit: parsed.commit, inventory_sha256: sha256(inventory), plugins: names };
}

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) out[argv[i].slice(2)] = argv[i + 1]?.startsWith("--") || argv[i + 1] === undefined ? true : argv[++i];
    else out._.push(argv[i]);
  }
  return out;
}

export function main(argv, repo = fileURLToPath(new URL("../", import.meta.url))) {
  const a = args(argv);
  const write = (text) => (typeof a.out === "string" ? writeFileSync(a.out, text) : process.stdout.write(text));
  try {
    switch (a._[0]) {
      case "check-bump": {
        const r = checkBump(repo, { base: typeof a.base === "string" ? a.base : undefined, ref: typeof a.ref === "string" ? a.ref : "HEAD" });
        for (const n of r.notes) console.log(n);
        for (const e of r.errors) console.log(`error: ${e}`);
        console.log(`check-bump against ${r.base ?? "no release"}: ${r.errors.length} error(s)`);
        return r.errors.length ? 1 : 0;
      }
      case "inventory":
        if (typeof a.release !== "string") fail("inventory needs --release");
        write(makeInventory(repo, a.release, typeof a.ref === "string" ? a.ref : "HEAD"));
        return 0;
      case "plan": {
        if (typeof a.release !== "string") fail("plan needs --release");
        const r = planRelease(repo, a.release, typeof a.ref === "string" ? a.ref : "HEAD");
        const dir = resolve(typeof a.out === "string" ? a.out : join(repo, ".release", a.release));
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, "inventory.json"), r.inventory);
        writeFileSync(join(dir, "notes.md"), r.notes);
        for (const n of r.bump.notes) console.log(n);
        console.log(`dry run: ${a.release} at ${r.commit}; inventory sha256 ${sha256(r.inventory)}; files in ${dir}`);
        console.log("an authorized maintainer then runs, from a clean checkout of that commit:");
        console.log(`  git tag -a ${a.release} ${r.commit} -m "${a.release}"`);
        console.log(`  git push origin refs/tags/${a.release}`);
        console.log(`  gh release create ${a.release} --verify-tag --notes-file <dir>/notes.md <dir>/inventory.json`);
        console.log(`  node scripts/release.mjs verify --inventory <dir>/inventory.json --tag ${a.release}`);
        return 0;
      }
      case "verify": {
        if (typeof a.inventory !== "string") fail("verify needs --inventory");
        const errors = verify(repo, readFileSync(a.inventory), typeof a.tag === "string" ? a.tag : undefined);
        for (const e of errors) console.log(`error: ${e}`);
        console.log(errors.length ? `verify: ${errors.length} error(s)` : `verify: OK, inventory sha256 ${sha256(readFileSync(a.inventory))}`);
        return errors.length ? 1 : 0;
      }
      case "lock":
        if (typeof a.release !== "string" || typeof a.plugins !== "string") fail("lock needs --release and --plugins");
        write(JSON.stringify(makeLock(repo, {
          release: a.release, plugins: a.plugins, ref: typeof a.ref === "string" ? a.ref : "HEAD",
          source: typeof a.source === "string" ? a.source : SOURCE,
        }), null, 2) + "\n");
        return 0;
      default:
        console.error("Usage: node scripts/release.mjs <check-bump|inventory|plan|verify|lock> [options]; see the header of this file");
        return 2;
    }
  } catch (e) {
    if (!(e instanceof InstallError)) throw e;
    console.error(`error: ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) process.exitCode = main(process.argv.slice(2));
