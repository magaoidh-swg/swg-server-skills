// SPDX-License-Identifier: MIT
// The README task index has one canonical link per shipped skill.
export function checkTaskIndex(readme, skills) {
  const lines = readme.split(/\r?\n/);
  const start = lines.indexOf("## Find a skill by task");
  if (start === -1) return ["missing task index heading"];
  const section = lines.slice(start + 1);
  const end = section.findIndex((line) => line.startsWith("## "));
  const seen = new Set();
  const errors = [];
  for (const row of (end === -1 ? section : section.slice(0, end))) {
    if (!row.startsWith("|") || /^\|\s*(Task\s*\||-+)/.test(row)) continue;
    const entry = /\|\s*[^|]+\|\s*\[\x60([a-z0-9-]+)\x60\]\(([^)\s]+)\)\s*\|\s*$/.exec(row);
    if (!entry) {
      errors.push("malformed task index row");
      continue;
    }
    const [, name, target] = entry;
    if (seen.has(name)) errors.push("duplicate task index entry for " + name);
    seen.add(name);
    if (!skills.has(name)) errors.push("stale task index entry for " + name);
    else if (skills.get(name) !== target) errors.push("incorrect task index target for " + name);
  }
  for (const name of skills.keys()) {
    if (!seen.has(name)) errors.push("missing task index entry for " + name);
  }
  return errors;
}
