import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserBookingItem } from "../../type";
import { BookingCancelModal } from "./index";

const fetchBanksMock = vi.fn();

vi.mock("@shared/services/bookingHistory", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/services/bookingHistory")>()),
  fetchBanks: () => fetchBanksMock(),
}));

const paidBooking = {
  id: 1,
  bookingCode: "BK-1",
  bookingType: "NIGHTLY",
  startDate: "2099-01-10",
  endDate: "2099-01-12",
  roomNumber: 1,
  status: 2,
  paymentStatus: 1,
  totalAmount: 1000000,
  depositAmount: 150000,
  currency: "VND",
  createdAt: "2026-12-01T00:00:00.000Z",
  location: { id: 5, name: "StayHub Villa" },
} as UserBookingItem;

const renderModal = (
  onConfirm = vi.fn(),
  { isLoading = false, onClose = vi.fn() } = {},
) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BookingCancelModal
        booking={paidBooking}
        isLoading={isLoading}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </QueryClientProvider>,
  );
  return onConfirm;
};

const fillAccount = (accountNumber: string) => {
  fireEvent.change(screen.getByLabelText("Số tài khoản"), {
    target: { value: accountNumber },
  });
  fireEvent.change(screen.getByLabelText("Tên chủ tài khoản"), {
    target: { value: "Nguyen Van A" },
  });
};

const submit = () =>
  fireEvent.click(screen.getByRole("button", { name: "Xác nhận hủy phòng" }));

describe("BookingCancelModal refund account", () => {
  beforeEach(() => {
    fetchBanksMock.mockReset();
  });

  it("cannot be closed while sending", () => {
    fetchBanksMock.mockResolvedValue([]);
    const onClose = vi.fn();
    renderModal(vi.fn(), { isLoading: true, onClose });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("submits the bank picked from the list", async () => {
    fetchBanksMock.mockResolvedValue([
      { bin: "970436", name: "Vietcombank" },
      { bin: "970407", name: "Techcombank" },
    ]);
    const onConfirm = renderModal();

    const bankSelect = screen.getByLabelText("Ngân hàng");
    await waitFor(() => expect(bankSelect).toBeEnabled());
    fireEvent.mouseDown(bankSelect);
    fireEvent.change(bankSelect, { target: { value: "vietcom" } });
    expect(await screen.findByTitle("Vietcombank")).toBeInTheDocument();
    expect(screen.queryByTitle("Techcombank")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTitle("Vietcombank"));
    fillAccount("0123 456 789");
    submit();

    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({ bankBin: "970436", accountNumber: "0123 456 789" }),
      ),
    );
  });

  it("lets the guest type the bank when the list fails, so cancelling is never blocked", async () => {
    fetchBanksMock.mockRejectedValue(new Error("down"));
    const onConfirm = renderModal();

    const bankName = await screen.findByLabelText("Tên ngân hàng", {}, { timeout: 5000 });
    fireEvent.change(bankName, { target: { value: "Vietcombank" } });
    fillAccount("0123456789");
    submit();

    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({ bankName: "Vietcombank" }),
      ),
    );
  });

  it("rejects an account number of the wrong shape", async () => {
    fetchBanksMock.mockResolvedValue([{ bin: "970436", name: "Vietcombank" }]);
    const onConfirm = renderModal();

    fillAccount("12-34");
    submit();

    expect(
      await screen.findByText("Số tài khoản gồm 6–19 chữ số hoặc chữ cái"),
    ).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
