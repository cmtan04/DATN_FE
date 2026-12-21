import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DigitalQrTicketModal } from "./index";

const fetchBookingTicketMock = vi.fn();

vi.mock("@shared/services/bookingHistory", async () => {
  const actual = await vi.importActual<typeof import("@shared/services/bookingHistory")>(
    "@shared/services/bookingHistory",
  );
  return {
    ...actual,
    fetchBookingTicket: (...args: unknown[]) => fetchBookingTicketMock(...args),
  };
});

describe("DigitalQrTicketModal", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("loads signed ticket from API and renders real QR and room count", async () => {
    fetchBookingTicketMock.mockResolvedValueOnce({
      bookingId: 10,
      bookingCode: "BK-UC05-FE",
      qrTicketToken: "STH1.realpayload.realsig",
      status: 2,
      bookingType: "NIGHTLY",
      startDate: "2030-05-01",
      endDate: "2030-05-03",
      startTime: null,
      endTime: null,
      roomNumber: 2,
      totalAmount: 2000000,
      depositAmount: 300000,
      checkedInAt: null,
      checkedOutAt: null,
      location: { id: 5, name: "StayHub Villa", address: "10 Test St" },
      guest: { id: 3, fullName: "Nguyen Van A", phoneNumber: "0912345678", email: "a@test.local" },
    });

    render(
      <DigitalQrTicketModal open bookingCode="BK-UC05-FE" onClose={vi.fn()} />,
    );

    await waitFor(() => {
      expect(fetchBookingTicketMock).toHaveBeenCalledWith(
        "BK-UC05-FE",
        expect.any(AbortSignal),
      );
    });
    expect(await screen.findByText("StayHub Villa")).toBeInTheDocument();
    expect(screen.getByText("Nguyen Van A")).toBeInTheDocument();
    expect(screen.getByText("2 phòng")).toBeInTheDocument();
    expect(screen.getByText("BK-UC05-FE")).toBeInTheDocument();
    expect(document.querySelector("svg")).not.toBeNull();
  });

  it("shows error Alert and retries without fabricating a QR token", async () => {
    fetchBookingTicketMock
      .mockRejectedValueOnce({
        response: { data: { message: "Booking is not eligible for QR ticket" } },
      })
      .mockResolvedValueOnce({
        bookingId: 10,
        bookingCode: "BK-UC05-FE",
        qrTicketToken: "STH1.retry.sig",
        status: 5,
        bookingType: "NIGHTLY",
        startDate: "2030-05-01",
        endDate: "2030-05-03",
        startTime: null,
        endTime: null,
        roomNumber: 1,
        totalAmount: 1000000,
        depositAmount: 150000,
        checkedInAt: "2030-05-01T07:00:00.000Z",
        checkedOutAt: null,
        location: { id: 5, name: "StayHub Villa", address: "10 Test St" },
        guest: { id: 3, fullName: "Nguyen Van A", phoneNumber: "0912345678", email: "a@test.local" },
      });

    render(
      <DigitalQrTicketModal open bookingCode="BK-UC05-FE" onClose={vi.fn()} />,
    );

    expect(
      await screen.findByText("Booking is not eligible for QR ticket"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    expect(await screen.findByText("Đã nhận phòng")).toBeInTheDocument();
    expect(fetchBookingTicketMock).toHaveBeenCalledTimes(2);
  });
});
