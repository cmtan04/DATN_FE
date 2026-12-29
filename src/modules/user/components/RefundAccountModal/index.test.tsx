import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserBookingItem } from "../../type";
import { RefundAccountModal } from "./index";

const fetchBanksMock = vi.fn();

vi.mock("@shared/services/bookingHistory", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shared/services/bookingHistory")>()),
  fetchBanks: () => fetchBanksMock(),
}));

const booking = {
  id: 1,
  bookingCode: "BK-1",
  refundBankUpdateReason: "Số tài khoản không tồn tại",
} as UserBookingItem;

const renderModal = (
  onConfirm = vi.fn(),
  { isLoading = false, onClose = vi.fn() } = {},
) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RefundAccountModal
        booking={booking}
        isLoading={isLoading}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </QueryClientProvider>,
  );
  return onConfirm;
};

describe("RefundAccountModal", () => {
  beforeEach(() => {
    fetchBanksMock.mockReset();
  });

  it("shows why the account is needed and submits the new one", async () => {
    fetchBanksMock.mockResolvedValue([{ bin: "970436", name: "Vietcombank" }]);
    const onConfirm = renderModal();

    expect(screen.getByText("Số tài khoản không tồn tại")).toBeInTheDocument();
    const bankSelect = screen.getByLabelText("Ngân hàng");
    await waitFor(() => expect(bankSelect).toBeEnabled());
    fireEvent.mouseDown(bankSelect);
    fireEvent.click(await screen.findByTitle("Vietcombank"));
    fireEvent.change(screen.getByLabelText("Số tài khoản"), {
      target: { value: "0123456789" },
    });
    fireEvent.change(screen.getByLabelText("Tên chủ tài khoản"), {
      target: { value: "Nguyen Van A" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi tài khoản" }));

    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith({
        bankBin: "970436",
        accountNumber: "0123456789",
        accountHolder: "Nguyen Van A",
      }),
    );
  });

  it("cannot be closed while sending", () => {
    fetchBanksMock.mockResolvedValue([]);
    const onClose = vi.fn();
    renderModal(vi.fn(), { isLoading: true, onClose });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("blocks submit and offers a reload when the bank list fails, keeping what was typed", async () => {
    fetchBanksMock.mockRejectedValue(new Error("down"));
    renderModal();
    fireEvent.change(screen.getByLabelText("Số tài khoản"), {
      target: { value: "0123456789" },
    });

    const reload = await screen.findByRole("button", { name: "Tải lại" }, { timeout: 5000 });
    expect(screen.getByRole("button", { name: "Gửi tài khoản" })).toBeDisabled();

    fetchBanksMock.mockResolvedValue([{ bin: "970436", name: "Vietcombank" }]);
    fireEvent.click(reload);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Gửi tài khoản" })).toBeEnabled(),
    );
    expect(screen.getByLabelText("Số tài khoản")).toHaveValue("0123456789");
  });
});
