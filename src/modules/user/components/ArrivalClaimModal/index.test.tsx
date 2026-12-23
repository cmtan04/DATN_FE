import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { UserBookingItem } from "../../type";
import { ArrivalClaimModal } from "./index";

const booking = {
  id: 1,
  bookingCode: "BK-1",
  guestDeadline: "2099-01-11T07:00:00.000Z",
} as UserBookingItem;

const ui = (
  onConfirm: (note: string) => void,
  isLoading = false,
  onClose = vi.fn(),
) => (
  <ArrivalClaimModal
    booking={booking}
    isLoading={isLoading}
    onClose={onClose}
    onConfirm={onConfirm}
  />
);

const typeNote = (value: string) =>
  fireEvent.change(screen.getByLabelText("Mô tả việc bạn đã đến"), { target: { value } });

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Gửi phản hồi" }));

describe("ArrivalClaimModal", () => {
  it("does not send blank text", async () => {
    const onConfirm = vi.fn();
    render(ui(onConfirm));
    typeNote("   ");
    submit();
    expect(await screen.findByText("Vui lòng mô tả ngắn gọn")).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("does not send more than 500 characters", async () => {
    const onConfirm = vi.fn();
    render(ui(onConfirm));
    expect(screen.getByLabelText("Mô tả việc bạn đã đến")).toHaveAttribute("maxlength", "500");
  });

  it("cannot be closed while sending", () => {
    const onClose = vi.fn();
    const { rerender } = render(ui(vi.fn(), true, onClose));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).not.toHaveBeenCalled();

    rerender(ui(vi.fn(), false, onClose));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("sends the note and keeps it after a failed attempt", async () => {
    const onConfirm = vi.fn();
    const { rerender } = render(ui(onConfirm));
    typeNote("Tôi đến lúc 14:00");
    submit();
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith("Tôi đến lúc 14:00"));

    rerender(ui(onConfirm, true));
    rerender(ui(onConfirm, false));
    expect(screen.getByLabelText("Mô tả việc bạn đã đến")).toHaveValue("Tôi đến lúc 14:00");
  });
});
