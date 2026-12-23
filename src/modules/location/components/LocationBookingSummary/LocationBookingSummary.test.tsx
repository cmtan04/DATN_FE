import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import dayjs from "dayjs";
import * as locationApi from "../../api/location.api";
import { useBookingStore } from "../../store/useBookingStore";
import { AuthContext } from "@shared/contexts/authContext";
import type { LocationDetail } from "../../types";
import { LocationBookingSummary } from "./index";

const mockLocation: LocationDetail = {
  id: 42,
  name: "Villa Test",
  description: "Nice",
  price: 1000000,
  nightlyPrice: 1000000,
  hourlyPrice: 200000,
  minHours: 2,
  bufferMinutes: 30,
  area: 80,
  quantity: 4,
  averageRating: 4.5,
  isActive: true,
  isLocked: false,
  isFavourite: false,
  owner: { id: 99, fullName: "Owner 99", phoneNumber: "0912345678" },
  address: { fullAddress: "123 Test St", province: "Hà Nội", district: "Tây Hồ" },
  type: { id: 1, name: "Villa", typeUnit: "phòng" },
  media: [],
  services: [],
} as unknown as LocationDetail;

const renderSummary = (
  isOwner: boolean,
  userRole = 1,
  location: LocationDetail = mockLocation,
) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthContext.Provider
          value={{
            user: { id: 7, email: "u@test.vn", userRole, profile: { fullName: "User 7" } },
            accessToken: "tok",
            isAuthenticated: true,
            isBootstrapping: false,
            isSigningIn: false,
            authError: "",
            signIn: vi.fn(),
            signOut: vi.fn(),
            setUser: vi.fn(),
            clearError: vi.fn(),
            openLoginRequired: vi.fn(),
            closeLoginRequired: vi.fn(),
          } as never}
        >
          <MemoryRouter initialEntries={["/locations/42"]}>
            <Routes>
              <Route
                path="/locations/:id"
                element={<LocationBookingSummary isOwner={isOwner} location={location} />}
              />
              <Route path="/locations/:id/booking" element={<div>Booking Page</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("LocationBookingSummary (UC-04.1 US1)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useBookingStore.getState().resetBooking();
    vi.spyOn(locationApi, "getAvailableRoomsDetail").mockResolvedValue({
      availableRooms: 3,
      bookingType: "NIGHTLY",
      unitPrice: 1000000,
      durationUnits: 2,
      roomCount: 1,
      estimatedTotal: 2000000,
      depositAmount: 300000,
    });
  });

  it("blocks self-booking when isOwner is true", () => {
    renderSummary(true);
    const btn = screen.getByRole("button", { name: /Không thể tự đặt cơ sở của mình/i });
    expect(btn).toBeDisabled();
  });

  it("allows Owner-as-booker to create booking and persists server depositAmount and holdExpiresAt", async () => {
    const user = userEvent.setup();
    const start = dayjs().add(5, "day").format("YYYY-MM-DD");
    const end = dayjs().add(7, "day").format("YYYY-MM-DD");
    useBookingStore.getState().setLocationId(42);
    useBookingStore.getState().setBookingType("NIGHTLY");
    useBookingStore.getState().setDates(start, end);

    const createSpy = vi.spyOn(locationApi, "createBooking").mockResolvedValueOnce({
      id: 101,
      bookingCode: "BK-US1",
      bookingType: "NIGHTLY",
      locationId: 42,
      startDate: start,
      endDate: end,
      roomNumber: 1,
      status: 0,
      totalAmount: 2100000,
      depositAmount: 315000,
      holdExpiresAt: "2030-05-01T10:10:00.000Z",
      currency: "VND",
    });

    renderSummary(false, 1);

    const btn = await screen.findByRole("button", { name: "Đặt ngay" });
    await waitFor(() => expect(btn).toBeEnabled());
    await user.click(btn);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Booking Page")).toBeInTheDocument();
    });

    const state = useBookingStore.getState();
    expect(state.bookingCode).toBe("BK-US1");
    expect(state.totalAmount).toBe(2100000);
    expect(state.deposit).toBe(315000);
    expect(state.holdExpiresAt).toBe("2030-05-01T10:10:00.000Z");
  });

  it("books an hourly-only place by the hour, never by the night", async () => {
    const hourlyOnly = {
      ...mockLocation,
      id: 43,
      price: 200000,
      nightlyPrice: null,
    };
    renderSummary(false, 1, hourlyOnly);
    // The booking page reads the type from the store, so it must match too.
    await waitFor(() =>
      expect(useBookingStore.getState().bookingType).toBe("HOURLY"),
    );
    expect(screen.getByText("/ giờ")).toBeInTheDocument();
    expect(screen.queryByText("/ đêm")).toBeNull();
  });

  it("drops a saved nightly choice for a place that became hourly-only", async () => {
    useBookingStore.getState().setLocationId(42);
    useBookingStore.getState().setBookingType("NIGHTLY");
    renderSummary(false, 1, { ...mockLocation, nightlyPrice: null });
    await waitFor(() =>
      expect(useBookingStore.getState().bookingType).toBe("HOURLY"),
    );
  });

  it("keeps Đặt ngay enabled when selecting the same consecutive date range twice", async () => {
    const start = dayjs().add(5, "day").format("YYYY-MM-DD");
    const end = dayjs().add(6, "day").format("YYYY-MM-DD");
    useBookingStore.getState().setLocationId(42);
    useBookingStore.getState().setBookingType("NIGHTLY");
    useBookingStore.getState().setDates(start, end);

    renderSummary(false, 1);

    const btn = await screen.findByRole("button", { name: "Đặt ngay" });
    await waitFor(() => expect(btn).toBeEnabled());
    expect(useBookingStore.getState().isSearched).toBe(true);

    // Simulate clicking the consecutive checkout day again (same range)
    useBookingStore.getState().setDates(start, end);
    expect(useBookingStore.getState().isSearched).toBe(true);
    expect(btn).toBeEnabled();
  });
});
