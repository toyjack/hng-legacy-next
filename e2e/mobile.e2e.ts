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
