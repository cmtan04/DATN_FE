import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userApi } from "@/modules/user/api/user.api";
import type { NotificationItem, NotificationList } from "@/modules/user/type";
import { NavNotifications } from "./index";

const CurrentAddress = () => {
  const { pathname, search, hash, state } = useLocation();
  return (
    <>
      <output aria-label="Địa chỉ">{pathname + search + hash}</output>
      <output aria-label="Đơn cần mở">{state?.openBooking}</output>
    </>
  );
};

const renderBell = (
  userId = 10,
  client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) => {

  return render(
    <QueryClientProvider client={client}>
      <AntdApp>
        <MemoryRouter>
          <NavNotifications isAuthenticated userId={userId} />
          <CurrentAddress />
        </MemoryRouter>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("NavNotifications (UC-02.1 & UC-02.2)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders error with retry, then ordered list with type labels, Chung fallback, keyboard button, and no CMS shortcut", async () => {
    const user = userEvent.setup();
    const list: NotificationList = {
      unreadCount: 1,
      items: [
        {
          id: 2,
          userId: 10,
          type: "PAYMENT_SUCCEEDED",
          title: "Thanh toán thành công",
          message: "Đơn #102 đã xác nhận",
          isRead: false,
          createdAt: "2026-12-18T10:05:00.000Z",
          updatedAt: "2026-12-18T10:05:00.000Z",
        },
        {
          id: 1,
          userId: 10,
          type: "UNKNOWN_LEGACY_EVENT",
          title: "Thông báo cũ",
          message: "Nội dung cũ",
          isRead: true,
          createdAt: "2026-12-18T09:00:00.000Z",
          updatedAt: "2026-12-18T09:00:00.000Z",
        },
      ],
    };

    const listSpy = vi
      .spyOn(userApi, "listNotifications")
      .mockRejectedValueOnce(new Error("Boom"))
      .mockResolvedValueOnce(list);

    renderBell(10);

    const bell = screen.getByRole("button", { name: "Thông báo" });
    await user.click(bell);
    expect(await screen.findByText("Không thể tải thông báo.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Thanh toán thành công")).toBeInTheDocument();
    expect(listSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/Thanh toán ·/)).toBeInTheDocument();
    expect(screen.getByText(/Chung ·/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Thanh toán thành công/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("shows empty state when list is empty and shows error toast when mark read fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(userApi, "listNotifications")
      .mockResolvedValueOnce({ items: [], unreadCount: 0 });

    const { unmount } = renderBell(10);
    await user.click(screen.getByRole("button", { name: "Thông báo" }));
    expect(await screen.findByText("Chưa có thông báo.")).toBeInTheDocument();
    unmount();

    vi.spyOn(userApi, "listNotifications").mockResolvedValueOnce({
      unreadCount: 1,
      items: [
        {
          id: 5,
          userId: 10,
          type: "OWNER_APPLICATION_SUBMITTED",
          title: "Hồ sơ",
          message: "Đang xử lý",
          isRead: false,
          createdAt: "2026-12-18T10:00:00.000Z",
          updatedAt: "2026-12-18T10:00:00.000Z",
        },
      ],
    });
    vi.spyOn(userApi, "markNotificationRead").mockRejectedValueOnce(new Error("Forbidden"));

    renderBell(10);
    await user.click(screen.getByRole("button", { name: "Thông báo" }));
    const itemBtn = await screen.findByRole("button", { name: /Hồ sơ/ });
    await user.click(itemBtn);

    await waitFor(() => {
      expect(
        screen.getByText("Không thể đánh dấu thông báo đã đọc. Vui lòng thử lại."),
      ).toBeInTheDocument();
    });
  });

  it("names every type the API sends to guests and owners", async () => {
    const labels = {
      REFUND_DECIDED: "Kết quả hoàn tiền",
      REFUND_BANK_INFO_REQUIRED: "Cập nhật tài khoản nhận tiền",
      BOOKING_NO_SHOW: "Khách không đến",
      NO_SHOW_DECIDED: "Kết quả xem xét",
      QUESTION_ANSWERED: "Trả lời câu hỏi",
      BOOKING_CHECKED_IN: "Nhận phòng",
      BOOKING_COMPLETED: "Hoàn thành",
      QUESTION_CREATED: "Câu hỏi mới",
      REVIEW_CREATED: "Đánh giá mới",
      OWNER_PAYOUT: "Chi trả",
      BANK_ACCOUNT_CHANGED: "Tài khoản nhận tiền",
    };
    vi.spyOn(userApi, "listNotifications").mockResolvedValue({
      unreadCount: 0,
      items: Object.keys(labels).map((type, index) => ({
        id: index + 1,
        userId: 10,
        type,
        title: type,
        message: "",
        isRead: true,
        createdAt: "2026-12-18T10:05:00.000Z",
        updatedAt: "2026-12-18T10:05:00.000Z",
      })),
    });
    renderBell(10);
    await userEvent.click(screen.getByRole("button", { name: "Thông báo" }));

    for (const label of Object.values(labels)) {
      expect(await screen.findByText(new RegExp(`^${label} ·`))).toBeInTheDocument();
    }
    expect(screen.queryByText(/Chung ·/)).not.toBeInTheDocument();
  });

  it("offers older notifications only when the page is full", async () => {
    const user = userEvent.setup();
    const itemsOf = (from: number, count: number): NotificationList["items"] =>
      Array.from({ length: count }, (_, i) => ({
        id: from - i,
        userId: 10,
        type: "PAYMENT_SUCCEEDED",
        title: `Tin ${from - i}`,
        message: "Nội dung",
        isRead: true,
        createdAt: "2026-12-18T10:05:00.000Z",
        updatedAt: "2026-12-18T10:05:00.000Z",
      }));
    vi.spyOn(userApi, "listNotifications").mockImplementation(async (_signal, page = 1) => ({
      items: page === 1 ? itemsOf(101, 100) : itemsOf(1, 1),
      unreadCount: 0,
    }));

    renderBell(10);
    await user.click(screen.getByRole("button", { name: "Thông báo" }));
    expect(await screen.findByText("Tin 2")).toBeInTheDocument();
    expect(screen.queryByText("Tin 1")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xem thông báo cũ hơn" }));
    expect(await screen.findByText("Tin 1")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Xem thông báo cũ hơn" }),
    ).not.toBeInTheDocument();
  });

  const itemOf = (item: Partial<NotificationItem>): NotificationItem => ({
    id: 7,
    userId: 10,
    type: "GENERAL",
    title: "Tin mới",
    message: "Nội dung",
    isRead: false,
    createdAt: "2026-12-18T10:05:00.000Z",
    updatedAt: "2026-12-18T10:05:00.000Z",
    ...item,
  });

  it.each([
    ["PAYMENT_SUCCEEDED", { bookingCode: "AB12CD34EF" }, "/user/bookings?search=AB12CD34EF", "Xem đơn đặt phòng", ["user-bookings", { page: 1 }]],
    ["REFUND_BANK_INFO_REQUIRED", { bookingCode: "AB12CD34EF" }, "/user/bookings?search=AB12CD34EF", "Xem đơn đặt phòng", ["user-bookings", { page: 1 }]],
    ["QUESTION_ANSWERED", { locationId: 42 }, "/locations/42#questions", "Xem câu trả lời", ["locations", "questions", 42]],
    ["REVIEW_REPLIED", { locationId: 42 }, "/locations/42#reviews", "Xem phản hồi", ["locations", "reviews", 42]],
    ["GENERAL", { locationId: 42 }, "/locations/42", "Xem địa điểm", ["locations", "detail", "42"]],
    ["OWNER_APPLICATION_DECIDED", { bookingCode: null, locationId: null }, "/user/profile", "Xem hồ sơ", ["auth", "current-user"]],
  ])("opens the page of %s, unread or read, and closes the list", async (type, extra, address, action, changed) => {
    const user = userEvent.setup();
    const markRead = vi
      .spyOn(userApi, "markNotificationRead")
      .mockImplementation(async (id) => itemOf({ id, isRead: true }));
    for (const isRead of [false, true]) {
      vi.spyOn(userApi, "listNotifications").mockResolvedValue({
        items: [itemOf({ type, isRead, ...extra })],
        unreadCount: isRead ? 0 : 1,
      });
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      client.setQueryData(changed, {});
      const { unmount } = renderBell(10, client);
      const bell = screen.getByRole("button", { name: "Thông báo" });
      await user.click(bell);
      const row = await screen.findByRole("button", { name: /Tin mới/ });
      expect(row).toHaveTextContent(action);
      await user.click(row);
      expect(client.getQueryState(changed)?.isInvalidated).toBe(true);
      expect(screen.getByLabelText("Địa chỉ").textContent).toBe(address);
      expect(screen.getByLabelText("Đơn cần mở").textContent).toBe(
        "bookingCode" in extra ? (extra.bookingCode ?? "") : "",
      );
      await waitFor(() => expect(bell).not.toHaveClass("ant-popover-open"));
      unmount();
    }
    expect(markRead).toHaveBeenCalledTimes(1);
  });

  it("keeps a read notice without a page as plain text", async () => {
    vi.spyOn(userApi, "listNotifications").mockResolvedValue({
      items: [itemOf({ type: "REVIEW_REPLIED", isRead: true })],
      unreadCount: 0,
    });
    renderBell(10);
    await userEvent.click(screen.getByRole("button", { name: "Thông báo" }));
    expect(await screen.findByText("Tin mới")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tin mới/ })).not.toBeInTheDocument();
  });

  const MARK_ALL = "Đánh dấu tất cả là đã đọc";

  it("marks all by the server's count, once for a double click, and keeps the keyboard in the list", async () => {
    const user = userEvent.setup();
    // Everything loaded is read, so what is unread is further down.
    const read = itemOf({ isRead: true });
    const list = vi
      .spyOn(userApi, "listNotifications")
      .mockResolvedValue({ items: [read], unreadCount: 3 });
    const markAll = vi
      .spyOn(userApi, "markAllNotificationsRead")
      .mockImplementation(async () => {
        list.mockResolvedValue({ items: [read], unreadCount: 0 });
        return { updated: 3 };
      });
    renderBell(10);
    await user.click(screen.getByRole("button", { name: "Thông báo" }));
    await user.dblClick(await screen.findByRole("button", { name: MARK_ALL }));

    await waitFor(() =>
      expect(screen.getByText("Đã đánh dấu tất cả là đã đọc")).toHaveAttribute("role", "status"),
    );
    expect(markAll).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: MARK_ALL })).not.toBeInTheDocument();
    expect(document.activeElement).toHaveClass("navbarNotifications");
    expect(screen.getByText("Tin mới")).toBeInTheDocument();
  });

  it("keeps notices unread when marking all failed, and can try again", async () => {
    const user = userEvent.setup();
    vi.spyOn(userApi, "listNotifications").mockResolvedValue({
      items: [itemOf({})],
      unreadCount: 1,
    });
    const markAll = vi
      .spyOn(userApi, "markAllNotificationsRead")
      .mockRejectedValue(new Error("Cannot PATCH /notifications/read-all"));
    renderBell(10);
    await user.click(screen.getByRole("button", { name: "Thông báo" }));
    const button = await screen.findByRole("button", { name: MARK_ALL });
    await user.click(button);
    expect(
      await screen.findByText("Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại."),
    ).toBeInTheDocument();
    expect(screen.getByText("Chưa đọc")).toBeInTheDocument();
    await waitFor(() => expect(button).not.toHaveClass("ant-btn-loading"));
    await user.click(button);
    expect(markAll).toHaveBeenCalledTimes(2);
  });

  it("shows that marking all is running, and stays silent when the session ended", async () => {
    const user = userEvent.setup();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.spyOn(userApi, "listNotifications").mockResolvedValue({
      items: [itemOf({})],
      unreadCount: 1,
    });
    let fail!: (error: Error) => void;
    vi.spyOn(userApi, "markAllNotificationsRead").mockImplementation(
      () => new Promise((_resolve, reject) => { fail = reject; }),
    );
    renderBell(10, client);
    await user.click(screen.getByRole("button", { name: "Thông báo" }));
    const button = await screen.findByRole("button", { name: MARK_ALL });
    await user.click(button);
    await waitFor(() => expect(button).toHaveClass("ant-btn-loading"));

    client.clear();
    fail(new Error("Network Error"));
    await new Promise((done) => setTimeout(done, 100));
    expect(screen.queryByText(/Không thể đánh dấu tất cả/)).not.toBeInTheDocument();
  });

  it("offers it again when a new notice arrives", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const list = vi
      .spyOn(userApi, "listNotifications")
      .mockResolvedValue({ items: [itemOf({ isRead: true })], unreadCount: 0 });
    renderBell(10, client);
    await userEvent.click(screen.getByRole("button", { name: "Thông báo" }));
    expect(await screen.findByText("Tin mới")).toBeInTheDocument();
    list.mockResolvedValue({ items: [itemOf({ id: 8 })], unreadCount: 1 });
    await client.invalidateQueries();
    expect(await screen.findByRole("button", { name: MARK_ALL })).toBeInTheDocument();
  });

  it("does not offer to mark all when nothing is unread", async () => {
    vi.spyOn(userApi, "listNotifications").mockResolvedValue({
      items: [itemOf({ isRead: true })],
      unreadCount: 0,
    });
    renderBell(10);
    await userEvent.click(screen.getByRole("button", { name: "Thông báo" }));
    expect(await screen.findByText("Tin mới")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: MARK_ALL })).not.toBeInTheDocument();
  });
});
