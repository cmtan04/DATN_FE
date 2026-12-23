import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { UserBookingItem } from "../../type";
import { BookingDetailModal } from "./index";

const cancelled = {
  id: 1,
  bookingCode: "BK-1",
  bookingType: "NIGHTLY",
  startDate: "2099-01-10",
  endDate: "2099-01-12",
  roomNumber: 1,
  status: 3,
  totalAmount: 1000000,
  depositAmount: 150000,
  refundAmount: 150000,
  currency: "VND",
  createdAt: "2026-12-01T00:00:00.000Z",
  location: { id: 5, name: "StayHub Villa" },
} as UserBookingItem;

const renderDetail = (
  booking: Partial<UserBookingItem>,
  props: Partial<Parameters<typeof BookingDetailModal>[0]> = {},
) =>
  render(
    <MemoryRouter>
      <BookingDetailModal
        booking={{ ...cancelled, ...booking } as UserBookingItem}
        onClose={vi.fn()}
        {...props}
      />
    </MemoryRouter>,
  );

describe("BookingDetailModal refund", () => {
  it.each([
    ["PENDING", "Chờ duyệt hoàn tiền"],
    ["PROCESSING", "Đang chuyển tiền hoàn"],
    ["NEEDS_BANK_INFO", "Cần cập nhật tài khoản"],
    ["COMPLETED", "Đã hoàn tiền"],
    ["REJECTED", "Đã từ chối hoàn tiền"],
    ["CANCELLED", "Đã hủy yêu cầu hoàn tiền"],
    ["SOMETHING_NEW", "Đang cập nhật"],
  ])("shows %s in Vietnamese and never the raw code", (code, label) => {
    renderDetail({ refundStatus: code as UserBookingItem["refundStatus"] });
    expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain(code);
  });

  it("closes itself before opening the account form, so it cannot show stale data", () => {
    const onClose = vi.fn();
    const onUpdateRefundAccount = vi.fn();
    renderDetail(
      { refundStatus: "NEEDS_BANK_INFO", refundBankUpdateReason: "Sai số tài khoản" },
      { onClose, onUpdateRefundAccount },
    );

    expect(screen.getByText("Sai số tài khoản")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cập nhật tài khoản" }));
    expect(onClose).toHaveBeenCalled();
    expect(onUpdateRefundAccount).toHaveBeenCalledWith(
      expect.objectContaining({ bookingCode: "BK-1" }),
    );
  });

  it("shows why a refund was rejected and how to reach support", () => {
    const { unmount } = renderDetail({
      refundStatus: "REJECTED",
      refundRejectReason: "Đơn đã được hoàn trước đó",
      supportZalo: "0901234567",
    });
    expect(screen.getByText("Đơn đã được hoàn trước đó")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Zalo/ })).toHaveAttribute(
      "href",
      "https://zalo.me/0901234567",
    );
    unmount();

    renderDetail({ refundStatus: "REJECTED", refundRejectReason: "X", supportZalo: null });
    expect(screen.getByRole("link", { name: /Trang Hỗ trợ/ })).toHaveAttribute(
      "href",
      "/support",
    );
  });
});

describe("BookingDetailModal cancellation", () => {
  it("says when an administrator cancelled, and why", () => {
    renderDetail({ cancelledByAdmin: true, cancelReason: "Phòng gặp sự cố", note: "Đến muộn" });
    expect(screen.getByText("Quản trị viên đã hủy đơn này")).toBeInTheDocument();
    expect(screen.getByText("Phòng gặp sự cố")).toBeInTheDocument();
    expect(screen.getByText("Đến muộn")).toBeInTheDocument();
  });

  it("shows the guest's own reason without blaming an administrator", () => {
    renderDetail({ cancelledByAdmin: false, cancelReason: "Đổi lịch" });
    expect(screen.getByText("Đổi lịch")).toBeInTheDocument();
    expect(screen.queryByText(/Quản trị viên/)).not.toBeInTheDocument();
  });

  it("leaves the reason out when there is none", () => {
    renderDetail({ cancelReason: null });
    expect(screen.queryByText("Lý do hủy")).not.toBeInTheDocument();
  });
});
