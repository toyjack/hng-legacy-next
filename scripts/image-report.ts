/**
 * Report glyph rows without an image and images without a row, per book.
 *
 *   bun scripts/image-report.ts --images ../hng-legacy/storage/app/images [--out docs/data-issues/image-mismatch.md]
 *
 * --images is a local copy of the legacy storage/app/images folder (the same
 * files as the R2 bucket hng-glyphs). Run `bun run data` first.
 */
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HngData } from "../src/lib/hng/dataset";
import type { Dataset } from "../src/lib/hng/types";
import datasetJson from "../src/generated/hng-data.json";

const arg = (name: string, fallback?: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
};
const IMAGES = arg("images");
const OUT = arg("out", join(import.meta.dir, "..", "docs", "data-issues", "image-mismatch.md"))!;
if (!IMAGES || !existsSync(IMAGES)) throw new Error(`--images not found: ${IMAGES}`);

const data = new HngData(datasetJson as unknown as Dataset);
const rows: string[] = [];
let noImageTotal = 0;
let noRowTotal = 0;
for (const book of data.books) {
  const dir = join(IMAGES, book.id);
  const files = new Set(existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)) : []);
  const glyphs = data.glyphs(book.id);
  const nums = new Set(glyphs.map((g) => g.glyph_num));
  const noImage = glyphs.filter((g) => !files.has(g.glyph_num)).map((g) => `${g.glyph_num} ${data.main(g.id)?.entry ?? "?"}`);
  const noRow = [...files].filter((f) => !nums.has(f)).sort();
  if (!noImage.length && !noRow.length) continue;
  if (!glyphs.length) {
    rows.push(`| ${book.id} | — | （没有数据表，图片 ${noRow.length} 张） |`);
    continue;
  }
  noImageTotal += noImage.length;
  noRowTotal += noRow.length;
  rows.push(`| ${book.id} | ${noImage.join("、") || "—"} | ${noRow.join("、") || "—"} |`);
}

const doc = [
  "# 字形图片与数据行对照",
  "",
  `> 由 \`bun scripts/image-report.ts --images <dir>\` 生成（${new Date().toISOString().slice(0, 10)}）。不要手改，修正数据后重新生成。`,
  "",
  `合计：有数据行但没有图片 **${noImageTotal}** 行；有图片但没有数据行 **${noRowTotal}** 张（不含没有数据表的 skj、wkf）。`,
  "",
  "「有数据行但没有图片」的字在 GUI 上会显示为破图。常见原因：",
  "",
  "- 命名不一致：数据行 `0957`，图片却是 `0957a`、`0957b`（或者反过来）。",
  "- 数据漏录：图片存在，数据表里没有这一行（kae 尤其多）。",
  "- 文件名异常：`019７`（全角数字）、`yyyy`、`085`、`020`、`01488a` 等。",
  "",
  "| 文献 | 有数据行但没有图片 | 有图片但没有数据行 |",
  "|---|---|---|",
  ...rows,
  "",
].join("\n");
writeFileSync(OUT, doc);
console.log(`${OUT}: ${noImageTotal} rows without image, ${noRowTotal} images without row`);
