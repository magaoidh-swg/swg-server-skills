#!/usr/bin/env node
// Checks the repository's skills and manifests. No dependencies: `node scripts/validate.mjs`.
//
// Skills follow the Agent Skills specification (https://agentskills.io/specification);
// manifests follow the Claude Code plugin and marketplace reference
// (https://code.claude.com/docs/en/plugins-reference, .../plugin-marketplaces), the Codex
// plugin guide (https://developers.openai.com/codex/plugins/build/) and the Agent Plugins
// manifest schema (https://agent-plugins.org/schemas/1.0.0/plugin.schema.json).

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { checkPrivacy } from "./privacy.mjs";
import { checkTaskIndex } from "./task-index.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
if (!checkPrivacy({ repo: true })) process.exit(1);
const errors = [];
const warnings = [];
const rel = (p) => relative(root, p).split(sep).join("/");
const fail = (file, msg) => errors.push(`${rel(file)}: ${msg}`);
const warn = (file, msg) => warnings.push(`${rel(file)}: ${msg}`);

const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Keys the Agent Skills specification allows. Claude Code accepts more, but other clients
// (claude.ai uploads, the Skills API) refuse unknown keys, so skills here use only these.
const SKILL_KEYS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
const PORTABLE_KEYS = new Set(["$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"]);
const PORTABLE_SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    fail(file, `not valid JSON (${e.message})`);
    return null;
  }
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules") continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// Front matter: the first line is `---`; `key: value` lines up to the next `---`.
// Values are single-line scalars; `metadata` may be a block of indented `key: value` lines.
function frontMatter(file, text) {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== "---") {
    fail(file, "front matter must start on the first line with ---");
    return null;
  }
  const end = lines.indexOf("---", 1);
  if (end < 0) {
    fail(file, "front matter is not closed with ---");
    return null;
  }
  const data = {};
  for (const line of lines.slice(1, end)) {
    if (!line.trim() || /^\s/.test(line)) continue;
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!m) {
      fail(file, `front matter line not understood: ${line}`);
      continue;
    }
    let value = m[2].trim();
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    data[m[1]] = value;
  }
  return data;
}

function checkSkill(skillDir, seen) {
  const file = join(skillDir, "SKILL.md");
  const dirName = skillDir.split(sep).pop();
  if (!existsSync(file)) {
    fail(skillDir, "skill directory has no SKILL.md");
    return;
  }
  const text = readFileSync(file, "utf8").replace(/\r?\n$/, "");
  const data = frontMatter(file, text);
  if (!data) return;
  for (const key of Object.keys(data)) {
    if (!SKILL_KEYS.has(key)) fail(file, `front matter key "${key}" is not in the Agent Skills specification`);
  }
  if (!data.name) fail(file, "front matter has no name");
  else {
    if (data.name.length > 64 || !NAME.test(data.name)) fail(file, `name "${data.name}" must be 1-64 lowercase letters, digits and single hyphens`);
    if (data.name !== dirName) fail(file, `name "${data.name}" must match its directory "${dirName}"`);
    if (seen.has(data.name)) fail(file, `skill name "${data.name}" is also used by ${seen.get(data.name)}`);
    seen.set(data.name, rel(file));
  }
  if (!data.description) fail(file, "front matter has no description");
  else {
    if (data.description.length > 1024) fail(file, `description is ${data.description.length} characters; the limit is 1024`);
    if (!/\bUse (when|before|for|whenever|while)\b/.test(data.description)) warn(file, "description should say when to use the skill (\"Use when ...\")");
  }
  if (text.split(/\r?\n/).length >= 200) fail(file, "keep SKILL.md under 200 lines and move detail to references/");
}

