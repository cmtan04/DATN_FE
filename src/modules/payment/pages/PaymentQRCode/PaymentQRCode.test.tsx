import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createMemoryRouter,
  createRoutesFromElements,
  Link,
  Outlet,
  Route,
  RouterProvider,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { App as AntdApp } from "antd";
import * as bookingHistory from "@shared/services/bookingHistory";
import * as authStorage from "@shared/services/auth.storage";
import * as paymentApi from "../../api/payment.api";
import { PaymentQRCode } from "./index";
import { PaymentCheckoutResult } from "../PaymentCheckoutResult";

let lastStreamProps: {
  enabled: boolean;
  paymentId?: number;
  onStatusChange?: (ev: { paymentId: number; bookingId: number; paymentStatus: number; bookingStatus: number }) => void;
  onOpen?: () => void;
} | null = null;

vi.mock("../../hooks/usePaymentStream", () => ({
  usePaymentStream: (props: typeof lastStreamProps) => {
    lastStreamProps = props;
  },
}));

// Stands for the navigation bar: a notification navigates from a button, not from a link.
const Layout = () => {
  const navigate = useNavigate();
  return (
    <>
      <button
        onClick={() =>
          navigate("/user/bookings?search=BK-2", { state: { openBooking: "BK-2" } })
        }
      >
        Mở thông báo
      </button>
      <Link to="/locations">Địa điểm</Link>
      <Outlet />
    </>
  );
};

const BookingsPage = () => {
  const { search, state } = useLocation();
  return <div>Bookings Page {search} {state?.openBooking}</div>;
};

const renderPaymentRoute = (...initialEntries: string[]) => {
  const router = createMemoryRouter(
    createRoutesFromElements(
      <Route element={<Layout />}>
        <Route path="/payment/qr-code" element={<PaymentQRCode />} />
        <Route path="/checkout/:token" element={<PaymentCheckoutResult />} />
        <Route path="/payment/checkout/:token" element={<PaymentCheckoutResult />} />
        <Route path="/payment/cancelled" element={<div>Cancelled Page</div>} />
        <Route path="/user/bookings" element={<BookingsPage />} />
        <Route path="/locations" element={<div>Locations Page</div>} />
      </Route>,
    ),
    { initialEntries },
  );
  render(
    <AntdApp>
      <RouterProvider router={router} />
    </AntdApp>,
  );
  return router;
};

