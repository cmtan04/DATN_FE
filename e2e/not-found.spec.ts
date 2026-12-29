import { expect, test } from "@playwright/test";

for (const path of ["/khong-co-trang-nay", "/chat", "/profile/package"]) {
  test(`shows a way home on ${path}, without asking to sign in`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Về trang chủ" }).click();
    await expect(page).toHaveURL(/\/home$/);
  });
}

test("has no link to a chat that does not exist", async ({ page }) => {
  await page.goto("/support");
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vẫn cần hỗ trợ?" })).toBeVisible();
  await expect(page.locator('a[href$="/chat"]')).toHaveCount(0);
  await expect(page.getByText(/tin nhắn|chat trực tuyến/i)).toHaveCount(0);
});
