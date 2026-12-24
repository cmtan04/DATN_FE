import { expect, test } from "@playwright/test";

const EMAIL = "khach@example.test";
const request = {
  id: 5,
  message: "Tôi đã sửa",
  status: "REJECTED",
  rejectReason: "Chưa nêu đã sửa gì" as string | null,
  createdAt: "2026-12-23T04:00:00.000Z",
  decidedAt: null,
};

for (const place of ["page", "dialog"] as const) {
  test(`a locked customer asks for unlocking with the keyboard only (${place})`, async ({ page }) => {
    let unlockRequest = request;
    let sent: unknown;
    let tooMany = false;
    await page.setViewportSize({ width: 375, height: 800 });
    await page.route("**/*", async (route) => {
      const call = route.request();
      if (!["xhr", "fetch"].includes(call.resourceType())) return route.continue();
      if (call.url().endsWith("/auth/unlock-requests")) {
        sent = call.postDataJSON();
        unlockRequest = { ...request, message: "Đã gỡ nội dung", status: "PENDING", rejectReason: null };
        return route.fulfill({ status: 201, json: unlockRequest });
      }
      if (call.url().endsWith("/auth/sign-in")) {
        if (tooMany) return route.fulfill({ status: 429, json: { message: "Vui lòng thử lại sau 1 phút." } });
        return route.fulfill({
          status: 401,
          json: {
            code: "AUTH_ACCOUNT_BLOCKED",
            message: "Tài khoản đã bị khóa",
            lock: { reason: "Đăng nội dung sai", lockedAt: "2026-12-23T03:00:00.000Z", unlockRequest },
          },
        });
      }
      return route.fulfill({ json: { data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } } });
    });

    await page.goto(place === "page" ? "/signin" : "/home");
    if (place === "dialog") {
      await page.evaluate(async () => {
        const path = "/src/shared/stores/authModal.store.ts";
        const { useAuthModalStore } = await import(/* @vite-ignore */ path);
        useAuthModalStore.getState().openAuthModal("signin");
      });
    }
    const email = page.getByLabel("Email", { exact: true });
    const password = page.getByLabel("Mật khẩu", { exact: true });
    await email.fill(EMAIL);
    await password.fill("MockTest1");
    await page.keyboard.press("Enter");

    const blocked = page.getByRole("region", { name: "Tài khoản bị khóa" });
    await expect(blocked).toBeFocused();
    await expect(blocked.getByText(/Đăng nội dung sai/)).toBeVisible();
    await expect(blocked.getByText(/Chưa nêu đã sửa gì/)).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0);
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/web-${place}.png` });

    await page.keyboard.press("Tab");
    await expect(blocked.getByLabel("Lời nhắn cho quản trị viên")).toBeFocused();
    await page.keyboard.type("Đã gỡ nội dung");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(blocked.getByText(/Đang chờ quản trị viên xử lý/)).toBeVisible();
    expect(sent).toEqual({ email: EMAIL, password: "MockTest1", message: "Đã gỡ nội dung" });
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain("MockTest1");
    expect(page.url()).not.toContain("MockTest1");

    tooMany = true;
    await blocked.getByRole("button", { name: "Kiểm tra lại" }).click();
    await expect(page.getByText("Vui lòng thử lại sau 1 phút.").first()).toBeVisible();
    await expect(blocked.getByText(/Đăng nội dung sai/)).toBeVisible();
    await expect(blocked.locator(".ant-btn-loading")).toHaveCount(0);

    await blocked.getByRole("button", { name: "Dùng tài khoản khác" }).click();
    await expect(email).toBeFocused();
    await expect(email).toHaveValue("");
    await expect(password).toHaveValue("");
  });
}
