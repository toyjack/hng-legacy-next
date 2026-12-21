/**
 * End-to-end checks of a running deployment: the GUI flows, the legacy URLs,
 * the image redirect, the AI entry points and the API contracts that clients
 * depend on. Read-only; safe to run against preview and production.
 */
import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";

const KYO = encodeURIComponent("京");

test.describe("GUI", () => {
  test("search from the home page, then switch views", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("textbox").first().fill("京");
    await page.getByRole("textbox").first().press("Enter");
    await expect(page).toHaveURL(new RegExp(`/search/(${KYO}|京)$`));
    await expect(page.getByRole("heading", { level: 1, name: "京" })).toBeAttached();

    // glyph images link to CHISE, occurrence counts to the HNG card
    const glyph = page.locator('a[href^="http://www.chise.org/est/view/character/repi.hng-"]').first();
    await expect(glyph).toBeVisible();
    await expect(page.locator('a[href^="http://www.chise.org/est/view/hng-card/rep.id="]').first()).toBeVisible();
    // the image itself loads from R2
    const img = glyph.locator("img");
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);

    await page.getByRole("button", { name: "年代順" }).click();
    await expect(page).toHaveURL(/\?view=date$/);
    await expect(page.getByRole("button", { name: "年代順" })).toHaveAttribute("aria-pressed", "true");
  });

  test("legacy URL /search/{char} opens directly", async ({ page }) => {
    const res = await page.goto(`/search/${KYO}`);
    expect(res?.status()).toBe(200);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  });

  test("compare several characters", async ({ page }) => {
    await page.goto(`/search/${encodeURIComponent("京東")}`);
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "京" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "東" })).toBeVisible();
  });

  test("books list filter and a book's pages", async ({ page }) => {
    await page.goto("/books");
    const filter = page.getByRole("group").first();
    const cm = filter.getByRole("button", { name: /CM/ });
    await cm.click();
    await expect(page).toHaveURL(/\?type=CM$/);
    await cm.click();
    await expect(page).toHaveURL(/\/books$/);

    await page.goto("/books/kyu");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("瑜伽師地論");
    await page.getByRole("navigation", { name: "ページ" }).getByRole("link", { name: "2", exact: true }).click();
    await expect(page).toHaveURL(/\/books\/kyu\?page=2$/);
  });

  test("language switch keeps the page", async ({ page }) => {
    await page.goto(`/search/${KYO}`);
    // the select only acts once React has hydrated
    await page.waitForLoadState("networkidle");
    await page.getByRole("combobox").selectOption("en");
    await expect(page).toHaveURL(new RegExp(`/en/search/(${KYO}|京)$`));
    await expect(page.getByRole("button", { name: "By date" })).toBeVisible();
  });

  test("unknown paths get the localized 404", async ({ page }) => {
    const res = await page.goto("/no/such/page");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("textbox").first()).toBeVisible();
  });
});

test.describe("legacy URLs and images", () => {
  test("/image/{book}/{num} redirects to R2 and serves a PNG", async ({ request }) => {
    const res = await request.get("/image/kyu/0033", { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    const location = res.headers()["location"]!;
    expect(location).toBe("https://hng-img.kojisho.com/kyu/0033.png");
    const img = await request.get(location);
    expect(img.status()).toBe(200);
    expect(img.headers()["content-type"]).toBe("image/png");
  });

  test("01_khh is never exposed", async ({ request }) => {
    expect((await request.get("/image/01_khh/0001", { maxRedirects: 0 })).status()).toBe(404);
    expect((await request.get("/api/v3/books/01_khh")).status()).toBe(404);
    expect((await request.get("/books/01_khh.md")).status()).toBe(404);
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain("01_khh");
  });

  test("v2 keeps CORS and its 400", async ({ request }) => {
    const ok = await request.get(`/api/v2/search/character/${KYO}`);
    expect(ok.status()).toBe(200);
    expect(ok.headers()["access-control-allow-origin"]).toBe("*");
    const bad = await request.get("/api/v2/search/character/xyz");
    expect(bad.status()).toBe(400);
    expect(await bad.text()).toBe('{"status_code":"400"}');
    expect(bad.headers()["access-control-allow-origin"]).toBe("*");
  });

  test("v1 has no CORS header (booklist included, even behind a CDN)", async ({ request }) => {
    for (const path of ["/api/v1/booklist", `/api/v1/search/character/${KYO}`]) {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      expect(res.headers()["access-control-allow-origin"]).toBeUndefined();
    }
  });
});

test.describe("API and AI entry points", () => {
  test("v3 with license metadata", async ({ request }) => {
    const res = await request.get(`/api/v3/characters/${KYO}`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.meta).toMatchObject({ license: "CC-BY-SA-4.0" });
    expect(body.data.char).toBe("京");
  });

  test("Markdown views, llms.txt, sitemap, robots", async ({ request }) => {
    const md = await request.get(`/search/${KYO}.md`);
    expect(md.status()).toBe(200);
    expect(md.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
    expect(await md.text()).toContain("# 京 (U+4EAC)");

    const negotiated = await request.get(`/search/${KYO}`, { headers: { Accept: "text/markdown" } });
    expect(negotiated.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
    expect(negotiated.headers()["cache-control"]).toMatch(/^private/);

    expect((await request.get("/llms.txt")).status()).toBe(200);
    expect((await request.get("/llms-full.txt")).status()).toBe(200);
    expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
    expect(await (await request.get("/sitemap.xml")).text()).toContain(`/search/${KYO}</loc>`);
  });

  test("MCP answers a 2025-era client", async ({ request }) => {
    const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "Mcp-Protocol-Version": "2025-06-18" };
    const res = await request.post("/api/mcp", {
      headers,
      data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "hng_search_character", arguments: { char: "京" } } },
    });
    expect(res.status()).toBe(200);
    expect(res.headers()["access-control-allow-origin"]).toBe("*");
    const text = await res.text();
    // JSON or a single SSE message, depending on the transport's choice
    const json = JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data: "))!.slice(6));
    expect(json.result.structuredContent.char).toBe("京");
    expect(json.result.isError ?? false).toBe(false);
  });
});

test.describe("Dataset download", () => {
  test("the page lists the files; the manifest's checksums match what is served", async ({ page, request }) => {
    await page.goto("/data");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const manifest = await (await request.get("/data/index.json")).json();
    expect(manifest.license.name).toBe("CC BY-SA 4.0");
    for (const f of manifest.files) {
      await expect(page.locator(`a[href="/data/${f.name}"]`)).toBeVisible();
      // the small files are fetched whole and hashed; the large ones only by header
      const res = f.bytes < 100_000 ? await request.get(`/data/${f.name}`) : await request.head(`/data/${f.name}`);
      expect(res.status()).toBe(200);
      expect(res.headers()["access-control-allow-origin"]).toBe("*");
      if (f.name.endsWith(".csv")) expect(res.headers()["content-type"]).toContain("text/csv");
      if (f.bytes < 100_000) {
        expect(createHash("sha256").update(await res.body()).digest("hex")).toBe(f.sha256);
      }
    }
  });
});
