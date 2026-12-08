/**
 * Build the dataset from the TSV sources: data/tsv → src/generated/hng-data.json
 *
 *   bun scripts/build-data.ts [--images <dir>]
 *
 * --images points at a copy of the legacy storage/app/images folder and adds
 * a report of glyph rows whose image file is missing.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fcode } from "../src/lib/hng/fcode";
import { parseBooksTsv, parseGlyphTsv, parseMainTsv } from "../src/lib/hng/tsv";
import { BOOK_TYPES, type Dataset, type RawGlyph } from "../src/lib/hng/types";

const root = join(import.meta.dir, "..");
const tsvDir = join(root, "data", "tsv");
const outFile = join(root, "src", "generated", "hng-data.json");

const read = (path: string) => readFileSync(path, "utf8");

const main = parseMainTsv(read(join(tsvDir, "main.tsv")));
const { header, books } = parseBooksTsv(read(join(tsvDir, "books.tsv")));

// GlobIterator in the legacy migration listed sub/*.tsv alphabetically.
const glyphFiles = readdirSync(join(tsvDir, "sub"))
  .filter((f) => f.endsWith(".tsv"))
  .sort();
const glyph_tables: Record<string, RawGlyph[]> = {};
for (const file of glyphFiles) {
  glyph_tables[basename(file, ".tsv")] = parseGlyphTsv(read(join(tsvDir, "sub", file)));
}

// ---- validation report -------------------------------------------------
const warnings: string[] = [];
const mainIds = new Set<string>();
for (const m of main) {
  if (mainIds.has(m.id)) warnings.push(`duplicate main id ${m.id}`);
  mainIds.add(m.id);
}
for (const m of main) {
  if (Array.from(m.entry).length !== 1) warnings.push(`main ${m.id}: entry "${m.entry}" is not one character (unreachable in the GUI)`);
  const actual = (m.entry.codePointAt(0) ?? 0).toString(16).toUpperCase();
  if (m.ucs.toUpperCase() !== actual) warnings.push(`main ${m.id}: ucs column ${m.ucs} but entry ${m.entry} is U+${actual} (v3 uses the entry)`);
}
const bookIds = new Set(books.map((b) => b.id));
for (const b of books) {
  if (!glyph_tables[b.id]) warnings.push(`book ${b.id} has no glyph table (skipped by search)`);
  if (fcode(b.no) === 0) warnings.push(`book ${b.id}: no fcode in "${b.no}"`);
  if (!(BOOK_TYPES as readonly string[]).includes(b.type)) warnings.push(`book ${b.id}: unknown type "${b.type}"`);
  if (!/^\d+$/.test(b.date_order)) warnings.push(`book ${b.id}: date_order "${b.date_order}" is not an integer`);
}
for (const [table, rows] of Object.entries(glyph_tables)) {
  if (!bookIds.has(table)) warnings.push(`glyph table ${table} has no book row`);
  const orphans = rows.filter((r) => !mainIds.has(r.id));
  if (orphans.length) warnings.push(`glyph table ${table}: ${orphans.length} rows reference unknown main ids`);
  const seen = new Map<string, string>();
  for (const r of rows) {
    const prev = seen.get(r.glyph_num);
    if (prev) warnings.push(`glyph table ${table}: glyph ${r.glyph_num} is filed under main ${prev} and ${r.id} (one image, two characters)`);
    seen.set(r.glyph_num, r.id);
    if (!/^[1-9]\d*$/.test(r.occerrences)) warnings.push(`glyph table ${table}: ${r.glyph_num} occurrences "${r.occerrences}"`);
  }
}

const imagesArg = process.argv.indexOf("--images");
if (imagesArg > 0) {
  const imagesDir = process.argv[imagesArg + 1];
  if (!imagesDir || !existsSync(imagesDir)) throw new Error(`--images: not found: ${imagesDir}`);
  for (const [table, rows] of Object.entries(glyph_tables)) {
    const missing = rows.filter((r) => !existsSync(join(imagesDir, table, `${r.glyph_num}.png`)));
    if (missing.length) {
      const sample = missing.slice(0, 5).map((r) => r.glyph_num).join(", ");
      warnings.push(`images/${table}: ${missing.length} glyph images missing (e.g. ${sample})`);
    }
  }
}

// ---- write ---------------------------------------------------------------
const glyphCount = Object.values(glyph_tables).reduce((n, rows) => n + rows.length, 0);
const dataset: Dataset = {
  meta: {
    generated_at: new Date().toISOString(),
    counts: { books: books.length, main: main.length, glyph_tables: glyphFiles.length, glyphs: glyphCount },
  },
  books,
  legacy_header_book: header,
  main,
  glyph_tables,
};

mkdirSync(join(root, "src", "generated"), { recursive: true });
writeFileSync(outFile, JSON.stringify(dataset));

const c = dataset.meta.counts;
console.log(`hng-data.json: ${c.books} books, ${c.main} main rows, ${c.glyph_tables} glyph tables, ${c.glyphs} glyphs`);
for (const w of warnings) console.warn(`  ! ${w}`);
