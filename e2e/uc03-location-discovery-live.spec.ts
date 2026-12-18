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

test("runs live full-stack UC-03.1 through UC-03.5 against real be-datn and MySQL", async ({
  page,
}) => {
  await page.goto(
    `/locations?region=north&serviceIds=${backend.services.wifiId},${backend.services.poolId}`,
  );

  await expect(page.getByText("Villa Hồ Tây Live")).toBeVisible();
  await expect(page.getByText("Loft Quận 1 Live")).toHaveCount(0);

  await page.getByText("Villa Hồ Tây Live").first().click();
  await expect(page).toHaveURL(
    new RegExp(`/locations/${backend.locations.hanoiId}$`),
  );

  await expect(
    page.getByRole("heading", { name: "Villa Hồ Tây Live" }),
  ).toBeVisible();
  await expect(page.getByText("4 phòng")).toBeVisible();
  await expect(page.getByText("E2E Host UC03")).toBeVisible();
  await expect(page.locator("video").first()).toBeVisible();

  const roomInput = page.locator("#location-booking-rooms");
  await roomInput.fill("2");
  await roomInput.blur();

  const rangeInputs = page.locator(".ant-picker-range input");
  await rangeInputs.first().click();
  const nextMonthCells = page
    .locator(".ant-picker-dropdown .ant-picker-panel")
    .nth(1)
    .locator("td.ant-picker-cell-in-view:not(.ant-picker-cell-disabled)");
  await nextMonthCells.nth(10).click();
  await nextMonthCells.nth(12).click();

  await page.getByRole("button", { name: "Kiểm tra số lượng trống" }).click();
  await expect(page.getByText("Số lượng còn trống: 4")).toBeVisible();
  await expect(page.getByText(/3[,.]600[,.]000/)).toBeVisible();
  await expect(page.getByText(/540[,.]000/)).toBeVisible();

  await page.goto(`/locations/${backend.locations.unavailableId}`);
  await expect(page.getByText("Địa điểm hiện không khả dụng")).toBeVisible();

  await page.goto(`/locations?region=north`);
  await page.getByRole("button", { name: "Thêm vào yêu thích" }).first().click();
  await expect(page).toHaveURL(/\/signin/);

  await page.getByPlaceholder("Email").fill(backend.customer.email);
  await page.getByPlaceholder("Mật khẩu").fill(backend.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/locations\?region=north/);
  await expect(
    page.getByRole("button", { name: "Tài khoản" }),
  ).toBeVisible();

  await page.goto("/user/favorites");
  await expect(page.getByText("Villa Đã Khóa Live")).toBeVisible();
  await expect(page.getByText("Hiện không khả dụng")).toBeVisible();

  await page.getByText("Villa Đã Khóa Live").click();
  await expect(
    page.getByText(/Địa điểm này hiện không khả dụng/i),
  ).toBeVisible();

  await page.getByRole("button", { name: "Bỏ yêu thích" }).first().click();
  await expect(
    page.getByRole("button", { name: "Khám phá địa điểm" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Khám phá địa điểm" }).click();
  await expect(page).toHaveURL(/\/locations/);
});
