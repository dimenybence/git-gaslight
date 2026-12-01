import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import pc from "picocolors";

const MARKER = "# managed by git-gaslight";
const HOOKS = ["commit-msg", "pre-push"] as const;

function hooksDir(): string {
  // Respects worktrees and core.hooksPath
  const path = execFileSync("git", ["rev-parse", "--git-path", "hooks"], { encoding: "utf8" }).trim();
  return resolve(path);
}

// Single-quote for sh; forward slashes keep Git for Windows happy
function quote(path: string): string {
  return `'${path.replace(/\\/g, "/").replace(/'/g, `'\\''`)}'`;
}

function script(hook: (typeof HOOKS)[number]): string {
  const cli = `${quote(process.execPath)} ${quote(realpathSync(process.argv[1]!))}`;
  const body =
    hook === "commit-msg"
      ? `exec ${cli} rewrite "$1"`
      : // git uses stdin for ref info, so the game has to read from the terminal
        `if (: </dev/tty) 2>/dev/null; then
  exec ${cli} guard </dev/tty
else
  exec ${cli} guard </dev/null
fi`;
  return `#!/bin/sh\n${MARKER}\n${body}\n`;
}

const isOurs = (path: string) => readFileSync(path, "utf8").includes(MARKER);

export function install(): void {
  const dir = hooksDir();
  mkdirSync(dir, { recursive: true });

  // Check everything first so we never half-install
  for (const hook of HOOKS) {
    const path = join(dir, hook);
    if (existsSync(path) && !isOurs(path)) {
      throw new Error(`${path} already exists. Not overwriting it.`);
    }
  }
  for (const hook of HOOKS) {
    const path = join(dir, hook);
    writeFileSync(path, script(hook));
    chmodSync(path, 0o755);
  }
  console.log(pc.green("Gaslighting enabled. Agree? 👇"));
}

export function uninstall(): void {
  const dir = hooksDir();
  for (const hook of HOOKS) {
    const path = join(dir, hook);
    if (existsSync(path) && isOurs(path)) rmSync(path);
  }
  console.log(pc.yellow("Hooks removed. Back to authenticity."));
}
