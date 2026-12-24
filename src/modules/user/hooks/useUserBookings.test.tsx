import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { userApi } from "../api/user.api";
import type { GetUserBookingsResponse, UserBookingItem } from "../type";
import { useUserBookings } from "./useUserBookings";

const booking = { id: 1, bookingCode: "BK-1" } as UserBookingItem;

const httpError = (status: number) =>
  new AxiosError("x", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { message: `lỗi ${status}` },
  });

const setup = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const list = vi.spyOn(userApi, "getUserBookings").mockResolvedValue({
    data: [booking],
    meta: { page: 1, limit: 6, total: 1, totalPages: 1 },
    summary: { allCount: 1, confirmedCount: 0, completedCount: 0, cancelledCount: 0 },
  } as GetUserBookingsResponse);
  const hook = renderHook(() => useUserBookings(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    ),
  });
  await waitFor(() => expect(hook.result.current.bookings).toHaveLength(1));
  list.mockClear();
  return { hook, list };
};

const account = {
  bankBin: "970436",
  accountNumber: "0123 456 789",
  accountHolder: "nguyen van a",
};

describe("useUserBookings follow-up actions", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it.each([400, 404, 409])(
    "reloads the list and keeps the cancel form when cancelling fails with %i",
    async (status) => {
      vi.spyOn(userApi, "cancelBooking").mockRejectedValue(httpError(status));
      const { hook, list } = await setup();

      act(() => hook.result.current.openCancel(booking));
      act(() => hook.result.current.handleConfirmCancel({ reason: "x", ...account }));

      await waitFor(() => expect(list).toHaveBeenCalled());
      expect(hook.result.current.cancelTarget).toBe(booking);
    },
  );

  it("reloads the list once after a cancellation", async () => {
    vi.spyOn(userApi, "cancelBooking").mockResolvedValue({
      message: "ok",
    } as Awaited<ReturnType<typeof userApi.cancelBooking>>);
    const { hook, list } = await setup();

    act(() => hook.result.current.openCancel(booking));
    act(() => hook.result.current.handleConfirmCancel({ reason: "x" }));

    await waitFor(() => expect(hook.result.current.cancelTarget).toBeNull());
    await waitFor(() => expect(hook.result.current.isFetching).toBe(false));
    expect(list).toHaveBeenCalledTimes(1);
  });

  it("asks once per filter, and always again when the page opens", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
    });
    const list = vi.spyOn(userApi, "getUserBookings").mockResolvedValue({
      data: [booking],
      meta: { page: 1, limit: 6, total: 1, totalPages: 1 },
    } as GetUserBookingsResponse);
    const open = () =>
      renderHook(() => useUserBookings(), {
        wrapper: ({ children }) => (
          <QueryClientProvider client={client}>
            <MemoryRouter>{children}</MemoryRouter>
          </QueryClientProvider>
        ),
      });
    const { result, unmount } = open();
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    for (const filter of [3, "all", 3, "all"] as const) {
      act(() => result.current.handleFilterChange(filter));
      await waitFor(() => expect(result.current.isFetching).toBe(false));
    }
    expect(list).toHaveBeenCalledTimes(2);

    unmount();
    open();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  });

  it("sends a cleaned refund account, then closes the form and reloads", async () => {
    const update = vi
      .spyOn(userApi, "updateRefundAccount")
      .mockResolvedValue({ bookingCode: "BK-1", refundStatus: "PENDING" });
    const { hook, list } = await setup();

    act(() => hook.result.current.openRefundAccount(booking));
    act(() => hook.result.current.handleConfirmRefundAccount(account));

    await waitFor(() => expect(hook.result.current.refundAccountTarget).toBeNull());
    expect(update.mock.calls[0][0]).toEqual({
      bookingCode: "BK-1",
      bankBin: "970436",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
    });
    expect(list).toHaveBeenCalled();
  });

  it.each([
    [400, true],
    [429, true],
    [404, false],
    [409, false],
  ])("after a %i on the refund account, form stays open: %s", async (status, staysOpen) => {
    vi.spyOn(userApi, "updateRefundAccount").mockRejectedValue(httpError(status));
    const { hook, list } = await setup();

    act(() => hook.result.current.openRefundAccount(booking));
    act(() => hook.result.current.handleConfirmRefundAccount(account));

    await waitFor(() => expect(hook.result.current.isUpdatingRefundAccount).toBe(false));
    await waitFor(() =>
      expect(hook.result.current.refundAccountTarget !== null).toBe(staysOpen),
    );
    expect(list.mock.calls.length > 0).toBe(!staysOpen);
  });

  it.each([
    [undefined, false],
    [400, true],
    [404, false],
    [409, false],
  ])("after a %s on the arrival claim, form stays open: %s", async (status, staysOpen) => {
    const claim = vi.spyOn(userApi, "claimArrival");
    if (status) claim.mockRejectedValue(httpError(status));
    else claim.mockResolvedValue({ bookingCode: "BK-1", status: 6, noShowState: "DISPUTED" });
    const { hook, list } = await setup();

    act(() => hook.result.current.openArrivalClaim(booking));
    act(() => hook.result.current.handleConfirmArrivalClaim("  Tôi đã đến lúc 14:00 "));

    await waitFor(() => expect(claim).toHaveBeenCalled());
    expect(claim.mock.calls[0][0]).toEqual({
      bookingCode: "BK-1",
      note: "Tôi đã đến lúc 14:00",
    });
    await waitFor(() => expect(hook.result.current.isClaimingArrival).toBe(false));
    await waitFor(() =>
      expect(hook.result.current.arrivalClaimTarget !== null).toBe(staysOpen),
    );
    expect(list.mock.calls.length > 0).toBe(!staysOpen);
  });
});

describe("useUserBookings opened from a notification", () => {
  it("opens the booking with fresh data, and again when clicked twice", async () => {
    vi.restoreAllMocks();
    const target = "/user/bookings?search=BK-1";
    const state = { openBooking: "BK-1" };
    const fresh = { ...booking, status: 2 } as unknown as UserBookingItem;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const list = (data: UserBookingItem[]) =>
      ({ data, meta: { page: 1, limit: 6, total: 1, totalPages: 1 } }) as GetUserBookingsResponse;
    // Cached from before the notification.
    client.setQueryData(
      ["user-bookings", { page: 1, limit: 6, status: undefined, search: "BK-1" }],
      list([booking]),
    );
    vi.spyOn(userApi, "getUserBookings").mockResolvedValue(list([fresh]));

    const { result } = renderHook(
      () => ({ page: useUserBookings(), navigate: useNavigate() }),
      {
        wrapper: ({ children }) => (
          <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={["/user/bookings"]}>{children}</MemoryRouter>
          </QueryClientProvider>
        ),
      },
    );
    expect(result.current.page.detailBooking).toBeNull();

    for (let click = 0; click < 2; click += 1) {
      act(() => {
        void client.invalidateQueries();
        result.current.navigate(target, { state });
      });
      await waitFor(() => expect(result.current.page.detailBooking).toEqual(fresh));
      act(() => result.current.page.closeDetail());
      expect(result.current.page.detailBooking).toBeNull();
    }
  });
});
