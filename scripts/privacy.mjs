#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Usage: node scripts/privacy.mjs [--repo] [--staged] [--files <file> ...]
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, readlinkSync, statSync } from "node:fs";
import { basename, isAbsolute, resolve } from "node:path";
import { isIP } from "node:net";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const rules = [
  ["windows-profile", /\b(?:[a-z]:)?[/\\]+(?:Users|Documents and Settings)[/\\]+[^/\\\s]/i],
  ["windows-path", /\b[a-z]:[/\\]+(?!(?:Games|Windows|Program Files(?: \(x86\))?)(?=[/\\\s'"\x60]|$))[a-z]/i],
  ["machine-path", /(?:^|[^\w/.-])\/(?:home\/[^/\s]|mnt\/(?:user0?|cache|disk\d+)(?=$|[/\s'"\x60),.;]))/i],
  ["network-share", /(?<![:/\\\w])(?:\\\\+|\/\/)(?!game-host[/\\])[\w.-]+[/\\]/i],
  ["private-host", /\b[a-z0-9][a-z0-9-]*\.(?:local|lan|internal|home\.arpa)\b/gi],
  ["private-key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["github-token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/],
  ["api-key", /\bsk-(?:ant-)?[A-Za-z0-9_-]{24,}\b/],
  ["aws-key", /\bAKIA[0-9A-Z]{16}\b/],
  ["slack-token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["service-token", /\bops_[A-Za-z0-9_-]{40,}\b|\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./],
  ["url-credential", /\b(?:https?|ssh|ftp):\/\/[^/\s:@]+:[^/\s@]+@/i],
];

function addressRules(value) {
  const ids = new Set();
  for (const match of value.matchAll(/\b(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}\b/g)) {
    const octets = match[0].split(".").map(Number);
    if (octets.every((octet) => octet <= 255) &&
        !["192.0.2", "198.51.100", "203.0.113"].includes(octets.slice(0, 3).join("."))) {
      ids.add("ipv4");
    }
  }
  for (const [candidate] of value.matchAll(/(?<![\w:])[a-f\d:.]*:[a-f\d:.]*:[a-f\d:.]*(?![\w:])/gi)) {
    const address = candidate.replace(/\.+$/, "");
    if (isIP(address) !== 6) continue;
    const [first, second] = address.toLowerCase().split(":");
    if ((first === "2001" && parseInt(second, 16) === 0xdb8) ||
        (first === "3fff" && (!second || parseInt(second, 16) < 0x1000))) continue;
    ids.add("ipv6");
  }
  return ids;
}

function scan(value, terms) {
  const normalized = value.replace(/(?:%[\da-f]{2})+/gi, (encoded) => {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return encoded;
    }
  });
  const ids = addressRules(normalized);
  for (const [id, pattern] of rules) {
    if (id === "private-host") {
      if ([...normalized.matchAll(pattern)].some(([host]) => !/^game-host\./i.test(host))) ids.add(id);
    } else if (pattern.test(normalized)) {
      ids.add(id);
    }
  }
  const original = value.toLowerCase();
  const decoded = normalized.toLowerCase();
  if (terms.some((term) => original.includes(term) || decoded.includes(term))) ids.add("forbidden-term");
  return ids;
}

function git(args, cwd) {
  return execFileSync("git", args, {
    cwd, encoding: "utf8", maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
}

function gitPaths(args, cwd) {
  return [...new Set(git([...args, "-z", "--"], cwd).split("\0").filter(Boolean))];
}

function configuration() {
  const list = process.env.SWG_PRIVACY_TERMS_FILE;
  if (list !== undefined && (!list.trim() || !statSync(list).isFile())) throw new Error();
  const contents = list === undefined ? "" : readFileSync(list, "utf8");
  const terms = [process.env.SWG_PRIVACY_TERMS ?? "", contents]
    .flatMap((text) => text.split(/\r?\n/))
    .map((term) => term.trim().toLowerCase())
    .filter(Boolean);
  return { list: list === undefined ? null : resolve(list), terms };
}

function readWorkingFile(file) {
  const stat = lstatSync(file);
  if (stat.isSymbolicLink()) return readlinkSync(file);
  if (!stat.isFile()) throw new Error();
  return readFileSync(file, "utf8");
}

export function checkPrivacy({ repo = false, staged = false, files = [], cwd = root } = {}) {
  let config;
  try {
    config = configuration();
  } catch {
    console.error("privacy: configuration [unreadable-list]");
    return false;
  }

  let passed = true;
  const report = (location, rule) => {
    console.error("privacy: " + location + " [" + rule + "]");
    passed = false;
  };
  const check = (location, name, read) => {
    for (const id of scan(name, config.terms)) report(location + " name", id);
    let contents;
    try {
      contents = read();
    } catch {
      report(location, "unreadable-input");
      return;
    }
    for (const [index, line] of contents.split("\n").entries()) {
      for (const id of scan(line, config.terms)) report(location + " line " + (index + 1), id);
    }
  };

  try {
    if (repo) {
      const tracked = new Set(gitPaths(["ls-files", "--cached"], cwd));
      const untracked = gitPaths(["ls-files", "--others", "--exclude-standard"], cwd)
        .filter((name) => resolve(cwd, name) !== config.list);
      for (const [index, name] of [...new Set([...tracked, ...untracked])].entries()) {
        const file = resolve(cwd, name);
        if (tracked.has(name) && !lstatSync(file, { throwIfNoEntry: false })) continue;
        check("repository file #" + (index + 1), name, () => readWorkingFile(file));
      }
    }
    if (staged) {
      const names = gitPaths(["diff", "--cached", "--name-only", "--diff-filter=ACMRT"], cwd);
      for (const [index, name] of names.entries()) {
        check("staged file #" + (index + 1), name, () => git(["show", ":" + name], cwd));
      }
    }
  } catch {
    report("repository", "unreadable-input");
  }

  for (const [index, file] of files.entries()) {
    const name = isAbsolute(file) ? basename(file) : file;
    check("explicit file #" + (index + 1), name, () => readWorkingFile(file));
  }
  return passed;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const filesAt = args.indexOf("--files");
  const modes = filesAt < 0 ? args : args.slice(0, filesAt);
  const files = filesAt < 0 ? [] : args.slice(filesAt + 1);
  if (modes.some((mode) => mode !== "--repo" && mode !== "--staged") ||
      (filesAt >= 0 && files.length === 0)) {
    console.error("Usage: node scripts/privacy.mjs [--repo] [--staged] [--files <file> ...]");
    process.exitCode = 1;
  } else {
    const repo = modes.includes("--repo") || args.length === 0;
    process.exitCode = checkPrivacy({ repo, staged: modes.includes("--staged"), files }) ? 0 : 1;
  }
}
