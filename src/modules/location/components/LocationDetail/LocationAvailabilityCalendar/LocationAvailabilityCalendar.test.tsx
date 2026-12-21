import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import dayjs from "dayjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationDetail } from "@shared/types/location";
import * as locationApi from "../../../api/location.api";
import { useBookingStore } from "../../../store/useBookingStore";
import { LocationAvailabilityCalendar } from "./index";

const sampleLocation: LocationDetail = {
  id: 33,
  name: "Test Suite",
  owner: { id: 1, fullName: "Owner", phoneNumber: "0900000000" },
  quantity: 4,
  price: 800000,
  hourlyPrice: 200000,
  nightlyPrice: 800000,
  minHours: 2,
  bufferMinutes: 30,
  priceUnit: "VND",
  area: 40,
  maxGuestCount: 4,
  averageRating: 4.8,
  isFavourite: false,
  createdAt: "2026-12-01T00:00:00.000Z",
  address: { id: 1, fullAddress: "Hà Nội", lat: 21.0, lng: 105.8 },
  type: { id: 1, name: "Studio", code: "STUDIO", typeUnit: "phòng" },
  media: [],
  services: [],
};

const renderCalendar = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <LocationAvailabilityCalendar location={sampleLocation} />
    </QueryClientProvider>,
  );
};

describe("LocationAvailabilityCalendar multi-day & multi-hour selection", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useBookingStore.getState().resetBooking();
    vi.spyOn(locationApi, "getAvailableRooms").mockResolvedValue(3);
    vi.spyOn(locationApi, "getAvailableRoomsDetail").mockResolvedValue({
      availableRooms: 3,
      bookingType: "NIGHTLY",
      unitPrice: 800000,
      durationUnits: 3,
      roomCount: 1,
      estimatedTotal: 2400000,
      depositAmount: 360000,
    });
  });

  it("selects a multi-day range by clicking two days in the NIGHTLY slot list", async () => {
    renderCalendar();
    const user = userEvent.setup();

    const d1 = dayjs().add(1, "day");
    const d2 = dayjs().add(4, "day");
    const btn1 = await screen.findByRole("button", {
      name: new RegExp(d1.format("DD/MM")),
    });
    const btn2 = await screen.findByRole("button", {
      name: new RegExp(d2.format("DD/MM")),
    });

    await user.click(btn1);
    expect(await screen.findByText(/Đang chọn từ/)).toBeInTheDocument();

    await user.click(btn2);
    await waitFor(() => {
      const state = useBookingStore.getState();
      expect(state.startDate).toBe(d1.format("YYYY-MM-DD"));
      expect(state.endDate).toBe(d2.format("YYYY-MM-DD"));
    });
  });

  it("selects a multi-hour range by clicking two 1-hour slots in HOURLY mode", async () => {
    const tomorrow = dayjs().add(1, "day").hour(9).minute(0).second(0).millisecond(0);
    useBookingStore.getState().setBookingType("HOURLY");
    useBookingStore.getState().setHourlyRange(
      tomorrow.toISOString(),
      tomorrow.add(2, "hour").toISOString(),
    );

    renderCalendar();
    const user = userEvent.setup();

    const slotStart = await screen.findByRole("button", {
      name: /09:00 - 10:00/,
    });
    const slotEnd = await screen.findByRole("button", {
      name: /12:00 - 13:00/,
    });

    await user.click(slotStart);
    expect(await screen.findByText(/Đang chọn từ 09:00/)).toBeInTheDocument();

    await user.click(slotEnd);
    await waitFor(() => {
      const state = useBookingStore.getState();
      expect(dayjs(state.startTime).hour()).toBe(9);
      expect(dayjs(state.endTime).hour()).toBe(13);
    });
  });
});
