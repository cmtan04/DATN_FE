import { expect, test } from "@playwright/test";
import { startUc03Backend } from "./helpers/uc03-live-db";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires live be-datn server and disposable MySQL 3306 schema",
);
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(120_000);

let backend: Awaited<ReturnType<typeof startUc03Backend>>;

test.beforeAll(async () => {
  backend = await startUc03Backend();
});

test.afterAll(async () => {
  await backend?.close();
});

test("runs live full-stack UC-04.1, UC-04.3, and UC-04.5 against real be-datn and MySQL", async ({
  page,
}) => {
  // 1. Sign in as Customer
  await page.goto("/signin");
  await page.getByPlaceholder("Nhập email").fill(backend.customer.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(backend.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/home/);

  // 2. UC-04.1: Select 2-night range & create real booking
  await page.goto(`/locations/${backend.locations.hanoiId}`);
  const slotButtons = page.locator("button.availability-card__slot-row:not(:disabled)");
  await expect(slotButtons.nth(4)).toBeVisible();
  await slotButtons.nth(2).click();
  await slotButtons.nth(4).click();

  const summary = page.getByRole("complementary");
  const bookBtn = summary.getByRole("button", { name: "Đặt ngay" });
  await expect(bookBtn).toBeEnabled();

  const createRespPromise = page.waitForResponse(
    (r) => r.url().includes("/booking") && r.request().method() === "POST",
  );
  await bookBtn.click();
  const createResp = await createRespPromise;
  expect(createResp.status()).toBe(201);
  const createdBooking = (await createResp.json()) as {
    bookingCode: string;
    totalAmount: number;
    depositAmount: number;
    holdExpiresAt: string;
  };
  expect(createdBooking.bookingCode).toBeTruthy();
  expect(createdBooking.holdExpiresAt).toBeTruthy();

  await expect(page).toHaveURL(new RegExp(`/locations/${backend.locations.hanoiId}/booking`));
  await expect(page.getByText(createdBooking.bookingCode)).toBeVisible();
  await expect(page.getByText("Hạn giữ chỗ")).toBeVisible();

  // 3. UC-04.5: Verify booking appears in /user/bookings under status=0 ("Mới tạo")
  await page.goto("/user/bookings");
  await expect(page.getByText(createdBooking.bookingCode)).toBeVisible();
  await expect(page.getByRole("button", { name: "Thanh toán tiếp" })).toBeVisible();

  // The filter says how many bookings it lists
  const newFilter = page.locator(".bookings-toolbar__tag").filter({ hasText: "Mới tạo" });
  await expect(newFilter.getByTitle("1")).toBeVisible();

  // Filter status=0 ("Mới tạo")
  const filterRespPromise = page.waitForResponse(
    (r) => r.url().includes("/booking/me") && r.url().includes("status=0"),
  );
  await newFilter.click();
  expect((await filterRespPromise).status()).toBe(200);
  await expect(page.getByText(createdBooking.bookingCode)).toBeVisible();

  // 4. UC-04.3: Cancel unpaid booking without bank fields
  const card = page.locator(".booking-card").filter({ hasText: createdBooking.bookingCode });
  await card.getByRole("button", { name: "Hủy đặt phòng" }).click();
  await expect(page.getByText("Chưa thanh toán (hủy không mất phí)")).toBeVisible();
  await expect(page.getByLabel("Tên ngân hàng")).toHaveCount(0);

  const cancelRespPromise = page.waitForResponse(
    (r) => r.url().includes("/transactions/cancel-booking") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();
  const cancelResp = await cancelRespPromise;
  expect(cancelResp.status()).toBe(201);
  const cancelData = (await cancelResp.json()) as {
    bookingStatus: number;
    refundRequestId: number | null;
  };
  expect(cancelData.bookingStatus).toBe(3);
  expect(cancelData.refundRequestId).toBeNull();
});
