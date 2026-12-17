import { execFileSync } from "node:child_process";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const HELPER_PATH = path.resolve(
  CURRENT_DIR,
  "../../be-datn/test/live-db-helper.cjs",
);

function dbHelper(...args: string[]): string {
  return execFileSync("node", [HELPER_PATH, ...args], {
    encoding: "utf8",
  }).trim();
}

test.describe("fe-datn UC-01 Live Full-Stack E2E (BE + MySQL)", () => {
  test.skip(
    process.env.LIVE_E2E !== "1",
    "Set LIVE_E2E=1 with live be-datn server running on VITE_API_BASE_URL",
  );
  test.setTimeout(90_000);

  const ts = Date.now();
  const prefix = `e2e-uc01-fe-${ts}-`;
  const adminEmail = `${prefix}admin@example.com`;
  const custEmail = `${prefix}cust@example.com`;
  const guestOwnerEmail = `${prefix}owner@example.com`;
  const initPass = "Secret123";
  const changedPass = "NewSecret234";
  const resetPass = "ResetPass345";

  test.beforeAll(() => {
    dbHelper("seed-user", adminEmail, initPass, "0", "1");
  });

  test.afterAll(() => {
    dbHelper("cleanup", prefix);
  });

  test("executes UC-01.6 -> UC-01.1 (Admin block + Customer sign-in) -> UC-01.4 -> UC-01.3 -> UC-01.7 Path A -> UC-01.2 -> UC-01.5 -> UC-01.7 Path B", async ({
    page,
  }) => {
    // 1. UC-01.6: Sign up customer -> live BE creates unverified user & writes REG OTP in MySQL
    await page.goto("/signup");
    await page.getByLabel("Họ tên").fill("Tran Live FE");
    await page.getByLabel("Email").fill(custEmail);
    await page.getByLabel("Số điện thoại").fill("0912345678");
    await page.getByLabel("Mật khẩu", { exact: true }).fill(initPass);
    await page.getByLabel("Xác nhận mật khẩu").fill(initPass);
    await page.getByRole("checkbox").check();

    const signUpWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/sign-up") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
    expect((await signUpWait).status()).toBe(201);

    const regOtp = dbHelper("get-otp", custEmail, "REG");
    expect(regOtp).toMatch(/^\d{6}$/);

    for (let i = 0; i < 6; i += 1) {
      await page.locator(".ant-otp-input").nth(i).fill(regOtp[i]);
    }
    const verifyRegWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/verify-email") &&
        r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Xác thực email" }).click();
    expect((await verifyRegWait).status()).toBe(200);
    await expect(page).toHaveURL(/\/signin/);

    // 2. UC-01.1: Live BE blocks Admin login under audience='client', then permits Customer login
    await page.getByLabel("Email").fill(adminEmail);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(initPass);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.locator(".ant-alert")).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("accessToken")),
    ).toBeNull();

    await page.getByLabel("Email").fill(custEmail);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(initPass);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByRole("button", { name: "Tài khoản" })).toBeVisible();

    // 3. UC-01.4: Edit profile & verify persisted in MySQL
    await page.goto("/user/profile");
    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(page.getByLabel("Email")).toBeDisabled();
    await page.getByLabel("Họ và tên").fill("Tran Live Updated");
    await page.getByLabel("Số điện thoại").fill("0987654321");

    const patchWait = page.waitForResponse(
      (r) => r.url().includes("/users/me") && r.request().method() === "PATCH",
    );
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    expect((await patchWait).status()).toBe(200);

    const updatedDbUser = JSON.parse(dbHelper("get-user", custEmail)) as {
      fullName: string;
      phoneNumber: string;
    };
    expect(updatedDbUser.fullName).toBe("Tran Live Updated");
    expect(updatedDbUser.phoneNumber).toBe("0987654321");

    // 4. UC-01.3: Change password live
    await page.getByText("Đổi mật khẩu").click();
    await page.getByLabel("Mật khẩu hiện tại").fill(initPass);
    await page.getByLabel("Mật khẩu mới", { exact: true }).fill(changedPass);
    await page.getByLabel("Xác nhận mật khẩu mới").fill(changedPass);
    const changePwWait = page.waitForResponse(
      (r) =>
        r.url().includes("/users/me/change-password") &&
        r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Cập nhật mật khẩu" }).click();
    expect((await changePwWait).status()).toBe(200);

    // 5. UC-01.7 Path A: Customer Owner upgrade with real OWN OTP in MySQL
    await page.goto("/user/profile#owner-upgrade");
    const sendOwnAWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/send") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Gửi mã OTP" }).click();
    expect((await sendOwnAWait).status()).toBe(200);

    const ownOtpA = dbHelper("get-otp", custEmail, "OWN");
    await page.getByPlaceholder("Nhập 6 số OTP").fill(ownOtpA);
    const verifyOwnAWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/verify") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Xác thực OTP" }).click();
    expect((await verifyOwnAWait).status()).toBe(200);

    await page.getByLabel("Tên cơ sở kinh doanh").fill("Live FE Villa");
    await page.getByLabel("Địa chỉ kinh doanh").fill("10 Bach Dang, Da Nang");
    await page
      .getByLabel("URL giấy tờ định danh (tùy chọn)")
      .fill("https://cdn.example.com/fe-id.png");
    const ownerReqWait = page.waitForResponse(
      (r) =>
        r.url().includes("/users/me/owner-request") &&
        r.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Gửi hồ sơ nâng cấp Chủ nhà" })
      .click();
    expect((await ownerReqWait).status()).toBe(201);
    await expect(page.getByText("Đang chờ duyệt", { exact: true })).toBeVisible();

    const upgradedDbUser = JSON.parse(dbHelper("get-user", custEmail)) as {
      ownerRequestStatus: number;
    };
    expect(upgradedDbUser.ownerRequestStatus).toBe(1);

    // 6. UC-01.2: Logout clears session & blacklists live JWT
    await page.getByRole("button", { name: "Tài khoản" }).click();
    const logoutWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/logout") && r.request().method() === "POST",
    );
    await page.getByText("Đăng xuất").click();
    expect((await logoutWait).status()).toBe(200);
    await expect(page).toHaveURL(/\/home/);
    expect(
      await page.evaluate(() => localStorage.getItem("accessToken")),
    ).toBeNull();

    // 7. UC-01.5: Forgot password (RESET OTP) -> Reset password -> Sign-In with new password
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(custEmail);
    const sendResetWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/send") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Gửi OTP" }).click();
    expect((await sendResetWait).status()).toBe(200);

    const resetOtp = dbHelper("get-otp", custEmail, "RESET");
    for (let i = 0; i < 6; i += 1) {
      await page.locator(".ant-otp-input").nth(i).fill(resetOtp[i]);
    }
    const verifyResetWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/verify") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Xác thực OTP" }).click();
    expect((await verifyResetWait).status()).toBe(200);

    await page
      .getByLabel("Mật khẩu mới", { exact: true })
      .fill(resetPass);
    await page.getByLabel("Xác nhận mật khẩu").fill(resetPass);
    const resetPwWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/reset-password") &&
        r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
    expect((await resetPwWait).status()).toBe(200);
    await expect(page).toHaveURL(/\/signin/);

    await page.getByLabel("Email").fill(custEmail);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(resetPass);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page).toHaveURL(/\/home/);

    // Log out again before guest Owner Sign-Up
    await page.getByRole("button", { name: "Tài khoản" }).click();
    await page.getByText("Đăng xuất").click();
    await expect(page).toHaveURL(/\/home/);

    // 8. UC-01.7 Path B: Guest direct Owner registration
    await page.goto("/register-owner");
    await page.getByLabel("Họ tên").fill("Le Live Host");
    await page.getByLabel("Email").fill(guestOwnerEmail);
    const sendOwnBWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/send") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Gửi mã OTP" }).click();
    expect((await sendOwnBWait).status()).toBe(200);

    const ownOtpB = dbHelper("get-otp", guestOwnerEmail, "OWN");
    await page.getByPlaceholder("Nhập 6 số OTP").fill(ownOtpB);
    const verifyOwnBWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/verify") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Xác thực OTP" }).click();
    expect((await verifyOwnBWait).status()).toBe(200);

    await page.getByLabel("Số điện thoại").fill("0912345678");
    await page.getByLabel("Mật khẩu", { exact: true }).fill(initPass);
    await page.getByLabel("Xác nhận mật khẩu").fill(initPass);
    await page.getByLabel("Tên cơ sở kinh doanh").fill("Host Live Villa");
    await page.getByLabel("Địa chỉ kinh doanh").fill("01 Le Loi, Hue");
    const ownerRegWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/owner-register") &&
        r.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Hoàn tất đăng ký chủ nhà" })
      .click();
    expect((await ownerRegWait).status()).toBe(201);
    await expect(
      page.getByText("Hồ sơ Chủ nhà đang chờ duyệt"),
    ).toBeVisible();
  });
});
