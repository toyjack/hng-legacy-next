import { expect, test, type Page } from "@playwright/test";

async function openSearch(page: Page, query: string, prefix = "") {
  await page.goto(prefix + "/search/" + encodeURIComponent(query), { waitUntil: "networkidle" });
  const trigger = page.locator('button[aria-haspopup="dialog"]').filter({ hasText: "S81" }).first();
  await trigger.scrollIntoViewIfNeeded();
  return { trigger, link: page.getByRole("dialog").getByRole("link") };
}

for (const query of ["学", "高功"]) {
  test(query + " keyboard activation, Escape and navigation", async ({ page }) => {
    const { trigger, link } = await openSearch(page, query);
    await trigger.focus();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Space");
    await expect(link).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(link).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/books\/dng$/);
  });

  for (const prefix of ["", "/zh", "/en"]) {
    test(query + " hover and localized navigation " + prefix, async ({ page }) => {
      const { trigger, link } = await openSearch(page, query, prefix);
      await trigger.hover();
      await link.hover();
      await page.mouse.move(1, 1);
      await expect(link).toBeHidden();
      await trigger.hover();
      await link.click();
      await expect(page).toHaveURL(prefix + "/books/dng");
    });
  }
}
