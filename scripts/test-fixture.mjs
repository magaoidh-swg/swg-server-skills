// SPDX-License-Identifier: MIT
// A synthetic source repository for the release and installer tests. Names nothing real.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export function tempDir(t, prefix = "swg skills ") {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export function gitIn(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}

export function initRepo(dir) {
  gitIn(dir, "init", "--quiet", "-b", "main");
  gitIn(dir, "config", "user.name", "Fixture");
  gitIn(dir, "config", "user.email", "fixture@example.invalid");
  gitIn(dir, "config", "core.autocrlf", "false");
  gitIn(dir, "config", "commit.gpgsign", "false");
  gitIn(dir, "config", "tag.gpgsign", "false");
}

export function writeFile(root, rel, text) {
  const file = join(root, ...rel.split("/"));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

export function skillText(name, body = "Body.\n") {
  return `---\nname: ${name}\ndescription: Sample skill ${name}. Use when testing the installer.\n---\n\n# ${name}\n\n${body}`;
}

export function writePlugin(root, plugin, version, claudeVersion = version) {
  writeFile(root, `plugins/${plugin}/.claude-plugin/plugin.json`, JSON.stringify({ name: plugin, version: claudeVersion }) + "\n");
  writeFile(root, `plugins/${plugin}/plugin.json`, JSON.stringify({ name: plugin, version }) + "\n");
}

// Plugin alpha: alpha-one (a reference and a script) and alpha-two. Plugin beta: beta-one.
export function sourceRepo(t) {
  const repo = tempDir(t, "swg source ");
  initRepo(repo);
  writePlugin(repo, "alpha", "0.1.0");
  writeFile(repo, "plugins/alpha/README.md", "# alpha\n");
  writeFile(repo, "plugins/alpha/skills/alpha-one/SKILL.md",
    skillText("alpha-one", "See [the note](references/note.md) and run `scripts/run.ps1`.\n"));
  writeFile(repo, "plugins/alpha/skills/alpha-one/references/note.md", "# Note\n\nA reference.\n");
  writeFile(repo, "plugins/alpha/skills/alpha-one/scripts/run.ps1", "# SPDX-License-Identifier: MIT\n'run'\n");
  writeFile(repo, "plugins/alpha/skills/alpha-two/SKILL.md", skillText("alpha-two"));
  writePlugin(repo, "beta", "0.1.0");
  writeFile(repo, "plugins/beta/skills/beta-one/SKILL.md", skillText("beta-one"));
  writeFile(repo, "README.md", "# fixture\n");
  return { repo, commit: (message) => { gitIn(repo, "add", "-A"); gitIn(repo, "commit", "--quiet", "-m", message); return gitIn(repo, "rev-parse", "HEAD"); } };
}
