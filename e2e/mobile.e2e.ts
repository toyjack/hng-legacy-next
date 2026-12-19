import { expect, test } from "@playwright/test";

test("mobile: nav is behind the menu button, search stays", async ({ page }) => {
  await page.goto(`/search/${encodeURIComponent("京")}`);
  await expect(page.getByRole("searchbox").or(page.getByRole("textbox")).first()).toBeVisible();
  const books = page.getByRole("link", { name: "文献一覧" });
  await expect(books).toBeHidden();
  await page.getByRole("button", { name: "メニュー" }).click();
  await expect(books).toBeVisible();
  await books.click();
  await expect(page).toHaveURL(/\/books$/);
});

for (const query of ["学", "高功"]) {
  test(query + " touch preview, dismissal and navigation", async ({ page }) => {
    await page.goto("/search/" + encodeURIComponent(query), { waitUntil: "networkidle" });
    const trigger = page.locator('button[aria-haspopup="dialog"]').filter({ hasText: "S81" }).first();
    const link = page.getByRole("dialog").getByRole("link");
    await trigger.tap();
    await expect(link).toBeVisible();
    await trigger.tap();
    await expect(link).toBeHidden();
    await trigger.tap();
    await expect(link).toBeVisible();
    await page.touchscreen.tap(2, 2);
    await expect(link).toBeHidden();
    await trigger.tap();
    await link.tap();
    await expect(page).toHaveURL(/\/books\/dng$/);
  });
}
