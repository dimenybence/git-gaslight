#!/usr/bin/env node
import { Command } from "commander";
import pc from "picocolors";
import { install, uninstall } from "./hooks.js";
import { rewriteFile } from "./messages.js";
import { guard } from "./guard.js";

const program = new Command();

program
  .name("git-gaslight")
  .description("Turns your commits into thought leadership.")
  .version("0.1.0");

program.command("install").description("add the hooks to this repo").action(install);
program.command("uninstall").description("remove the hooks from this repo").action(uninstall);

program
  .command("rewrite <file>")
  .description("used by the commit-msg hook")
  .action(rewriteFile);

program
  .command("guard")
  .description("used by the pre-push hook")
  .action(guard);

program.parseAsync().catch((error: Error) => {
  console.error(pc.red(error.message));
  process.exit(1);
});
