import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires built be-datn and local MySQL 3306",
);
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(90_000);

interface ReadyMsg {
  type: "ready";
  owner: { id: number; email: string };
  customer: { id: number; email: string };
  password: string;
  codes: Record<"soon" | "later" | "stuck" | "rejected" | "noShow" | "late", string>;
  locationId: number;
}
type Msg = ReadyMsg | { type: "cleaned" } | { type: "failed"; phase: string; code?: string };

const baseUrl = process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089";
const beRoot = resolve(process.env.UC07_BE_WORKTREE || resolve(process.cwd(), "../be-datn"));

function waitMsg<T extends Msg["type"]>(child: ChildProcess, type: T, timeout = 60_000) {
  return new Promise<Extract<Msg, { type: T }>>((res, rej) => {
    const timer = setTimeout(() => done(new Error("IPC timeout: " + type)), timeout);
    const onMsg = (m: Msg) => {
      if (m.type === "failed") done(new Error(m.phase + " " + (m.code || "")));
      else if (m.type === type) done(undefined, m as Extract<Msg, { type: T }>);
    };
    const onExit = (code: number | null) => done(new Error("Fixture exited: " + code));
    const done = (err?: Error, val?: Extract<Msg, { type: T }>) => {
      clearTimeout(timer);
      child.off("message", onMsg);
      child.off("exit", onExit);
      if (err) rej(err);
      else if (val) res(val);
    };
    child.on("message", onMsg);
    child.once("exit", onExit);
  });
}

// One backend on one port serves every test of this file.
test.describe.configure({ mode: "serial" });

let child: ChildProcess;
let fixture: ReadyMsg;

test.beforeAll(async () => {
  child = fork(
    fileURLToPath(new URL("./helpers/uc07-live-backend.cjs", import.meta.url)),
    [],
    {
      cwd: beRoot,
      env: { ...process.env, VITE_API_BASE_URL: baseUrl },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    },
  );
  fixture = await waitMsg(child, "ready");
});

test.afterAll(async () => {
  if (!child) return;
  const cleaned = waitMsg(child, "cleaned", 20_000);
  const exited = once(child, "exit");
  child.send("stop");
  await cleaned;
  await exited;
});

