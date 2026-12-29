import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { UserBookingItem } from "../../type";
import { BookingCard } from "./index";

const booking = {
  id: 1,
  bookingCode: "BK-1",
  bookingType: "NIGHTLY",
  startDate: "2099-01-10",
  endDate: "2099-01-12",
  roomNumber: 1,
  status: 3,
  totalAmount: 1000000,
  currency: "VND",
  createdAt: "2026-12-01T00:00:00.000Z",
  location: { id: 5, name: "StayHub Villa" },
} as UserBookingItem;

const renderCard = (
  overrides: Partial<UserBookingItem>,
  props: Partial<Parameters<typeof BookingCard>[0]> = {},
) =>
  render(
    <MemoryRouter>
      <BookingCard
        booking={{ ...booking, ...overrides } as UserBookingItem}
        onViewDetail={vi.fn()}
        onCancel={vi.fn()}
        onRebook={vi.fn()}
        {...props}
      />
    </MemoryRouter>,
  );

describe("BookingCard refund", () => {
  it("shows the reason and the update button only while an account is needed", () => {
    const onUpdateRefundAccount = vi.fn();
    const { unmount } = renderCard(
      { refundStatus: "NEEDS_BANK_INFO", refundBankUpdateReason: "Sai số tài khoản" },
      { onUpdateRefundAccount },
    );
    expect(screen.getByText("Sai số tài khoản")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cập nhật tài khoản" }));
    expect(onUpdateRefundAccount).toHaveBeenCalledTimes(1);
    unmount();

    renderCard({ refundStatus: "PENDING" }, { onUpdateRefundAccount });
    expect(
      screen.queryByRole("button", { name: "Cập nhật tài khoản" }),
    ).not.toBeInTheDocument();
  });
});

describe("BookingCard no-show", () => {
  it("lets the guest answer only when the server says so, with the deadline", () => {
    const onClaimArrival = vi.fn();
    const { unmount } = renderCard(
      {
        status: 6,
        noShowState: "WAITING_GUEST",
        guestDeadline: "2099-01-11T07:00:00.000Z",
        canClaimArrival: true,
      },
      { onClaimArrival },
    );
    expect(screen.getByText("Khách không đến")).toBeInTheDocument();
    expect(screen.getByText(/Chờ bạn phản hồi/)).toBeInTheDocument();
    expect(screen.getByText(/11\/01\/2099/, { selector: "strong" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tôi đã đến" }));
    expect(onClaimArrival).toHaveBeenCalledTimes(1);
    unmount();

    // Deadline still ahead by this clock, but the server already said no.
    renderCard(
      {
        status: 6,
        noShowState: "WAITING_GUEST",
        guestDeadline: "2099-01-11T07:00:00.000Z",
        canClaimArrival: false,
      },
      { onClaimArrival },
    );
    expect(screen.queryByRole("button", { name: "Tôi đã đến" })).not.toBeInTheDocument();
  });

  it.each([
    ["DISPUTED", "Đang xem xét"],
    ["CLOSED", "Đã đóng"],
  ] as const)("shows the %s step", (noShowState, label) => {
    renderCard({ status: 6, noShowState, canClaimArrival: false });
    expect(screen.getByText(new RegExp(label))).toBeInTheDocument();
  });
});
