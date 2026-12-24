import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BookingStatus } from "../../type";
import { BookingsToolbar } from "./index";

describe("BookingsToolbar", () => {
  it("filters no-show bookings and shows how many there are", () => {
    const onFilterChange = vi.fn();
    render(
      <BookingsToolbar
        currentStatus="all"
        searchQuery=""
        summary={{
          allCount: 0,
          confirmedCount: 0,
          completedCount: 0,
          cancelledCount: 0,
          noShowCount: 3,
        }}
        onFilterChange={onFilterChange}
        onSearchChange={vi.fn()}
      />,
    );
    expect(screen.getByTitle("3")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Khách không đến"));
    expect(onFilterChange).toHaveBeenCalledWith(BookingStatus.NO_SHOW);
  });

  it("shows on every filter how many bookings it lists", () => {
    render(
      <BookingsToolbar
        currentStatus="all"
        searchQuery=""
        summary={{
          allCount: 28,
          pendingCount: 3,
          createdCount: 1,
          awaitingPaymentCount: 2,
          confirmedCount: 4,
          checkedInCount: 5,
          completedCount: 6,
          cancelledCount: 7,
          noShowCount: 3,
        }}
        onFilterChange={vi.fn()}
        onSearchChange={vi.fn()}
      />,
    );
    const badges = [
      ["Tất cả", 28],
      ["Mới tạo", 1],
      ["Chờ thanh toán", 2],
      ["Đã cọc", 4],
      ["Đã nhận phòng", 5],
      ["Hoàn thành", 6],
      ["Đã hủy", 7],
      ["Khách không đến", 3],
    ] as const;
    for (const [label, count] of badges) {
      const tag = screen.getByText(label).closest<HTMLElement>(".bookings-toolbar__tag")!;
      expect(within(tag).getByTitle(String(count))).toBeInTheDocument();
    }
  });
});
