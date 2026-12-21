/**
 * Write the dataset download files: src/generated/hng-data.json → public/data/
 *
 *   bun scripts/build-download.ts
 *
 * Runs after build-data.ts (part of `bun run data`). public/data is generated
 * and git-ignored; older versions' files are removed. The manifest is also
 * written to src/generated/download-manifest.json for the /data page.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HngData } from "../src/lib/hng/dataset";
import type { Dataset } from "../src/lib/hng/types";
import { buildDownloadFiles, buildManifest } from "../src/lib/download/files";

const root = join(import.meta.dir, "..");
const data = new HngData(JSON.parse(readFileSync(join(root, "src", "generated", "hng-data.json"), "utf8")) as Dataset);

const outDir = join(root, "public", "data");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const files = buildDownloadFiles(data);
for (const f of files) writeFileSync(join(outDir, f.name), f.body, "utf8");
const manifest = buildManifest(data, files);
const manifestJson = JSON.stringify(manifest, null, 2) + "\n";
writeFileSync(join(outDir, "index.json"), manifestJson, "utf8");
writeFileSync(join(root, "src", "generated", "download-manifest.json"), manifestJson, "utf8");

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;
console.log(`download ${manifest.version}: ${manifest.files.map((f) => `${f.name} (${mb(f.bytes)})`).join(", ")}`);
