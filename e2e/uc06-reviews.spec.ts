import { expect, test } from "@playwright/test";

test("renders breakdown, filters by star, shows repliedAt, and reports review", async ({
  page,
}) => {
  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({ json: { accessToken: "tok", refreshToken: "ref" } });
  });
  await page.route("**/users/me", async (route) => {
    await route.fulfill({
      json: {
        id: 3,
        email: "cust@example.test",
        userRole: 2,
        profile: { fullName: "Cust E2E", phoneNumber: "0912345678", avatarUrl: null },
      },
    });
  });
  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: "" });
  });
  await page.route("**/locations/10", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: {
        id: 10,
        name: "StayHub Villa",
        description: "Villa",
        price: 1000000,
        priceUnit: "đêm",
        area: 60,
        quantity: 2,
        maxGuestCount: 4,
        isActive: true,
        isLocked: false,
        averageRating: 5,
        media: [],
        services: [],
        address: { fullAddress: "10 Test St", province: "Hà Nội", district: "Tây Hồ" },
      },
    });
  });
  await page.route("**/locations/10/related**", async (route) => {
    await route.fulfill({ json: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } } });
  });
  await page.route("**/booking/available-rooms**", async (route) => {
    await route.fulfill({ json: { availableRooms: 2 } });
  });
  await page.route("**/booking/available-rooms/preview**", (route) => {
    const count = Number(new URL(route.request().url()).searchParams.get("count"));
    return route.fulfill({ json: { availableRooms: Array(count).fill(2) } });
  });
  await page.route("**/booking/me**", async (route) => {
    await route.fulfill({ json: { data: [], meta: { total: 0, page: 1, limit: 50, totalPages: 0 }, summary: { allCount: 0, confirmedCount: 0, completedCount: 0, cancelledCount: 0 } } });
  });
  const queries: string[] = [];
  await page.route("**/location-reviews/location/10**", async (route) => {
    queries.push(new URL(route.request().url()).search);
    await route.fulfill({
      json: {
        items: [
          {
            id: 1,
            userId: 5,
            locationId: 10,
            bookingId: 99,
            rating: 5,
            comment: "Rất sạch và đẹp",
            ownerReply: "Cảm ơn quý khách",
            repliedAt: "2026-12-21T08:00:00.000Z",
            isHidden: false,
            createdAt: "2026-12-20T08:00:00.000Z",
            updatedAt: "2026-12-21T08:00:00.000Z",
            userFullName: "Nguyen Van A",
            userAvatarUrl: null,
          },
        ],
        total: 1,
        page: 1,
        limit: 5,
        averageRating: 5,
        ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
      },
    });
  });

  let reportBody: unknown = null;
  await page.route("**/location-reviews/1/report", async (route) => {
    reportBody = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { id: 9, status: "PENDING" } });
  });

  await page.goto("/signin");
  await page.getByPlaceholder("Nhập email").fill("cust@example.test");
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.goto("/locations/10");

  await expect(page.getByText("Rất sạch và đẹp")).toBeVisible();
  await expect(page.getByText(/Phản hồi của chủ cơ sở ·/i)).toBeVisible();
  await page.getByText("5 sao").click();
  await expect.poll(() => queries.some((q) => q.includes("rating=5"))).toBe(true);

  await page.getByRole("button", { name: /Báo cáo/i }).click();
  await page.getByRole("button", { name: /Gửi báo cáo/i }).click();
  await expect(page.getByText(/Đã gửi báo cáo đánh giá vi phạm/i)).toBeVisible();
  expect(reportBody).toEqual({ reason: "Nội dung spam hoặc quảng cáo" });
});