describe("PaymentQRCode & PaymentCheckoutResult (UC-04.2 US2)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    lastStreamProps = null;
    vi.spyOn(authStorage, "getAccessToken").mockReturnValue("valid-jwt");
  });

  it("recovers checkout from ?bookingCode=, subscribes SSE with paymentId (not orderCode), and renders server holdExpiresAt", async () => {
    const futureHold = new Date(Date.now() + 8 * 60 * 1000).toISOString();
    vi.spyOn(bookingHistory, "findBookingByExactCode").mockResolvedValue({
      id: 1,
      bookingCode: "BK-QR-1",
      roomNumber: 1,
      status: bookingHistory.BOOKING_STATUS.PENDING_PAYMENT,
      totalAmount: 1000000,
      createdAt: new Date().toISOString(),
      holdExpiresAt: futureHold,
      paymentStatus: bookingHistory.PAYMENT_STATUS_CODE.UNPAID,
      depositAmount: 150000,
      paidAt: null,
      refundStatus: null,
      refundAmount: null,
    });
    vi.spyOn(paymentApi, "createCheckout").mockResolvedValue({
      paymentId: 555,
      orderCode: 999888,
      depositAmount: 150000,
      holdExpiresAt: futureHold,
      qrCode: "000201010212",
      bankName: "VCB",
      accountName: "STAYHUB",
      accountNumber: "1234567890",
      ammount: 150000,
      description: "BK-QR-1",
    });

    renderPaymentRoute("/payment/qr-code?bookingCode=BK-QR-1");

    await waitFor(() => {
      expect(screen.getAllByText("BK-QR-1").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("999888")).toBeInTheDocument();
    });
    expect(lastStreamProps?.paymentId).toBe(555);
    expect(lastStreamProps?.enabled).toBe(true);
  });

  it("hides QR and transfer details on SSE FAILED event", async () => {
    const futureHold = new Date(Date.now() + 8 * 60 * 1000).toISOString();
    vi.spyOn(bookingHistory, "findBookingByExactCode").mockResolvedValue({
      id: 1,
      bookingCode: "BK-FAIL",
      roomNumber: 1,
      status: bookingHistory.BOOKING_STATUS.PENDING_PAYMENT,
      totalAmount: 1000000,
      createdAt: new Date().toISOString(),
      holdExpiresAt: futureHold,
      paymentStatus: 0,
      depositAmount: 150000,
      paidAt: null,
      refundStatus: null,
      refundAmount: null,
    });
    vi.spyOn(paymentApi, "createCheckout").mockResolvedValue({
      paymentId: 777,
      orderCode: 888777,
      depositAmount: 150000,
      holdExpiresAt: futureHold,
      qrCode: "000201010212",
      bankName: "VCB",
      accountName: "STAYHUB",
      accountNumber: "1234567890",
      ammount: 150000,
      description: "BK-FAIL",
    });

    renderPaymentRoute("/payment/qr-code?bookingCode=BK-FAIL");
    await screen.findByText("1234567890");

    act(() => {
      lastStreamProps?.onStatusChange?.({
        paymentId: 777,
        bookingId: 1,
        paymentStatus: bookingHistory.PAYMENT_STATUS_CODE.FAILED,
        bookingStatus: bookingHistory.BOOKING_STATUS.CANCELLED,
      });
    });

    await waitFor(() => {
      expect(screen.getByText("Thanh toán thất bại")).toBeInTheDocument();
    });
    expect(screen.queryByText("1234567890")).not.toBeInTheDocument();
  });

  it("shows retryable conflict state on checkout 409", async () => {
    vi.spyOn(bookingHistory, "findBookingByExactCode").mockResolvedValue({
      id: 1,
      bookingCode: "BK-409",
      roomNumber: 1,
      status: bookingHistory.BOOKING_STATUS.CREATED,
      totalAmount: 1000000,
      createdAt: new Date().toISOString(),
      holdExpiresAt: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
      paymentStatus: null,
      depositAmount: 150000,
      paidAt: null,
      refundStatus: null,
      refundAmount: null,
    });
    vi.spyOn(paymentApi, "createCheckout").mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 409, data: { message: "In progress" } },
    });

    renderPaymentRoute("/payment/qr-code?bookingCode=BK-409");

    await waitFor(() => {
      expect(screen.getByText("Đang xử lý yêu cầu thanh toán")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
    });
  });

  it("shows missing bookingCode result instead of navigating during render", async () => {
    const user = userEvent.setup();
    renderPaymentRoute("/payment/qr-code");

    expect(screen.getByText("Thiếu mã đặt phòng")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xem lịch sử đặt phòng" }));
    expect(screen.getByText("Bookings Page")).toBeInTheDocument();
  });

  it("PaymentCheckoutResult refuses unverified success when bookingCode is missing or unpaid", async () => {
    renderPaymentRoute("/payment/checkout/success");
    expect(screen.getByText("Chưa xác minh được thanh toán")).toBeInTheDocument();
  });

  it("PaymentCheckoutResult confirms success only after server returns CONFIRMED/PAID", async () => {
    vi.spyOn(bookingHistory, "findBookingByExactCode").mockResolvedValueOnce({
      id: 2,
      bookingCode: "BK-OK",
      roomNumber: 1,
      status: bookingHistory.BOOKING_STATUS.CONFIRMED,
      totalAmount: 1000000,
      createdAt: new Date().toISOString(),
      holdExpiresAt: null,
      paymentStatus: bookingHistory.PAYMENT_STATUS_CODE.PAID,
      depositAmount: 150000,
      paidAt: new Date().toISOString(),
      refundStatus: null,
      refundAmount: null,
    });

    renderPaymentRoute("/payment/checkout/success?bookingCode=BK-OK");
    await waitFor(() => {
      expect(screen.getByText("Thanh toán cọc thành công!")).toBeInTheDocument();
    });
  });

  const { CANCELLED } = bookingHistory.BOOKING_STATUS;
  const { PAID, FAILED, EXPIRED } = bookingHistory.PAYMENT_STATUS_CODE;
  const closedBooking = (paymentStatus: number) =>
    vi.spyOn(bookingHistory, "findBookingByExactCode").mockResolvedValue({
      id: 3,
      bookingCode: "BK-CLOSED",
      roomNumber: 1,
      status: CANCELLED,
      totalAmount: 1000000,
      createdAt: new Date().toISOString(),
      holdExpiresAt: null,
      paymentStatus,
      depositAmount: 150000,
      paidAt: null,
      refundStatus: null,
      refundAmount: null,
    });

  it.each([
    ["cancelled with its deposit kept", PAID, "Đơn đặt phòng đã bị hủy"],
    ["closed by a failed payment", FAILED, "Thanh toán thất bại hoặc đã hết hạn"],
    ["closed when the hold ran out", EXPIRED, "Thanh toán thất bại hoặc đã hết hạn"],
  ])("PaymentCheckoutResult never shows success for a booking %s", async (_, status, title) => {
    closedBooking(status);
    renderPaymentRoute("/payment/checkout/success?bookingCode=BK-CLOSED");
    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Xem vé QR/ })).not.toBeInTheDocument();
  });

  it("the QR page does not report success for a cancelled booking whose deposit was kept", async () => {
    closedBooking(PAID);
    const checkout = vi.spyOn(paymentApi, "createCheckout");
    renderPaymentRoute("/payment/qr-code?bookingCode=BK-CLOSED");
    expect(
      await screen.findByText("Đơn đặt phòng này đã đóng và không thể tiếp tục thanh toán."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Thanh toán thành công!")).not.toBeInTheDocument();
    expect(checkout).not.toHaveBeenCalled();
  });
});

