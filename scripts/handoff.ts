/**
 * Session briefing for any coding agent (or a human) picking up this project.
 *
 *   bun run handoff            # current state, next step, open questions, git state
 *   bun run handoff --verify   # also runs test, typecheck and lint
 *
 * Sources: docs/handoff.md (hand-written state), docs/roadmap.md (⏭ row),
 * docs/open-questions.md (⬜ / 🟡 items) and git. It only reads; keeping
 * docs/handoff.md current is the agent's job at the end of a session.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const read = (p: string) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : "");
const run = (cmd: string[]) => {
  const r = Bun.spawnSync(cmd, { cwd: root, stdout: "pipe", stderr: "pipe" });
  return { ok: r.exitCode === 0, out: (r.stdout.toString() + r.stderr.toString()).trimEnd() };
};
const section = (md: string, title: string) => {
  const start = md.indexOf(`\n## ${title}`);
  if (start < 0) return "";
  const rest = md.slice(start + 1);
  const end = rest.indexOf("\n## ", 3);
  return (end < 0 ? rest : rest.slice(0, end)).split("\n").slice(1).join("\n").trim();
};
const h = (title: string) => console.log(`\n━━ ${title} ${"━".repeat(Math.max(0, 60 - title.length))}`);

const handoff = read("docs/handoff.md");
h("当前状态（docs/handoff.md）");
console.log(section(handoff, "当前状态") || "（docs/handoff.md 缺少「当前状态」一节）");

h("路线图：下一步（docs/roadmap.md）");
const next = read("docs/roadmap.md").split("\n").filter((l) => l.includes("⏭"));
console.log(next.length ? next.join("\n") : "（roadmap 中没有标 ⏭ 的步骤）");

h("待负责人判断的问题（docs/open-questions.md）");
const questions = read("docs/open-questions.md").split("\n").filter((l) => /^## Q\d+ (⬜|🟡)/.test(l));
console.log(questions.length ? questions.map((l) => l.replace(/^## /, "  ")).join("\n") : "  无");
console.log("  → 这些问题不要自行修复数据；与当前任务相关时先问负责人。");

h("Git");
const branch = run(["git", "branch", "--show-current"]).out;
const log = run(["git", "log", "--oneline", "-5"]).out;
const status = run(["git", "status", "--short"]).out;
console.log(`分支 ${branch}\n${log}`);
console.log(status ? `\n未提交的改动：\n${status}` : "\n工作区干净");
const ahead = run(["git", "rev-list", "--count", "@{u}..HEAD"]);
if (ahead.ok && ahead.out !== "0") console.log(`\n有 ${ahead.out} 个本地提交尚未推送（推送由负责人自己做）`);

h("数据");
const generated = join(root, "src", "generated", "hng-data.json");
if (existsSync(generated)) {
  const meta = (JSON.parse(readFileSync(generated, "utf8")) as { meta: { generated_at: string; counts: Record<string, number> } }).meta;
  console.log(`hng-data.json 生成于 ${meta.generated_at}：${Object.entries(meta.counts).map(([k, v]) => `${k} ${v}`).join("，")}`);
} else console.log("尚未生成：运行 bun run data");

if (process.argv.includes("--verify")) {
  h("验证");
  for (const [name, cmd] of [
    ["test", ["bun", "run", "test"]],
    ["typecheck", ["bun", "run", "typecheck"]],
    ["lint", ["bun", "run", "lint"]],
  ] as const) {
    const r = run([...cmd]);
    const summary = r.out.split("\n").filter((l) => /\d+ (pass|fail)|error/i.test(l)).slice(-3).join(" | ");
    console.log(`${r.ok ? "✓" : "✗"} ${name}${summary ? `  ${summary}` : ""}`);
  }
}

h("接下来");
console.log("1. 读 AGENTS.md（规则）和 docs/decisions.md（不要重新讨论的决定）。");
console.log("2. 按「当前状态」里的「下一步」继续；动手前先跟负责人确认一句。");
console.log("3. 会话结束或切换前：更新 docs/handoff.md（见 AGENTS.md「交接」）。");
