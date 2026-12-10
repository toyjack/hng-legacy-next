import { describe, expect, test } from "bun:test";
import sitemap from "@/app/sitemap";
import { getHngData } from "@/lib/hng/dataset";
import { compareCharacters, getBook, getBookGlyphs, getCharacterResult, listBooks } from "@/lib/hng/results";
import { SITE_URL } from "@/lib/site";
import { bookJsonLd, characterJsonLd, datasetJsonLd, serializeJsonLd } from "./jsonld";
import { llmsFullTxt, llmsTxt } from "./llms";
import { bookMarkdown, characterMarkdown, compareMarkdown } from "./markdown";
import { bookView, booksView, markdownTarget, searchView } from "./markdown-views";

const data = await getHngData();
const enc = encodeURIComponent;
const req = (path: string) => new Request(`${SITE_URL}${path}`);

describe("markdownTarget (proxy routing)", () => {
  test.each([
    [`/search/${enc("京")}.md`, null, `/md/search/${enc("京")}`],
    [`/en/search/${enc("京東")}.md`, null, `/md/search/${enc("京東")}`],
    ["/books.md", null, "/md/books"],
    ["/zh/books/kyu.md", null, "/md/books/kyu"],
    [`/search/${enc("京")}`, "text/markdown", `/md/search/${enc("京")}`],
    [`/search/${enc("京")}`, "text/markdown, text/plain;q=0.8", `/md/search/${enc("京")}`],
    [`/search/${enc("京")}`, "text/html,application/xhtml+xml,*/*;q=0.8", null],
    [`/search/${enc("京")}`, "*/*", null],
    [`/search/${enc("京")}`, null, null],
    ["/books/kyu", null, null],
    ["/about.md", null, null],
    ["/", "text/markdown", null],
    ["/search/a/b.md", null, null],
  ])("%s (Accept: %s) → %s", (path, accept, target) => {
    expect(markdownTarget(path, accept)?.path ?? null).toBe(target);
    if (target) expect(markdownTarget(path, accept)!.negotiated).toBe(!path.endsWith(".md"));
  });
});

describe("Markdown views serialize the shared view model", () => {
  test("character, with the date view", async () => {
    const res = searchView(data, req("/md/search/x?view=date"), enc("京"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("link")).toBe(`<${SITE_URL}/search/${enc("京")}>; rel="canonical"`);
    expect(await res.text()).toBe(characterMarkdown(getCharacterResult(data, "京"), "date") + "\n");
  });
  test("every glyph of the character is listed once", async () => {
    const r = getCharacterResult(data, "状");
    const md = characterMarkdown(r);
    for (const b of r.books) for (const g of b.glyphs) expect(md).toContain(g.image_url);
    expect(md.match(/\[png\]\(/g)?.length).toBe(r.totals.glyphs);
  });
  test("comparison", async () => {
    const res = searchView(data, req("/md/search/x"), enc("京東"));
    expect(await res.text()).toBe(compareMarkdown(compareCharacters(data, ["京", "東"])) + "\n");
  });
  test("negotiated responses stay out of shared caches", () => {
    const negotiated = new Request(`${SITE_URL}/md/search/x`, { headers: { "x-hng-markdown-negotiated": "1" } });
    expect(searchView(data, negotiated, enc("京")).headers.get("cache-control")).toStartWith("private");
    expect(searchView(data, req("/md/search/x"), enc("京")).headers.get("cache-control")).toContain("s-maxage");
  });
  test("unknown character and empty query are 404", () => {
    expect(searchView(data, req("/md/search/a"), "a").status).toBe(404);
    expect(searchView(data, req("/md/search/x"), "%20").status).toBe(404);
  });
  test("books and a book page", async () => {
    const list = await booksView(data, req("/md/books")).text();
    for (const b of listBooks(data)) expect(list).toContain(`\`${b.id}\``);
    expect(list).not.toContain("01_khh");
    const id = listBooks(data).find((b) => b.has_glyphs)!.id;
    const res = bookView(data, req(`/md/books/${id}?page=2`), id);
    expect(await res.text()).toBe(bookMarkdown(getBook(data, id)!, getBookGlyphs(data, id, 2)!) + "\n");
    expect(bookView(data, req("/md/books/01_khh"), "01_khh").status).toBe(404);
  });
  test("table cells are escaped", () => {
    const r = getCharacterResult(data, "京");
    expect(characterMarkdown(r).split("\n").filter((l) => l.startsWith("|")).every((l) => !/[^\\]\|\|/.test(l))).toBe(true);
  });
});

describe("llms.txt", () => {
  test("index and full guide", () => {
    const short = llmsTxt(data);
    expect(short.startsWith("# ")).toBe(true);
    expect(short).toContain(`${SITE_URL}/api/mcp`);
    expect(short).toContain(`${SITE_URL}/api/v3/openapi.json`);
    expect(short).toContain(String(data.meta.counts.glyphs));
    const full = llmsFullTxt(data);
    for (const b of listBooks(data)) expect(full).toContain(`\`${b.id}\``);
    expect(full).not.toContain("01_khh");
  });
});

describe("JSON-LD", () => {
  test("dataset, headword and source", () => {
    const ds = datasetJsonLd(data, "desc");
    expect(ds).toMatchObject({ "@type": "Dataset", "@id": `${SITE_URL}/#dataset`, copyrightHolder: { name: "漢字字体規範史データセット保存会" } });
    expect(ds.license).toBe("https://creativecommons.org/licenses/by-sa/4.0/");
    expect(characterJsonLd(getCharacterResult(data, "京"))).toMatchObject({ "@type": "DefinedTerm", name: "京", url: `${SITE_URL}/search/${enc("京")}` });
    const kyu = getBook(data, listBooks(data).find((b) => b.type === "CM")!.id)!;
    const ld = bookJsonLd(kyu);
    expect(ld["@type"]).toEqual(kyu.holder ? ["Manuscript", "ArchiveComponent"] : "Manuscript");
  });
  test("cannot break out of the script element", () => {
    expect(serializeJsonLd({ name: "</script><script>alert(1)</script>" })).not.toContain("<");
  });
});

describe("sitemap", () => {
  test("static pages, every source and every headword, with language alternates", async () => {
    const urls = await sitemap();
    const locs = urls.map((u) => u.url);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs).toContain(`${SITE_URL}/`);
    for (const b of listBooks(data)) expect(locs).toContain(`${SITE_URL}/books/${b.id}`);
    expect(locs).toContain(`${SITE_URL}/search/${enc("京")}`);
    expect(locs.filter((l) => l.includes("/search/")).length).toBe(new Set(data.mainById.map((m) => m.entry)).size);
    expect(locs.some((l) => l.includes("01_khh"))).toBe(false);
    expect(urls[0]!.alternates?.languages).toMatchObject({ zh: `${SITE_URL}/zh`, en: `${SITE_URL}/en` });
    expect(urls[1]!.alternates?.languages).toMatchObject({ zh: `${SITE_URL}/zh/books` });
  });
});
