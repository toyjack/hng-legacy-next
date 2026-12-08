/**
 * Upload the legacy glyph images to R2 over the S3 API (Bun's built-in client).
 *
 *   R2_ACCOUNT_ID=… R2_API_TOKEN=…  (or R2_ACCESS_KEY_ID=… R2_SECRET_ACCESS_KEY=…) \
 *   bun scripts/upload-images.ts --dir ../hng-legacy/storage/app/images
 *        [--bucket hng-glyphs] [--concurrency 32] [--only kyu] [--dry-run]
 *
 * Use an R2 API token limited to Object Read & Write on the one bucket.
 * (The `cf` CLI goes through the Cloudflare REST API, whose global limit of
 * ~1200 requests / 5 min makes it unusable for ~50k objects.)
 *
 * Object keys mirror the legacy paths: {folder}/{file}.png. Every folder is
 * uploaded (including 01_khh, which the app never links to). Thumbs.db and
 * shell scripts are skipped. Finished keys are appended to
 * .upload-progress.txt, so an interrupted run resumes where it stopped.
 * Cache-Control is set by a Cache Rule on the bucket's custom domain.
 */
import { S3Client } from "bun";
import { appendFileSync, existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const arg = (name: string, fallback?: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] && !process.argv[i + 1]!.startsWith("--") ? process.argv[i + 1]! : fallback;
};
const DIR = arg("dir");
const BUCKET = arg("bucket", "hng-glyphs")!;
const CONCURRENCY = Number(arg("concurrency", "32"));
const ONLY = arg("only");
const DRY_RUN = process.argv.includes("--dry-run");
const PROGRESS = join(import.meta.dir, "..", ".upload-progress.txt");

if (!DIR || !existsSync(DIR)) throw new Error(`--dir not found: ${DIR}`);

// ---- collect files ---------------------------------------------------------
const files: { key: string; path: string; size: number }[] = [];
for (const folder of readdirSync(DIR).sort()) {
  const folderPath = join(DIR, folder);
  if (!statSync(folderPath).isDirectory()) continue;
  if (ONLY && folder !== ONLY) continue;
  for (const file of readdirSync(folderPath).sort()) {
    if (!file.toLowerCase().endsWith(".png")) continue;
    const path = join(folderPath, file);
    files.push({ key: `${folder}/${file}`, path, size: statSync(path).size });
  }
}

const done = new Set(existsSync(PROGRESS) ? readFileSync(PROGRESS, "utf8").split(/\r?\n/).filter(Boolean) : []);
const todo = files.filter((f) => !done.has(f.key));
const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
console.log(
  `${files.length} png files (${mb(files.reduce((n, f) => n + f.size, 0))} MB), ` +
    `${files.length - todo.length} already uploaded, ${todo.length} to go → r2://${BUCKET}`,
);
if (DRY_RUN) {
  const byFolder = new Map<string, number>();
  for (const f of todo) byFolder.set(f.key.split("/")[0]!, (byFolder.get(f.key.split("/")[0]!) ?? 0) + 1);
  for (const [folder, n] of byFolder) console.log(`  ${folder}: ${n}`);
  process.exit(0);
}

// ---- upload ----------------------------------------------------------------
const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`missing environment variable ${name}`);
  return value;
};
/**
 * S3 credentials: either R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY, or an R2 API
 * token in R2_API_TOKEN, from which they are derived as Cloudflare documents:
 * access key id = the token's id, secret = SHA-256 of the token value.
 */
async function credentials(accountId: string): Promise<{ accessKeyId: string; secretAccessKey: string }> {
  const token = process.env.R2_API_TOKEN;
  if (!token) return { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") };
  const secretAccessKey = new Bun.CryptoHasher("sha256").update(token).digest("hex");
  for (const path of [`/accounts/${accountId}/tokens/verify`, "/user/tokens/verify"]) {
    const r = await fetch(`https://api.cloudflare.com/client/v4${path}`, { headers: { Authorization: `Bearer ${token}` } });
    const body = (await r.json()) as { success: boolean; result?: { id: string; status: string } };
    if (body.success && body.result) {
      if (body.result.status !== "active") throw new Error(`R2 API token is ${body.result.status}`);
      return { accessKeyId: body.result.id, secretAccessKey };
    }
  }
  throw new Error("R2_API_TOKEN could not be verified");
}

const accountId = env("R2_ACCOUNT_ID");
if (!/^[0-9a-f]{32}$/.test(accountId)) throw new Error("R2_ACCOUNT_ID must be the 32-character hex account id");
const s3 = new S3Client({
  ...(await credentials(accountId)),
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  bucket: BUCKET,
  region: "auto",
});

let next = 0;
let uploaded = 0;
const failed: { key: string; error: string }[] = [];
const started = Date.now();

async function worker() {
  while (next < todo.length) {
    const f = todo[next++]!;
    let error = "";
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        await s3.write(f.key, Bun.file(f.path), { type: "image/png" });
        error = "";
        break;
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
        await Bun.sleep(500 * 2 ** attempt);
      }
    }
    if (error) {
      failed.push({ key: f.key, error });
      continue;
    }
    appendFileSync(PROGRESS, `${f.key}\n`);
    uploaded++;
    if (uploaded % 2000 === 0) {
      const rate = uploaded / ((Date.now() - started) / 1000);
      const eta = (todo.length - uploaded) / rate / 60;
      console.log(`  ${uploaded}/${todo.length} (${rate.toFixed(1)}/s, ~${eta.toFixed(0)} min left, ${failed.length} failed)`);
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`done: ${uploaded} uploaded, ${failed.length} failed in ${((Date.now() - started) / 60000).toFixed(1)} min`);
for (const f of failed.slice(0, 20)) console.log(`  ✗ ${f.key}: ${f.error.split("\n")[0]}`);
process.exit(failed.length ? 1 : 0);
