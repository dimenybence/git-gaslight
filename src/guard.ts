import * as p from "@clack/prompts";
import pc from "picocolors";

/** Friday 16:30 until Monday 00:00, local time. */
export function isDangerZone(now: Date): boolean {
  const day = now.getDay(); // 0 = Sunday, 5 = Friday
  const minutes = now.getHours() * 60 + now.getMinutes();
  return (day === 5 && minutes >= 16 * 60 + 30) || day === 6 || day === 0;
}

const WORDS = ["synergy", "leverage", "alignment", "bandwidth", "disrupt", "stakeholder", "roadmap", "pivot"];

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function scramble(word: string): string {
  let result = word;
  while (result === word) result = shuffle([...word]).join("");
  return result;
}

/** Unscramble 3 buzzwords, 20 seconds each. */
async function minigame(): Promise<boolean> {
  const words = shuffle(WORDS).slice(0, 3);

  for (const [i, word] of words.entries()) {
    const started = Date.now();
    const answer = await p.text({
      message: `(${i + 1}/3) Unscramble: ${pc.bold(pc.cyan(scramble(word)))}`,
    });
    if (p.isCancel(answer)) return false;
    if (Date.now() - started > 20_000) {
      p.log.error("Too slow. The market has moved on.");
      return false;
    }
    if (String(answer ?? "").trim().toLowerCase() !== word) {
      p.log.error(`It was "${word}".`);
      return false;
    }
  }
  return true;
}

export async function guard(): Promise<void> {
  // GASLIGHT_NOW lets you test without waiting for Friday
  const now = process.env.GASLIGHT_NOW ? new Date(process.env.GASLIGHT_NOW) : new Date();
  if (!isDangerZone(now)) return;

  if (!process.stdin.isTTY) {
    console.error(pc.red("Weekend push blocked. Push from a terminal to play for permission."));
    process.exit(1);
  }

  p.intro(pc.bgRed(pc.white(" It's after Friday 4:30 PM. Really? ")));
  const won = await minigame();
  p.outro(won ? pc.green("Push approved. Good luck on Monday.") : pc.red("Push blocked. Go touch grass."));
  process.exit(won ? 0 : 1);
}