describe("Leaving the QR page while a payment is open", () => {
  const WARNING = "Rời khỏi trang thanh toán?";

  const openQr = async (...entries: string[]) => {
    const holdExpiresAt = new Date(Date.now() + 8 * 60 * 1000).toISOString();
    vi.spyOn(bookingHistory, "findBookingByExactCode").mockResolvedValue(null);
    vi.spyOn(paymentApi, "createCheckout").mockResolvedValue({
      paymentId: 555,
      orderCode: 999888,
      depositAmount: 150000,
      holdExpiresAt,
      qrCode: "000201010212",
      bankName: "VCB",
      accountName: "STAYHUB",
      accountNumber: "1234567890",
      ammount: 150000,
      description: "BK-1",
    });
    const router = renderPaymentRoute(...entries, "/payment/qr-code?bookingCode=BK-1");
    await screen.findByText("999888");
    return router;
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authStorage, "getAccessToken").mockReturnValue("valid-jwt");
  });

  it("warns when a notification navigates away, stays on request, then leaves to its booking", async () => {
    const user = userEvent.setup();
    await openQr();

    await user.click(screen.getByRole("button", { name: "Mở thông báo" }));
    expect(await screen.findByText(WARNING)).toBeInTheDocument();
    expect(screen.queryByText(/Bookings Page/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ở lại thanh toán" }));
    expect(screen.getByText("999888")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mở thông báo" }));
    await user.click(await screen.findByRole("button", { name: "Rời trang (giữ đơn)" }));
    expect(await screen.findByText("Bookings Page ?search=BK-2 BK-2")).toBeInTheDocument();
  });

  it("warns on a link", async () => {
    const user = userEvent.setup();
    await openQr();

    await user.click(screen.getByRole("link", { name: "Địa điểm" }));
    await user.click(await screen.findByRole("button", { name: "Rời trang (giữ đơn)" }));
    expect(await screen.findByText("Locations Page")).toBeInTheDocument();
  });

  it("warns on Back and leaves to the booking list, not to the booking form", async () => {
    const user = userEvent.setup();
    const router = await openQr("/locations");

    await act(() => router.navigate(-1));
    await user.click(await screen.findByRole("button", { name: "Rời trang (giữ đơn)" }));
    expect(await screen.findByText(/Bookings Page/)).toBeInTheDocument();
  });

  it("does not warn when the payment succeeds", async () => {
    const router = await openQr();

    act(() =>
      lastStreamProps?.onStatusChange?.({
        paymentId: 555,
        bookingId: 1,
        paymentStatus: bookingHistory.PAYMENT_STATUS_CODE.PAID,
        bookingStatus: 2,
      }),
    );
    await waitFor(() => expect(router.state.location.pathname).toMatch(/checkout\/success$/));
    expect(screen.queryByText(WARNING)).not.toBeInTheDocument();
  });

  it("does not warn once the session is gone", async () => {
    const user = userEvent.setup();
    await openQr();
    vi.mocked(authStorage.getAccessToken).mockReturnValue(null);

    await user.click(screen.getByRole("button", { name: "Mở thông báo" }));
    expect(await screen.findByText(/Bookings Page/)).toBeInTheDocument();
  });
});
