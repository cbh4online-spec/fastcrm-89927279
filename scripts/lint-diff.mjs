import { execFileSync } from "node:child_process";
import { mkdtemp, rm, symlink, lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { ESLint } from "eslint";

const base = process.argv[2];
if (!base) {
  console.error("Indica o SHA base do pull request.");
  process.exitCode = 2;
} else {
  const root = process.cwd();
  const runGit = (args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const files = runGit(["diff", "--name-only", "--diff-filter=ACMR", `${base}...HEAD`, "--", "*.js", "*.jsx", "*.ts", "*.tsx"])
    .split("\n")
    .filter(path => Boolean(path) && !path.startsWith("supabase/functions/") && !path.startsWith("trigger/") && !path.startsWith("dist/"));

  if (files.length === 0) {
    console.log("O pull request não altera ficheiros JavaScript ou TypeScript.");
  } else {
    const worktree = await mkdtemp(join(tmpdir(), "fastcrm-lint-base-"));
    let added = false;
    try {
      execFileSync("git", ["worktree", "add", "--quiet", "--detach", worktree, base], { cwd: root, stdio: "inherit" });
      added = true;
      const baseModules = join(worktree, "node_modules");
      try { await lstat(baseModules); }
      catch { await symlink(join(root, "node_modules"), baseModules, "dir"); }

      const existingBaseFiles = files.filter(path => {
        try {
          execFileSync("git", ["cat-file", "-e", `${base}:${path}`], { cwd: root, stdio: "ignore" });
          return true;
        } catch { return false; }
      });

      async function diagnostics(cwd, selected) {
        if (selected.length === 0) return new Map();
        const eslint = new ESLint({ cwd });
        const results = await eslint.lintFiles(selected);
        const counts = new Map();
        for (const result of results) {
          const path = relative(cwd, result.filePath).split(sep).join("/");
          for (const message of result.messages) {
            const key = `${path}\t${message.ruleId ?? "fatal"}\t${message.severity}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
          }
        }
        return counts;
      }

      const before = await diagnostics(worktree, existingBaseFiles);
      const after = await diagnostics(root, files);
      const addedDiagnostics = [];
      for (const [key, count] of after) {
        const previous = before.get(key) ?? 0;
        if (count > previous) addedDiagnostics.push(`${key.replaceAll("\t", " · ")}: ${previous} → ${count}`);
      }

      if (addedDiagnostics.length) {
        console.error("O lint encontrou novos problemas face à base:");
        for (const diagnostic of addedDiagnostics) console.error(`- ${diagnostic}`);
        process.exitCode = 1;
      } else {
        const total = [...after.values()].reduce((sum, count) => sum + count, 0);
        const baseline = [...before.values()].reduce((sum, count) => sum + count, 0);
        console.log(`Nenhum problema novo de lint. ${total} diagnósticos nos ficheiros alterados, ${baseline} já existiam na base.`);
      }
    } finally {
      if (added) execFileSync("git", ["worktree", "remove", "--force", worktree], { cwd: root, stdio: "inherit" });
      await rm(worktree, { recursive: true, force: true });
    }
  }
}