// Relative links in Markdown must resolve, and a skill's links must stay inside the skill:
// installers copy one skill directory at a time.
function checkLinks(file) {
  const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const inSkill = /^plugins\/[^/]+\/skills\/[^/]+\//.exec(rel(file));
  const skillRoot = inSkill ? join(root, inSkill[0]).replace(/[\\/]$/, "") : null;
  for (const m of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const target = m[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#")) continue;
    const path = resolve(dirname(file), decodeURIComponent(target.split("#")[0]));
    if (!existsSync(path)) fail(file, `link target does not exist: ${target}`);
    else if (skillRoot && !path.startsWith(skillRoot + sep) && path !== skillRoot) fail(file, `link leaves the skill directory: ${target}`);
  }
}

// --- Marketplaces and plugins ---------------------------------------------------------
const claudeMarketFile = join(root, ".claude-plugin", "marketplace.json");
const codexMarketFile = join(root, ".agents", "plugins", "marketplace.json");
const claudeMarket = readJson(claudeMarketFile);
const codexMarket = readJson(codexMarketFile);

if (claudeMarket) {
  for (const key of ["name", "owner", "plugins"]) if (!claudeMarket[key]) fail(claudeMarketFile, `missing required "${key}"`);
  if (claudeMarket.owner && !claudeMarket.owner.name) fail(claudeMarketFile, "owner.name is required");
}
if (codexMarket && !Array.isArray(codexMarket.plugins)) fail(codexMarketFile, "missing plugins array");
if (claudeMarket && codexMarket && claudeMarket.name !== codexMarket.name) fail(codexMarketFile, `name "${codexMarket.name}" differs from the Claude marketplace "${claudeMarket.name}"`);

const pluginsDir = join(root, "plugins");
const pluginDirs = existsSync(pluginsDir) ? readdirSync(pluginsDir).filter((d) => statSync(join(pluginsDir, d)).isDirectory()) : [];
const claudeEntries = new Map((claudeMarket?.plugins ?? []).map((p) => [p.name, p]));
const codexEntries = new Map((codexMarket?.plugins ?? []).map((p) => [p.name, p]));

for (const [name, entry] of claudeEntries) {
  if (!NAME.test(name ?? "")) fail(claudeMarketFile, `plugin name "${name}" must be kebab-case`);
  if (typeof entry.source !== "string" || !entry.source.startsWith("./") || entry.source.includes("..")) fail(claudeMarketFile, `plugin "${name}": source must be a relative path starting with ./`);
  else if (!existsSync(join(root, entry.source))) fail(claudeMarketFile, `plugin "${name}": source ${entry.source} does not exist`);
  else if (resolve(root, entry.source) !== join(pluginsDir, name)) fail(claudeMarketFile, `plugin "${name}": source must be ./plugins/${name}`);
}
for (const [name, entry] of codexEntries) {
  const path = entry?.source?.path;
  if (entry?.source?.source !== "local" || typeof path !== "string" || !path.startsWith("./")) fail(codexMarketFile, `plugin "${name}": source must be { "source": "local", "path": "./..." }`);
  else if (resolve(root, path) !== join(pluginsDir, name)) fail(codexMarketFile, `plugin "${name}": path must be ./plugins/${name}`);
  if (!claudeEntries.has(name)) fail(codexMarketFile, `plugin "${name}" is not in .claude-plugin/marketplace.json`);
}

const seenSkills = new Map();
for (const dir of pluginDirs) {
  const pluginDir = join(pluginsDir, dir);
  if (!claudeEntries.has(dir)) fail(pluginDir, "plugin is not listed in .claude-plugin/marketplace.json");
  if (!codexEntries.has(dir)) fail(pluginDir, "plugin is not listed in .agents/plugins/marketplace.json");

  const claudeManifestFile = join(pluginDir, ".claude-plugin", "plugin.json");
  const claudeManifest = existsSync(claudeManifestFile) ? readJson(claudeManifestFile) : (fail(claudeManifestFile, "missing"), null);
  if (claudeManifest && claudeManifest.name !== dir) fail(claudeManifestFile, `name "${claudeManifest.name}" must be "${dir}"`);

  const portableFile = join(pluginDir, "plugin.json");
  const portable = existsSync(portableFile) ? readJson(portableFile) : (fail(portableFile, "missing"), null);
  if (portable) {
    if (portable.$schema !== PORTABLE_SCHEMA) fail(portableFile, `$schema must be ${PORTABLE_SCHEMA}`);
    if (portable.name !== dir) fail(portableFile, `name "${portable.name}" must be "${dir}"`);
    for (const key of Object.keys(portable)) if (!PORTABLE_KEYS.has(key)) fail(portableFile, `"${key}" is not allowed by the Agent Plugins manifest schema`);
    for (const key of ["description", "version", "license"]) {
      if (claudeManifest && portable[key] !== claudeManifest[key]) fail(portableFile, `${key} differs from .claude-plugin/plugin.json`);
    }
  }
  for (const manifest of [claudeManifest, portable]) {
    for (const key of ["skills", "commands", "agents", "hooks", "mcpServers"]) {
      const value = manifest?.[key];
      for (const p of typeof value === "string" ? [value] : Array.isArray(value) ? value : []) {
        if (!existsSync(join(pluginDir, p))) fail(pluginDir, `manifest ${key} path ${p} does not exist`);
      }
    }
  }

  const skillsDir = join(pluginDir, "skills");
  if (existsSync(skillsDir)) {
    for (const s of readdirSync(skillsDir)) {
      const p = join(skillsDir, s);
      if (statSync(p).isDirectory()) checkSkill(p, seenSkills);
    }
  }
}
for (const name of claudeEntries.keys()) if (!pluginDirs.includes(name)) fail(claudeMarketFile, `plugin "${name}" has no directory plugins/${name}`);

const readme = join(root, "README.md");
for (const error of checkTaskIndex(readFileSync(readme, "utf8"), seenSkills)) fail(readme, error);

// Skills belong to a plugin.
for (const file of walk(root)) {
  if (/[\\/]SKILL\.md$/.test(file) && !rel(file).startsWith("plugins/")) fail(file, "skills live under plugins/<plugin>/skills/");
  if (/\.md$/.test(file)) checkLinks(file);
}

for (const w of warnings) console.log(`warning: ${w}`);
for (const e of errors) console.log(`error: ${e}`);
console.log(`${seenSkills.size} skills in ${pluginDirs.length} plugins; ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
