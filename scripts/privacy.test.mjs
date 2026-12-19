// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./privacy.mjs", import.meta.url));
const term = "fablebrindle";
const slug = term + "/invented-repo";

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "swg-privacy-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env };
  delete env.SWG_PRIVACY_TERMS;
  delete env.SWG_PRIVACY_TERMS_FILE;
  const write = (name, contents) => writeFileSync(join(cwd, name), contents);
  const run = (args, overrides, entry = script) => spawnSync(process.execPath, [entry, ...args], {
    cwd, encoding: "utf8", env: { ...env, ...overrides },
  });
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "pipe" });
  return { cwd, write, run, git };
}

const rejected = [
  ["bare configured term", term.toUpperCase(), "forbidden-term", term],
  ["configured repository link", "https://github.com/" + slug, "forbidden-term", slug],
  ["encoded repository link", "https://github.com/" + slug.replace("/", "%2F"), "forbidden-term", slug],
  ["IPv4", [10, 77, 19, 25].join("."), "ipv4"],
  ["IPv6", ["fd00", "", "23"].join(":"), "ipv6"],
  ["Windows profile", ["Q:", "Users", "invented-user", "log.txt"].join("\\"), "windows-profile"],
  ["Windows profile with forward slashes", ["q:", "users", "invented-user"].join("/"), "windows-profile"],
  ["Unraid share", ["", "mnt", "user", "invented-share"].join("/"), "machine-path"],
  ["private network name", ["invented-node", "internal"].join("."), "private-host"],
  ["UNC share", ["", "", "invented-node", "invented-share"].join("\\"), "network-share"],
  ["synthetic credential", "gh" + "p_" + "a".repeat(32), "github-token"],
];

for (const [label, value, rule, terms] of rejected) {
  test("rejects " + label + " without displaying it", (t) => {
    const { write, run } = fixture(t);
    write("draft", "Title\n" + value);
    const result = run(["--files", "draft"], { SWG_PRIVACY_TERMS: terms ?? "" });
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes("explicit file #1 line 2 [" + rule + "]"));
    assert.ok(!(result.stdout + result.stderr).includes(value));
  });
}

test("allows public citations and documentation placeholders", (t) => {
  const { write, run } = fixture(t);
  write("release", [
    "https://github.com/SWG-Source/dsrc",
    "game-host.local",
    "C:\\Games\\Client",
    "192.0.2.7 198.51.100.7 203.0.113.7 [2001:db8::7] [3fff:fff::7]",
  ].join("\n"));
  assert.equal(run(["--files", "release"]).status, 0);
});

test("reports draft and generated content even when the names themselves are sensitive", (t) => {
  const { cwd, write, run } = fixture(t);
  write(term + ".draft", term);
  write("generated", term);
  const result = run(["--files", join(cwd, term + ".draft"), "generated"], { SWG_PRIVACY_TERMS: term });
  assert.equal(result.status, 1);
  assert.equal(result.stderr, [
    "privacy: explicit file #1 name [forbidden-term]",
    "privacy: explicit file #1 line 1 [forbidden-term]",
    "privacy: explicit file #2 line 1 [forbidden-term]",
    "",
  ].join("\n"));
});

test("uses a local term list and stops if the requested list cannot be read", (t) => {
  const { write, run } = fixture(t);
  write("private-list", term + "\r\n");
  write("draft", term);
  assert.equal(run(["--files", "draft"], { SWG_PRIVACY_TERMS_FILE: "private-list" }).stderr,
    "privacy: explicit file #1 line 1 [forbidden-term]\n");
  const unavailable = run(["--files", "draft"], { SWG_PRIVACY_TERMS_FILE: term });
  assert.equal(unavailable.status, 1);
  assert.equal(unavailable.stderr, "privacy: configuration [unreadable-list]\n");
});

test("checks the staged blob and name even after working copy contents change", (t) => {
  const { cwd, git, write, run } = fixture(t);
  const name = term + ".example";
  git("init", "-q");
  write(name, term);
  git("add", "--", name);
  write(name, "clean working copy");
  const staged = join(cwd, "scripts", "privacy.mjs");
  mkdirSync(join(cwd, "scripts"));
  copyFileSync(script, staged);
  const result = run(["--staged"], { SWG_PRIVACY_TERMS: term }, staged);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, [
    "privacy: staged file #1 name [forbidden-term]",
    "privacy: staged file #1 line 1 [forbidden-term]",
    "",
  ].join("\n"));
});

test("checks an unignored repository file without relying on its extension", (t) => {
  const { cwd, git, write, run } = fixture(t);
  git("init", "-q");
  const entry = join(cwd, "scripts", "privacy.mjs");
  mkdirSync(join(cwd, "scripts"));
  copyFileSync(script, entry);
  write("generated", term);
  write("local-list", term);
  const result = run(["--repo"], { SWG_PRIVACY_TERMS_FILE: "local-list" }, entry);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, "privacy: repository file #1 line 1 [forbidden-term]\n");
});
