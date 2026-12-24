import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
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
  owner: { id: 1, fullName: "Owner" },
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

type PreviewParams = Parameters<typeof locationApi.getAvailableRoomsPreview>[0];

/** Answers the preview with the rooms free in each window, by its start. */
const mockPreview = (roomsAt: (start: dayjs.Dayjs, params: PreviewParams) => number) =>
  vi
    .spyOn(locationApi, "getAvailableRoomsPreview")
    .mockImplementation(async (params) =>
      Array.from({ length: params.count }, (_, index) =>
        roomsAt(
          dayjs(params.from).add(index, params.bookingType === "HOURLY" ? "hour" : "day"),
          params,
        ),
      ),
    );

const renderCalendar = (location = sampleLocation) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <LocationAvailabilityCalendar location={location} />
    </QueryClientProvider>,
  );
};

describe("LocationAvailabilityCalendar multi-day & multi-hour selection", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useBookingStore.getState().resetBooking();
    mockPreview(() => 3);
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
    expect(
      await screen.findByText(/Chọn ngày trả phòng \(mặc định 1 đêm\)/),
    ).toBeInTheDocument();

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

  const iso = (d: dayjs.Dayjs) => d.format("YYYY-MM-DD");
  const row = (d: dayjs.Dayjs) =>
    screen.findByRole("button", { name: new RegExp(`^${d.format("DD/MM")}`) });
  const cell = (container: HTMLElement, d: dayjs.Dayjs) =>
    container.querySelector(`td[title="${iso(d)}"] .availability-card__cal-cell`);
  const mockFullNights = (...days: dayjs.Dayjs[]) =>
    mockPreview((start) => (days.some((d) => iso(d) === iso(start)) ? 0 : 3));

  it("asks for all nights at once, and for all hours at once", async () => {
    const preview = mockPreview(() => 3);
    renderCalendar();
    await within(await row(dayjs().add(1, "day"))).findByText("Còn 3 phòng");
    expect(preview).toHaveBeenCalledTimes(1);
    expect(preview).toHaveBeenCalledWith({
      locationId: 33,
      bookingType: "NIGHTLY",
      from: iso(dayjs()),
      count: 14,
    });

    const tomorrow = dayjs().add(1, "day").hour(9).startOf("hour");
    act(() => {
      useBookingStore.getState().setBookingType("HOURLY");
      useBookingStore
        .getState()
        .setHourlyRange(tomorrow.toISOString(), tomorrow.add(2, "hour").toISOString());
    });
    await screen.findByRole("button", { name: /22:00 - 23:00/ });
    await waitFor(() => expect(preview).toHaveBeenCalledTimes(2));
    expect(preview.mock.calls[1][0]).toMatchObject({
      bookingType: "HOURLY",
      count: 15,
      hours: 2,
    });
  });

  it("starts the list today and only marks the saved range", async () => {
    const start = dayjs().add(2, "day");
    useBookingStore.getState().setLocationId(33);
    useBookingStore.getState().setDates(iso(start), iso(start.add(1, "day")));
    const { container } = renderCalendar();

    expect(
      screen.getByText(new RegExp(`14 ngày từ ${dayjs().format("DD/MM/YYYY")}`)),
    ).toBeInTheDocument();
    expect(within(await row(start)).getByText("Nhận phòng")).toBeInTheDocument();
    expect(
      within(await row(start.add(1, "day"))).getByText("Trả phòng"),
    ).toBeInTheDocument();
    expect(container.querySelectorAll(".is-start")).toHaveLength(1);
  });

  it("anchors the list on a saved date beyond the first 14 days", () => {
    const start = dayjs().add(20, "day");
    useBookingStore.getState().setLocationId(33);
    useBookingStore.getState().setDates(iso(start), iso(start.add(1, "day")));
    renderCalendar();
    expect(
      screen.getByText(new RegExp(`14 ngày từ ${start.format("DD/MM/YYYY")}`)),
    ).toBeInTheDocument();
  });

  it("ignores saved dates that belong to another location", () => {
    const start = dayjs().add(20, "day");
    useBookingStore.getState().setLocationId(99);
    useBookingStore.getState().setDates(iso(start), iso(start.add(1, "day")));
    renderCalendar();
    expect(
      screen.getByText(new RegExp(`14 ngày từ ${dayjs().format("DD/MM/YYYY")}`)),
    ).toBeInTheDocument();
  });

  it("navigates months and never goes before the current month", async () => {
    renderCalendar();
    const user = userEvent.setup();
    const title = (d: dayjs.Dayjs) => `Tháng ${d.month() + 1}, ${d.year()}`;

    expect(screen.getByText(title(dayjs()))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tháng trước" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Tháng sau" }));
    expect(screen.getByText(title(dayjs().add(1, "month")))).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tháng trước" }));
    expect(screen.getByText(title(dayjs()))).toBeInTheDocument();
  });

  it("shows a retry state instead of sold out when loading fails", async () => {
    const day = dayjs().add(1, "day");
    const spy = vi
      .spyOn(locationApi, "getAvailableRoomsPreview")
      .mockRejectedValue(new Error("network"));
    renderCalendar();
    const user = userEvent.setup();

    expect(within(await row(day)).queryByText("Hết phòng")).toBeNull();
    expect(await within(await row(day)).findByText(/Thử lại/)).toBeInTheDocument();
    spy.mockResolvedValue(Array(14).fill(3));
    await user.click(await row(day));
    expect(await within(await row(day)).findByText("Còn 3 phòng")).toBeInTheDocument();
    expect(useBookingStore.getState().startDate).toBeNull();
  });

  it("allows a sold-out day as check-out only, and not beyond it", async () => {
    const start = dayjs().add(1, "day");
    const full = dayjs().add(3, "day");
    mockFullNights(full);
    const { container } = renderCalendar();
    const user = userEvent.setup();

    expect(await within(await row(full)).findByText("Hết phòng")).toBeInTheDocument();
    expect(await row(full)).toBeDisabled();
    expect(cell(container, full)).toHaveClass("is-full");

    await user.click(await row(start));
    expect(await row(full)).toBeEnabled();
    expect(await row(full.add(1, "day"))).toBeDisabled();
    await user.click(await row(full));
    expect(useBookingStore.getState().startDate).toBe(iso(start));
    expect(useBookingStore.getState().endDate).toBe(iso(full));
  });

  it("blocks an earlier second day when a sold-out night lies in between", async () => {
    mockFullNights(dayjs().add(3, "day"));
    renderCalendar();
    const user = userEvent.setup();
    await screen.findByText("Hết phòng");
    await user.click(await row(dayjs().add(5, "day")));
    expect(await row(dayjs().add(2, "day"))).toBeDisabled();
    expect(await row(dayjs().add(4, "day"))).toBeEnabled();
  });

  it("previews hours with windows as long as the shortest stay", async () => {
    // As the API does: refuse short windows. Only 09:00-11:00 is free.
    mockPreview((start, { hours = 1 }) => {
      if (hours < 2) throw new Error("400");
      return start.hour() === 9 ? 3 : 0;
    });
    useBookingStore.getState().setBookingType("HOURLY");
    const tomorrow = dayjs().add(1, "day").hour(9).startOf("hour");
    useBookingStore
      .getState()
      .setHourlyRange(
        tomorrow.toISOString(),
        tomorrow.add(2, "hour").toISOString(),
      );
    renderCalendar();
    const slot = (label: RegExp) => screen.findByRole("button", { name: label });
    await waitFor(async () =>
      expect(await slot(/09:00 - 10:00/)).toHaveTextContent("Còn 3 phòng"),
    );
    // The last hour of a free window can be picked as its end.
    // Picking it, once or twice, takes that window and not a full one.
    const user = userEvent.setup();
    for (let click = 0; click < 2; click += 1) {
      await user.click(await slot(/10:00 - 11:00/));
      const { startTime, endTime } = useBookingStore.getState();
      expect([dayjs(startTime).hour(), dayjs(endTime).hour()]).toEqual([9, 11]);
    }
    expect(await slot(/11:00 - 12:00/)).toHaveTextContent("Hết phòng");
    expect(await slot(/22:00 - 23:00/)).toHaveTextContent("Hết phòng");
    expect(screen.queryByText(/Không tải được/)).toBeNull();
  });

  it("loads only the new days, and keeps the first ones when that fails", async () => {
    const full = dayjs().add(3, "day");
    const preview = mockFullNights(full);
    renderCalendar();
    const user = userEvent.setup();
    expect(await within(await row(full)).findByText("Hết phòng")).toBeInTheDocument();

    preview.mockRejectedValue(new Error("network"));
    await user.click(screen.getByRole("button", { name: "Xem thêm 14 ngày" }));
    const later = dayjs().add(15, "day");
    expect(await within(await row(later)).findByText(/Thử lại/)).toBeInTheDocument();
    expect(preview.mock.lastCall?.[0]).toMatchObject({
      from: iso(dayjs().add(14, "day")),
      count: 14,
    });
    expect(within(await row(full)).getByText("Hết phòng")).toBeInTheDocument();
  });

  it("offers hours only for an hourly-only place", () => {
    renderCalendar({ ...sampleLocation, price: 200000, nightlyPrice: null });
    expect(screen.getByText("Ngày thuê")).toBeInTheDocument();
    expect(screen.queryByText("Thuê theo đêm")).toBeNull();
    expect(
      vi
        .mocked(locationApi.getAvailableRoomsPreview)
        .mock.calls.some(([params]) => params.bookingType === "NIGHTLY"),
    ).toBe(false);
  });

  it("leaves the room count to the booking summary", () => {
    renderCalendar();
    expect(screen.queryByLabelText("Số phòng muốn đặt")).toBeNull();
  });
});
