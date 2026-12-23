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

  describe("owner contact", () => {
    const openTicket = async (contact: Record<string, unknown>) => {
      fetchBookingTicketMock.mockResolvedValueOnce({
        bookingId: 10,
        bookingCode: "BK-UC05-FE",
        qrTicketToken: "STH1.p.s",
        status: 2,
        bookingType: "NIGHTLY",
        startDate: "2030-05-01",
        endDate: "2030-05-03",
        startTime: null,
        endTime: null,
        roomNumber: 1,
        totalAmount: 1000000,
        depositAmount: 150000,
        checkedInAt: null,
        checkedOutAt: null,
        location: { id: 5, name: "StayHub Villa", address: "10 Test St" },
        guest: { id: 3, fullName: "Nguyen Van A", phoneNumber: null, email: "a@test.local" },
        ...contact,
      });
      render(<DigitalQrTicketModal open bookingCode="BK-UC05-FE" onClose={vi.fn()} />);
      await screen.findByText("StayHub Villa");
    };

    it("offers a call once the phone number is open", async () => {
      await openTicket({
        owner: { fullName: "Lê Chủ", phoneNumber: "0901234567" },
        contactOpensAt: "2020-01-01T00:00:00.000Z",
      });
      expect(screen.getByText("Lê Chủ")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "0901234567" })).toHaveAttribute(
        "href",
        "tel:0901234567",
      );
    });

    it("says when the number opens", async () => {
      await openTicket({
        owner: { fullName: "Lê Chủ", phoneNumber: null },
        contactOpensAt: "2099-04-28T07:00:00.000Z",
      });
      expect(screen.getByText(/Số điện thoại mở lúc .*2099/)).toBeInTheDocument();
    });

    it("does not show an opening time that has passed", async () => {
      await openTicket({
        owner: { fullName: "Lê Chủ", phoneNumber: null },
        contactOpensAt: "2020-01-01T00:00:00.000Z",
      });
      expect(screen.getByText("Hiện chưa có số liên hệ")).toBeInTheDocument();
      expect(screen.queryByText(/2020/)).not.toBeInTheDocument();
    });

    it("leaves the rows out when the ticket has no owner", async () => {
      await openTicket({ owner: null });
      expect(screen.queryByText("Chủ phòng")).not.toBeInTheDocument();
      expect(screen.queryByText("Liên hệ")).not.toBeInTheDocument();
    });
  });
});
