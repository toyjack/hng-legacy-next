/**
 * Sampled parity check: frozen v1/v2 on the new app vs the legacy production API.
 *
 *   bun scripts/parity.ts [--next http://localhost:3000] [--legacy https://search.hng-data.org]
 *                         [--sample 40] [--seed 1] [--out parity-report.json]
 *
 * The legacy API allows 60 requests/min, so legacy calls are paced at ~1.1 s.
 * Compared: status, Content-Type, CORS header and body bytes (timestamps ignored).
 */
import { writeFileSync } from "node:fs";
import { HngData } from "../src/lib/hng/dataset";
import { joinBook } from "../src/lib/hng/search";
import type { Dataset } from "../src/lib/hng/types";
import datasetJson from "../src/generated/hng-data.json";

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
};
const NEXT = arg("next", "http://localhost:3000");
const LEGACY = arg("legacy", "https://search.hng-data.org");
const SAMPLE = Number(arg("sample", "40"));
const OUT = arg("out", "parity-report.json");
let seed = Number(arg("seed", "1"));

const data = new HngData(datasetJson as unknown as Dataset);

// deterministic PRNG (mulberry32)
function random(): number {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(random() * xs.length)]!;

// ---- inputs ----------------------------------------------------------------
const entries = data.mainById.map((m) => m.entry);
const variants = data.mainById.flatMap((m) => Array.from(m.variants));
const astral = [...entries, ...variants].filter((c) => c.codePointAt(0)! > 0xffff);

const chars = new Set<string>();
while (chars.size < Math.ceil(SAMPLE * 0.7)) chars.add(pick(entries));
while (chars.size < SAMPLE) chars.add(pick(variants));
const edge = [
  "京", "亰", "寶", // 寶 hits gok glyph_num "0097a " (trailing space)
  "_", "%", "\\", "xyz", "XYZ", "a", "か", "カ", "京東", "豈",
  ...astral.slice(0, 3),
  "𠀋",
];
const inputs = [...edge, ...chars];

interface Probe { name: string; path: string }
const enc = encodeURIComponent;
const probes: Probe[] = [{ name: "booklist", path: "/api/v1/booklist" }];
for (const q of inputs) {
  probes.push({ name: `v1 ${q}`, path: `/api/v1/search/character/${enc(q)}` });
  probes.push({ name: `all ${q}`, path: `/api/v1/search/character/${enc(q)}/all` });
  probes.push({ name: `v2 ${q}`, path: `/api/v2/search/character/${enc(q)}` });
}
// v1 book: a few (char, book) pairs that have hits, plus misses and books without tables
for (let i = 0; i < 8; i++) {
  const q = pick([...chars]);
  const hit = data.books.find((b) => joinBook(data, b.id, q, "legacy").length > 0);
  if (hit) probes.push({ name: `book ${q}/${hit.id}`, path: `/api/v1/search/character/${enc(q)}/${hit.id}` });
}
probes.push({ name: "book 京/kyu (miss)", path: `/api/v1/search/character/${enc("京")}/kyu` });
probes.push({ name: "book 京/skj (no table)", path: `/api/v1/search/character/${enc("京")}/skj` });

// ---- run -------------------------------------------------------------------
interface Snapshot { status: number; contentType: string; cors: string; body: string }
async function snap(base: string, path: string): Promise<Snapshot> {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(base + path, { redirect: "manual" });
    if (r.status === 429 && attempt < 3) {
      await Bun.sleep(30_000);
      continue;
    }
    return {
      status: r.status,
      contentType: r.headers.get("content-type") ?? "",
      cors: r.headers.get("access-control-allow-origin") ?? "",
      body: (await r.text()).replace(/"(created_at|updated_at)":"[^"]*"/g, '"$1":"T"'),
    };
  }
}

const diffs: { name: string; path: string; field: string; at: number; legacy: string; next: string }[] = [];
console.log(`${probes.length} probes, legacy ${LEGACY} vs next ${NEXT}`);
let done = 0;
for (const p of probes) {
  const started = Date.now();
  const [a, b] = await Promise.all([snap(LEGACY, p.path), snap(NEXT, p.path)]);
  for (const field of ["status", "contentType", "cors", "body"] as const) {
    const x = String(a[field]);
    const y = String(b[field]);
    if (x !== y) {
      // keep the region around the first differing character
      let i = 0;
      while (i < x.length && i < y.length && x[i] === y[i]) i++;
      const from = Math.max(0, i - 300);
      diffs.push({ name: p.name, path: p.path, field, at: i, legacy: x.slice(from, i + 300), next: y.slice(from, i + 300) });
    }
  }
  done++;
  if (done % 20 === 0) console.log(`  ${done}/${probes.length}, ${diffs.length} diffs`);
  await Bun.sleep(Math.max(0, 1100 - (Date.now() - started)));
}

writeFileSync(OUT, JSON.stringify({ legacy: LEGACY, next: NEXT, probes: probes.length, diffs }, null, 2));
console.log(`done: ${probes.length} probes, ${diffs.length} diffs → ${OUT}`);
for (const d of diffs.slice(0, 20)) console.log(`  ✗ ${d.name} [${d.field}]`);
process.exit(diffs.length ? 1 : 0);