const signIn = async (page: Page, account: { email: string }) => {
  await page.goto("/signin");
  await page.getByPlaceholder("Nhập email").fill(account.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(fixture.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/home/);
};

const openNotice = async (page: Page, title: string) => {
  await page.getByRole("button", { name: "Thông báo", exact: true }).click();
  await page
    .getByRole("list", { name: "Danh sách thông báo" })
    .getByRole("button", { name: new RegExp(title) })
    .first()
    .click();
};

const cardOf = (page: Page, bookingCode: string) =>
  page.locator(".booking-card", { hasText: bookingCode });

const fillAccount = async (page: Page) => {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Ngân hàng").click();
  await page.keyboard.type("vietcom");
  await page.keyboard.press("Enter");
  await dialog.getByLabel("Số tài khoản").fill("0123 456 789");
  await dialog.getByLabel("Tên chủ tài khoản").fill("nguyen van a");
};

test("cancels with a listed bank and repairs a stuck refund", async ({ page }) => {
  await signIn(page, fixture.customer);
  await page.goto("/user/bookings");

  const stuck = cardOf(page, fixture.codes.stuck);
  await expect(stuck.getByText("Số tài khoản không tồn tại")).toBeVisible();
  await stuck.getByRole("button", { name: "Cập nhật tài khoản" }).click();
  await fillAccount(page);
  const updated = page.waitForResponse((r) => r.url().endsWith("/transactions/refund-account"));
  await page.getByRole("button", { name: "Gửi tài khoản" }).click();
  expect((await updated).status()).toBe(200);
  await expect(stuck.getByRole("button", { name: "Cập nhật tài khoản" })).toHaveCount(0);
  await stuck.getByRole("button", { name: /Chi tiết/ }).click();
  await expect(page.getByText("Chờ duyệt hoàn tiền")).toBeVisible();
  await expect(page.getByText("Quản trị viên đã hủy đơn này")).toBeVisible();
  await expect(page.getByText("Phòng gặp sự cố")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Đóng", exact: true }).click();

  const later = cardOf(page, fixture.codes.later);
  await later.getByRole("button", { name: "Hủy đặt phòng" }).click();
  await fillAccount(page);
  const cancelled = page.waitForResponse((r) => r.url().endsWith("/transactions/cancel-booking"));
  await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();
  const response = await cancelled;
  expect(response.ok()).toBe(true);
  expect(response.request().postDataJSON()).toMatchObject({
    bankBin: "970436",
    accountNumber: "0123456789",
    accountHolder: "NGUYEN VAN A",
  });
  await expect(later.getByText("Đã hủy", { exact: true })).toBeVisible();

  const rejected = cardOf(page, fixture.codes.rejected);
  await expect(rejected.getByText("Đơn đã được hoàn trước đó")).toBeVisible();
  await expect(rejected.getByRole("link", { name: /Zalo/ })).toHaveAttribute(
    "href",
    "https://zalo.me/0900000000",
  );

  await page.goto("/home");
  await openNotice(page, "Đặt phòng đã bị hủy");
  await expect(page).toHaveURL(new RegExp(`/user/bookings\\?search=${fixture.codes.later}$`));
  await expect(page.locator(".booking-card")).toHaveCount(1);
  await expect(later).toBeVisible();
});

test("does not call a late cancellation a successful payment", async ({ page }) => {
  const result = `/checkout/success?bookingCode=${fixture.codes.late}`;
  await signIn(page, fixture.customer);
  await page.goto(result);
  await expect(page.getByText("Thanh toán cọc thành công!")).toBeVisible();

  await page.goto("/user/bookings");
  await cardOf(page, fixture.codes.late).getByRole("button", { name: "Hủy đặt phòng" }).click();
  const answer = page.waitForResponse((r) => r.url().endsWith("/transactions/cancel-booking"));
  await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();
  // The deposit is kept, so the payment stays PAID (1) on a cancelled booking (3).
  expect(await (await answer).json()).toMatchObject({ bookingStatus: 3, paymentStatus: 1 });

  for (const path of [result, `/payment/qr-code?bookingCode=${fixture.codes.late}`]) {
    await page.goto(path);
    await expect(page.getByText("Đơn đặt phòng đã bị hủy")).toBeVisible();
    await expect(page.getByText(/thành công/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Xem vé QR/ })).toHaveCount(0);
  }
});

test("answers a no-show report from the filtered list", async ({ page }) => {
  await signIn(page, fixture.customer);
  await page.goto("/user/bookings?status=6");
  await expect(page.locator(".booking-card")).toHaveCount(1);
  const card = cardOf(page, fixture.codes.noShow);
  await card.getByRole("button", { name: "Tôi đã đến" }).click();
  await page.getByLabel("Mô tả việc bạn đã đến").fill("Tôi đến lúc 14:00");
  await page.getByRole("button", { name: "Gửi phản hồi" }).click();
  await expect(card.getByText("Báo không đến: Đang xem xét")).toBeVisible();
  await expect(card.getByRole("button", { name: "Tôi đã đến" })).toHaveCount(0);
});

test("opens the host's number on the ticket near check-in", async ({ page }) => {
  await signIn(page, fixture.customer);
  await page.goto("/user/bookings");
  await cardOf(page, fixture.codes.soon).getByRole("button", { name: /Xem vé QR/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("E2E owner")).toBeVisible();
  await expect(dialog.getByRole("link", { name: "0901234567" })).toBeVisible();
});

test("keeps a waiting question private until the host answers", async ({ page, request }) => {
  const url = `/locations/${fixture.locationId}`;
  const section = page.locator("#questions");
  await signIn(page, fixture.customer);
  await page.goto(url);
  await expect(page.locator('main a[href^="tel:"]')).toHaveCount(0);

  const input = section.getByLabel("Câu hỏi của bạn");
  await input.fill("Gọi tôi số 0912345678 nhé");
  const refused = page.waitForResponse(
    (r) => r.url().endsWith("/location-questions") && r.request().method() === "POST",
  );
  await section.getByRole("button", { name: "Gửi câu hỏi" }).click();
  expect((await refused).status()).toBe(400);
  await expect(input).toHaveValue("Gọi tôi số 0912345678 nhé");

  await input.fill("Phòng có bếp không?");
  await section.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(section.getByText("Chờ chủ phòng trả lời")).toBeVisible();

  const read = () =>
    request.get(`${baseUrl}/location-questions/location/${fixture.locationId}`);
  expect(((await (await read()).json()) as { data: unknown[] }).data).toEqual([]);

  const signedIn = await request.post(`${baseUrl}/auth/sign-in`, {
    data: { email: fixture.owner.email, password: fixture.password, audience: "cms" },
  });
  const { accessToken } = (await signedIn.json()) as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  const asked = await request.get(`${baseUrl}/owner/questions`, { headers });
  const [{ id }] = ((await asked.json()) as { data: { id: number }[] }).data;
  const answered = await request.patch(`${baseUrl}/owner/questions/${id}/answer`, {
    headers,
    data: { answer: "Có, bếp đủ dụng cụ." },
  });
  expect(answered.ok()).toBe(true);

  // The place is open already: the answer still has to appear.
  await openNotice(page, "Câu hỏi đã được trả lời");
  await expect(page).toHaveURL(new RegExp(`${url}#questions$`));
  await expect(section.getByText("Có, bếp đủ dụng cụ.")).toBeVisible();
});

test("hides a disabled location type in the filter", async ({ page }) => {
  const types = page.waitForResponse((r) => r.url().endsWith("/locations/location-types"));
  await page.goto("/locations");
  expect(await (await types).text()).toContain("UC07 Đã tắt");
  await expect(page.getByText("UC07 FE Villa").first()).toBeVisible();
  await page
    .locator(".location-filter__section", { hasText: "Loại hình chỗ ở" })
    .getByRole("combobox")
    .click();
  await expect(page.locator(".ant-select-item-option", { hasText: "Villa" })).toBeVisible();
  await expect(page.locator(".ant-select-item-option", { hasText: "Đã tắt" })).toHaveCount(0);
});
