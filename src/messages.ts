import { readFileSync, writeFileSync } from "node:fs";

const TRAILER = "Gaslit-From:";

interface Category {
  pattern: RegExp;
  templates: string[];
}

// {thing} is whatever you typed after the keyword. First match wins.
const categories: Category[] = [
  {
    pattern: /^(?:bug)?fix(?:ed|es)?\b/i,
    templates: [
      "🚀 Thrilled to announce I turned a challenge in {thing} into an opportunity",
      "💡 A bug in {thing} taught me more about leadership than any MBA",
      "🙏 Humbled to share that {thing} now works as originally promised",
    ],
  },
  {
    pattern: /^(?:feat|feature|add(?:ed|s)?)\b/i,
    templates: [
      "✨ Excited to unveil a game-changing addition: {thing}",
      "📈 We didn't just add {thing}. We added value",
    ],
  },
  {
    pattern: /^wip\b/i,
    templates: ["🌱 Embracing the journey: {thing} is still growing, and so am I"],
  },
  {
    pattern: /^(?:refactor(?:ed|s)?|clean(?:up|ed)?)\b/i,
    templates: ["🧹 I rewrote {thing} so nobody else has to. Agree?"],
  },
  {
    pattern: /^(?:update[ds]?|change[ds]?)\b/i,
    templates: ["🔄 Change is the only constant. Today, {thing} embraced it"],
  },
];

const fallback = ["🎯 Proud to share my latest milestone: {thing}"];

export function gaslight(subject: string, random = Math.random): string {
  const category = categories.find((c) => c.pattern.test(subject));
  const rest = category
    ? subject
        .replace(category.pattern, "")
        .replace(/^(\([^)]*\))?!?[:\s-]*/, "")
        .trim()
    : subject;
  const templates = category?.templates ?? fallback;
  const template = templates[Math.floor(random() * templates.length)]!;
  return template.replace("{thing}", () => rest || "the codebase");
}

export function rewriteFile(file: string): void {
  const lines = readFileSync(file, "utf8").split("\n");
  // Already rewritten (e.g. git commit --amend)
  if (lines.some((line) => line.startsWith(TRAILER))) return;

  const index = lines.findIndex((line) => line.trim() && !line.startsWith("#"));
  if (index === -1) return; // empty message: let git abort as usual

  const subject = lines[index]!.trim();
  // Leave git's own messages alone, autosquash depends on them
  if (/^(Merge |Revert |fixup!|squash!|amend!)/.test(subject)) return;

  // Put the trailer after the body, before git's comment block
  let end = lines.findIndex((line, i) => i > index && line.startsWith("#"));
  if (end === -1) end = lines.length;
  const body = lines.slice(index + 1, end).join("\n").trim();

  const message = [gaslight(subject), body, `${TRAILER} ${subject}`]
    .filter(Boolean)
    .join("\n\n");

  writeFileSync(file, [message, "", ...lines.slice(end)].join("\n"));
}
