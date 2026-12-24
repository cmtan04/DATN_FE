import { expect, test, type Page } from "@playwright/test";

const mockCustomer = {
  id: 101,
  email: "e2e-customer@stayhub.vn",
  userRole: 2,
  isEmailVerified: true,
  profile: {
    fullName: "Khách Hàng E2E",
    phoneNumber: "0912345678",
    avatarUrl: "",
  },
};

const hanoiStudio = {
  id: 101,
  name: "Studio Hồ Tây",
  description: "Studio thoáng sáng gần hồ Tây",
  price: 900000,
  hourlyPrice: 200000,
  nightlyPrice: 900000,
  minHours: 2,
  bufferMinutes: 30,
  priceUnit: "VND",
  area: 48,
  maxGuestCount: 4,
  quantity: 4,
  averageRating: 4.9,
  isFavourite: false,
  isActive: true,
  isLocked: false,
  createdAt: "2026-12-10T00:00:00.000Z",
  owner: {
    id: 50,
    fullName: "Nguyễn Chủ Nhà",
    phoneNumber: "0909888777",
    avatarUrl: "/uploads/owners/host-50.jpg",
  },
  address: {
    id: 1,
    fullAddress: "12 Xuân Diệu, Tây Hồ, Hà Nội",
    province: "Hà Nội",
    district: "Tây Hồ",
    lat: 21.06,
    lng: 105.82,
  },
  type: { id: 1, name: "Studio", code: "STUDIO", typeUnit: "phòng" },
  thumbnailMedia: { id: 1, type: "IMAGE", url: "/uploads/locations/ht-1.jpg" },
  media: [
    { id: 1, type: "IMAGE", url: "/uploads/locations/ht-1.jpg", displayOrder: 0 },
    { id: 2, type: "VIDEO", url: "/uploads/locations/ht-tour.mp4", displayOrder: 1 },
  ],
  services: [
    { id: 1, name: "Wi-Fi tốc độ cao", isFree: true, isActive: true },
    { id: 2, name: "Hồ bơi", isFree: true, isActive: true },
  ],
};

const saigonLoft = {
  ...hanoiStudio,
  id: 102,
  name: "Loft Quận 1",
  price: 1200000,
  nightlyPrice: 1200000,
  address: {
    id: 2,
    fullAddress: "88 Lê Lợi, Quận 1, TP.HCM",
    province: "TP.HCM",
    district: "Quận 1",
    lat: 10.774,
    lng: 106.701,
  },
  services: [{ id: 1, name: "Wi-Fi tốc độ cao", isFree: true, isActive: true }],
};

const pausedFav = {
  ...hanoiStudio,
  id: 103,
  name: "Căn Hộ Đã Tạm Ngừng",
  isFavourite: true,
  isActive: false,
  isLocked: true,
};

