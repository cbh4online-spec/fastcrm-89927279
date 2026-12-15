import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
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
    const eslint = new ESLint({ cwd: root });

    async function diagnostics(sourceForFile) {
      const counts = new Map();
      for (const [path, source] of sourceForFile) {
        const [result] = await eslint.lintText(source, { filePath: join(root, path) });
        for (const message of result.messages) {
          const key = [
            relative(root, result.filePath).split(sep).join("/"),
            message.ruleId ?? "fatal",
            message.severity,
            message.message,
          ].join("\t");
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
      return counts;
    }

    const before = new Map();
    for (const path of files) {
      try {
        const source = execFileSync("git", ["show", `${base}:${path}`], { cwd: root, encoding: "utf8" });
        before.set(path, source);
      } catch {
        // New files have no diagnostics in the base branch.
      }
    }

    const after = new Map();
    for (const path of files) after.set(path, await readFile(join(root, path), "utf8"));

    const baseDiagnostics = await diagnostics(before);
    const changedDiagnostics = await diagnostics(after);
    const added = [];
    for (const [key, count] of changedDiagnostics) {
      const previous = baseDiagnostics.get(key) ?? 0;
      if (count > previous) added.push(`${key.replaceAll("\t", " · ")}: ${previous} → ${count}`);
    }

    if (added.length) {
      console.error("O lint encontrou novos problemas face à base:");
      for (const diagnostic of added) console.error(`- ${diagnostic}`);
      process.exitCode = 1;
    } else {
      const currentTotal = [...changedDiagnostics.values()].reduce((sum, count) => sum + count, 0);
      const baseTotal = [...baseDiagnostics.values()].reduce((sum, count) => sum + count, 0);
      console.log(`Nenhum problema novo de lint. ${currentTotal} diagnósticos nos ficheiros alterados, ${baseTotal} já existiam na base.`);
    }
  }
}
