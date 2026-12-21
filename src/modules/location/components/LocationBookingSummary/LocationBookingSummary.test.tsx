import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { AxiosError, AxiosHeaders } from "axios";
import dayjs from "dayjs";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationDetail } from "@shared/types/location";
import * as locationApi from "../../api/location.api";
import { useBookingStore } from "../../store/useBookingStore";
import { LocationBookingSummary } from "./index";

vi.mock("@shared/hooks/useAuth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    user: { id: 10 },
    openLoginRequired: vi.fn(),
  }),
}));

const sampleLocation: LocationDetail = {
  id: 21,
  name: "Studio Quận 3",
  owner: { id: 5, fullName: "Chủ Studio", phoneNumber: "0909111222" },
  quantity: 5,
  price: 1000000,
  hourlyPrice: 200000,
  nightlyPrice: 1000000,
  minHours: 2,
  bufferMinutes: 30,
  priceUnit: "VND",
  area: 50,
  maxGuestCount: 6,
  averageRating: 4.8,
  isFavourite: false,
  createdAt: "2026-12-01T00:00:00.000Z",
  address: { id: 1, fullAddress: "Quận 3, TP.HCM", lat: 10.78, lng: 106.68 },
  type: { id: 1, name: "Studio", code: "STUDIO", typeUnit: "phòng" },
  media: [],
  services: [],
};

describe("LocationBookingSummary (streamlined sticky UX)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useBookingStore.getState().resetBooking();
    sessionStorage.clear();
  });

  const renderSummary = (isOwner = false) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <AntdApp>
          <MemoryRouter>
            <LocationBookingSummary isOwner={isOwner} location={sampleLocation} />
          </MemoryRouter>
        </AntdApp>
      </QueryClientProvider>,
    );
  };

  it("auto-checks NIGHTLY availability without manual check button and shows total + 15% deposit", async () => {
    const tomorrow = dayjs().add(2, "day").format("YYYY-MM-DD");
    const checkout = dayjs().add(4, "day").format("YYYY-MM-DD");

    useBookingStore.getState().setLocationId(21);
    useBookingStore.getState().setBookingType("NIGHTLY");
    useBookingStore.getState().setDates(tomorrow, checkout);
    useBookingStore.getState().setRooms(2);

    const availSpy = vi
      .spyOn(locationApi, "getAvailableRoomsDetail")
      .mockResolvedValue({
        availableRooms: 4,
        bookingType: "NIGHTLY",
        unitPrice: 1000000,
        durationUnits: 2,
        roomCount: 2,
        estimatedTotal: 4000000,
        depositAmount: 600000,
      });

    renderSummary();

    expect(
      screen.queryByRole("button", { name: "Kiểm tra số lượng trống" }),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(availSpy).toHaveBeenCalledWith({
        locationId: 21,
        bookingType: "NIGHTLY",
        startDate: tomorrow,
        endDate: checkout,
        roomCount: 2,
      });
    });

    expect(await screen.findByText(/Số lượng còn trống: 4/)).toBeInTheDocument();
    expect(screen.getAllByText(/4\.000\.000|4,000,000/).length).toBeGreaterThan(0);
    expect(screen.getByText(/600\.000|600,000/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đặt ngay" })).toBeEnabled();
  });

  it("disables booking button when availableRooms is 0", async () => {
    const start = dayjs().add(1, "day").hour(10).minute(0).second(0).millisecond(0).toISOString();
    const end = dayjs().add(1, "day").hour(13).minute(0).second(0).millisecond(0).toISOString();

    useBookingStore.getState().setLocationId(21);
    useBookingStore.getState().setBookingType("HOURLY");
    useBookingStore.getState().setHourlyRange(start, end);
    useBookingStore.getState().setRooms(1);

    vi.spyOn(locationApi, "getAvailableRoomsDetail").mockResolvedValue({
      availableRooms: 0,
      bookingType: "HOURLY",
      unitPrice: 200000,
      durationUnits: 3,
      roomCount: 1,
      estimatedTotal: 600000,
      depositAmount: 90000,
    });

    renderSummary();

    expect(
      await screen.findByText(/Đã hết phòng trong khung thời gian này/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đặt ngay" })).toBeDisabled();
  });

  it("surfaces Vietnamese API validation error when availability check fails", async () => {
    const tomorrow = dayjs().add(2, "day").format("YYYY-MM-DD");
    const checkout = dayjs().add(3, "day").format("YYYY-MM-DD");

    useBookingStore.getState().setLocationId(21);
    useBookingStore.getState().setBookingType("NIGHTLY");
    useBookingStore.getState().setDates(tomorrow, checkout);
    useBookingStore.getState().setRooms(1);

    const err = new AxiosError(
      "Bad Request",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        data: { message: "Khung thời gian đã chọn không hợp lệ." },
        status: 400,
        statusText: "Bad Request",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
      },
    );
    vi.spyOn(locationApi, "getAvailableRoomsDetail").mockRejectedValue(err);

    renderSummary();

    expect(
      await screen.findByText("Khung thời gian đã chọn không hợp lệ."),
    ).toBeInTheDocument();
    const bookBtn = screen.getByRole("button", { name: "Đặt ngay" });
    expect(bookBtn).toBeDisabled();
    await userEvent.setup().click(bookBtn);
  });
});
