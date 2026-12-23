import { fireEvent, render, screen } from "@testing-library/react";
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
});