async function installUc03Mocks(
  page: Page,
  options: { emptyFavorites?: boolean; failFavoritesOnce?: boolean } = {},
) {
  let authed = false;
  let activeFavState = false;
  let pausedStillFav = !options.emptyFavorites;
  let favListCalls = 0;

  await page.route("**/auth/sign-in", async (route) => {
    authed = true;
    await route.fulfill({
      json: {
        accessToken: "mock-access-token",
        refreshToken: "mock-refresh-token",
        user: mockCustomer,
      },
    });
  });

  await page.route("**/auth/logout", async (route) => {
    authed = false;
    await route.fulfill({ json: { message: "ok" } });
  });

  await page.route("**/users/me", async (route) => {
    if (!authed) {
      return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
    }
    await route.fulfill({ json: mockCustomer });
  });

  await page.route("**/notifications/**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });

  await page.route("**/locations/location-types", async (route) => {
    await route.fulfill({
      json: [
        { id: 1, name: "Studio", code: "STUDIO", typeUnit: "phòng" },
        { id: 2, name: "Villa", code: "VILLA", typeUnit: "căn" },
      ],
    });
  });

  await page.route("**/services", async (route) => {
    await route.fulfill({
      json: [
        { id: 1, name: "Wi-Fi tốc độ cao", isActive: true },
        { id: 2, name: "Hồ bơi", isActive: true },
        { id: 3, name: "Dịch vụ ẩn", isActive: false },
      ],
    });
  });

  await page.route("**/booking/available-rooms**", async (route) => {
    const reqUrl = new URL(route.request().url());
    const bookingType = reqUrl.searchParams.get("bookingType") || "NIGHTLY";
    const roomCount = Number(reqUrl.searchParams.get("roomCount") || "1");
    if (bookingType === "HOURLY") {
      return route.fulfill({
        json: {
          availableRooms: 0,
          bookingType: "HOURLY",
          unitPrice: 200000,
          durationUnits: 2,
          roomCount,
          estimatedTotal: 400000 * roomCount,
          depositAmount: 60000 * roomCount,
        },
      });
    }
    const unitPrice = 900000;
    const durationUnits = 2;
    const estimatedTotal = unitPrice * durationUnits * roomCount;
    await route.fulfill({
      json: {
        availableRooms: 4,
        bookingType: "NIGHTLY",
        unitPrice,
        durationUnits,
        roomCount,
        estimatedTotal,
        depositAmount: Math.round(estimatedTotal * 0.15),
      },
    });
  });

  await page.route("**/booking/available-rooms/preview**", (route) => {
    const { searchParams } = new URL(route.request().url());
    const count = Number(searchParams.get("count"));
    return route.fulfill({ json: { availableRooms: Array(count).fill(searchParams.get("bookingType") === "HOURLY" ? 0 : 4) } });
  });
  await page.route("**/locations/*/toggle-favourite", async (route) => {
    const reqUrl = new URL(route.request().url());
    const segments = reqUrl.pathname.split("/");
    const id = Number(segments[segments.length - 2]);
    if (id === 103) {
      pausedStillFav = !pausedStillFav;
      return route.fulfill({ json: { isFavourite: pausedStillFav } });
    }
    activeFavState = !activeFavState;
    await route.fulfill({ json: { isFavourite: activeFavState } });
  });

  await page.route("**/locations/*/related", async (route) => {
    await route.fulfill({
      json: { data: [saigonLoft], meta: { page: 1, limit: 4, total: 1, totalPages: 1 } },
    });
  });

  await page.route("**/location-reviews/**", async (route) => {
    await route.fulfill({
      json: { items: [], total: 0, page: 1, limit: 10, averageRating: 4.9 },
    });
  });

  await page.route("**/locations/*", async (route) => {
    const req = route.request();
    if (req.resourceType() !== "xhr" && req.resourceType() !== "fetch") {
      return route.continue();
    }
    const reqUrl = new URL(req.url());
    if (reqUrl.pathname === "/locations/999") {
      return route.fulfill({ status: 404, json: { message: "Location not found" } });
    }
    if (reqUrl.pathname === "/locations/101") {
      return route.fulfill({
        json: { ...hanoiStudio, isFavourite: authed ? activeFavState : false },
      });
    }
    return route.fallback();
  });

  await page.route("**/locations?**", async (route) => {
    const req = route.request();
    if (req.resourceType() !== "xhr" && req.resourceType() !== "fetch") {
      return route.continue();
    }
    const reqUrl = new URL(req.url());
    const isFav = reqUrl.searchParams.get("isFavourite") === "true";
    if (isFav) {
      favListCalls += 1;
      if (options.failFavoritesOnce && favListCalls <= 4) {
        return route.fulfill({ status: 500, json: { message: "Lỗi máy chủ" } });
      }
      const list: Array<typeof hanoiStudio> = [];
      if (pausedStillFav) {
        list.push(pausedFav);
      }
      if (activeFavState && !options.emptyFavorites) {
        list.unshift({ ...hanoiStudio, isFavourite: true });
      }
      return route.fulfill({
        json: {
          data: list,
          meta: { page: 1, limit: 10, total: list.length, totalPages: 1 },
        },
      });
    }

    const lat = Number(reqUrl.searchParams.get("lat"));
    const serviceIds = reqUrl.searchParams.get("serviceIds") ?? "";
    const keyword = (reqUrl.searchParams.get("keyword") ?? "").toLowerCase();

    let rows = [
      { ...hanoiStudio, isFavourite: authed ? activeFavState : false },
      saigonLoft,
    ];
    if (Number.isFinite(lat) && lat > 18) {
      rows = rows.filter((item) => item.id === 101);
    }
    if (serviceIds.includes("2")) {
      rows = rows.filter((item) => item.id === 101);
    }
    if (keyword) {
      rows = rows.filter((item) => item.name.toLowerCase().includes(keyword));
    }

    await route.fulfill({
      json: {
        data: rows,
        meta: { page: 1, limit: 6, total: rows.length, totalPages: 1 },
      },
    });
  });

  await page.route("**/locations", async (route) => {
    const req = route.request();
    if (req.resourceType() !== "xhr" && req.resourceType() !== "fetch") {
      return route.continue();
    }
    await route.fulfill({
      json: {
        data: [{ ...hanoiStudio, isFavourite: authed ? activeFavState : false }, saigonLoft],
        meta: { page: 1, limit: 6, total: 2, totalPages: 1 },
      },
    });
  });

  return {
    setAuthed: (next: boolean) => {
      authed = next;
    },
  };
}

test("UC-03.1: filters by region and amenities, switches grid and map, and applies filters from responsive drawers", async ({
  page,
  context,
}) => {
  await installUc03Mocks(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/locations?region=north&serviceIds=1,2");
  await expect(page.getByText("Studio Hồ Tây")).toBeVisible();
  await expect(page.getByText("Loft Quận 1")).toHaveCount(0);

  await expect(page.getByRole("checkbox", { name: "Wi-Fi tốc độ cao" })).toBeHidden();
  await page.getByText("Bộ lọc nâng cao", { exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Wi-Fi tốc độ cao" })).toBeChecked();
  await page.getByText("Bộ lọc nâng cao", { exact: true }).click();

  await expect(page.getByRole("button", { name: "Chia đôi" })).toHaveCount(0);
  await page.getByRole("button", { name: "Xem trong bản đồ" }).click();
  await expect(page.getByText("Studio Hồ Tây")).toBeHidden();
  await expect(page.getByRole("button", { name: "Xem dạng lưới" })).toBeVisible();
  await page.getByRole("button", { name: "Xem dạng lưới" }).click();
  await expect(page.getByText("Studio Hồ Tây")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: /Bộ lọc/i }).click();
  await expect(page.getByText("Bộ lọc & Sắp xếp")).toBeVisible();
  await page.getByRole("button", { name: /Áp dụng/i }).click();
  await expect(page.getByText("Bộ lọc & Sắp xếp")).toBeHidden();

  await page.setViewportSize({ width: 1280, height: 800 });
  const mapPage = await context.newPage();
  await mapPage.addInitScript(() => {
    Geolocation.prototype.getCurrentPosition = (
      _ok: PositionCallback,
      err?: PositionErrorCallback | null,
    ) => {
      err?.({ code: 1, message: "Permission denied", PERMISSION_DENIED: 1 } as GeolocationPositionError);
    };
  });
  await installUc03Mocks(mapPage);
  await mapPage.goto("/map");
  await expect(
    mapPage.getByText(/Trình duyệt đã chặn quyền truy cập vị trí/i),
  ).toBeVisible();
  await expect(mapPage.getByLabel("Từ khóa")).toBeHidden();
  await mapPage.getByRole("button", { name: "Bộ lọc", exact: true }).click();
  await mapPage.getByLabel("Từ khóa").fill("Loft");
  const filteredRequest = mapPage.waitForRequest((request) =>
    new URL(request.url()).searchParams.get("keyword") === "Loft",
  );
  await mapPage.getByRole("button", { name: "Áp dụng" }).click();
  await filteredRequest;
  await expect(mapPage.getByText("Bộ lọc & Sắp xếp")).toBeHidden();
  await mapPage.close();
});

test("UC-03.2 & UC-03.3: renders uppercase video/owner/quantity/404, hourly & nightly roomCount availability + 15% deposit", async ({
  page,
  context,
}) => {
  await installUc03Mocks(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  await page.goto("/locations/101");
  await expect(page.getByRole("heading", { name: "Studio Hồ Tây" })).toBeVisible();
  await expect(page.getByText("4 phòng", { exact: true })).toBeVisible();
  await expect(page.getByText("Chủ sở hữu")).toBeVisible();
  await expect(page.getByText("Nguyễn Chủ Nhà")).toBeVisible();
  await expect(page.locator("video").first()).toBeVisible();

  await page.getByRole("button", { name: "Chia sẻ địa điểm" }).click();
  await expect(page.getByText("Đã sao chép liên kết địa điểm!")).toBeVisible();

  const roomInput = page.getByLabel("Số lượng phòng muốn đặt");
  await roomInput.fill("2");
  await roomInput.blur();

  const slotButtons = page.locator("button.availability-card__slot-row:not(:disabled)");
  await expect(slotButtons.nth(4)).toBeVisible();
  // Browsing months must not paint a day the guest did not pick
  await page.getByRole("button", { name: "Tháng sau" }).click();
  const monthAnchor = page.locator(
    ".ant-picker-cell-selected .availability-card__cal-cell",
  );
  await expect(monthAnchor).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(monthAnchor).toHaveCSS("color", "rgb(9, 9, 11)");
  await page.getByRole("button", { name: "Tháng trước" }).click();

  await slotButtons.nth(2).click();
  await slotButtons.nth(4).click();

  const summary = page.getByRole("complementary");
  await expect(summary.getByText("Số lượng còn trống: 4")).toBeVisible();
  await expect(summary.getByText(/3[,.]600[,.]000/).first()).toBeVisible();
  await expect(summary.getByText(/540[,.]000/).first()).toBeVisible();

  await page.goto("/locations/999");
  await expect(page.getByText("Địa điểm hiện không khả dụng")).toBeVisible();
});

test("UC-03.4 & UC-03.5: redirects guest favourite to /signin with return URL, handles unavailable /user/favorites, empty CTA & Thử lại", async ({
  page,
}) => {
  const mocks = await installUc03Mocks(page, { failFavoritesOnce: true });

  await page.goto("/locations?region=north");
  await page.getByRole("button", { name: "Thêm vào yêu thích" }).first().click();
  await expect(page).toHaveURL(/\/signin/);

  await page.getByPlaceholder("Email").fill(mockCustomer.email);
  await page.getByPlaceholder("Mật khẩu").fill("Password123");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/locations\?region=north/);

  mocks.setAuthed(true);
  await page.goto("/user/favorites");
  await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Thử lại" }).click();

  await expect(page.getByText("Căn Hộ Đã Tạm Ngừng")).toBeVisible();
  await expect(page.getByText("Hiện không khả dụng")).toBeVisible();

  await page.getByText("Căn Hộ Đã Tạm Ngừng").click();
  await expect(page.getByText(/Địa điểm này hiện không khả dụng/i)).toBeVisible();
  await expect(page).toHaveURL(/\/user\/favorites/);

  await page.getByRole("button", { name: "Bỏ yêu thích" }).first().click();
  await expect(page.getByRole("button", { name: "Khám phá địa điểm" })).toBeVisible();
  await page.getByRole("button", { name: "Khám phá địa điểm" }).click();
  await expect(page).toHaveURL(/\/locations/);
});
