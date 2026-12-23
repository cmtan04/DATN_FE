import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userApi } from "../api/user.api";
import type { NotificationItem, NotificationList } from "../type";
import {
  notificationsQueryKeys,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "./useNotifications";

const notice = (
  id: number,
  userId = 7,
  isRead = false,
): NotificationItem => ({
  id,
  userId,
  type: "PAYMENT_SUCCEEDED",
  title: `Thông báo #${id}`,
  message: "Thanh toán thành công",
  isRead,
  createdAt: "2026-12-18T10:00:00.000Z",
  updatedAt: "2026-12-18T10:00:00.000Z",
});

const createWrapper = (client: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };

describe("useNotifications & useMarkNotificationRead (UC-02.1 & UC-02.2)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    onlineManager.setOnline(true);
  });

  it("scopes cache keys by userId without accessToken", () => {
    expect(notificationsQueryKeys.me(7)).toEqual(["notifications", "me", 7]);
    expect(notificationsQueryKeys.me(8)).toEqual(["notifications", "me", 8]);
    expect(notificationsQueryKeys.me(undefined)).toEqual(["notifications", "me", null]);
  });

  it("marks unread notification as read once and decrements unreadCount", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const initial: NotificationList = { items: [notice(1, 7, false)], unreadCount: 1 };
    const listSpy = vi
      .spyOn(userApi, "listNotifications")
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce({ items: [notice(1, 7, true)], unreadCount: 0 });
    vi.spyOn(userApi, "markNotificationRead").mockResolvedValue(notice(1, 7, true));

    const { result } = renderHook(
      () => ({
        list: useNotifications(true, 7),
        mark: useMarkNotificationRead(7),
      }),
      { wrapper: createWrapper(client) },
    );

    await waitFor(() => expect(result.current.list.data?.unreadCount).toBe(1));

    await act(async () => {
      const ok = await result.current.mark.mutateAsync(1);
      expect(ok).toBe(true);
    });

    await waitFor(() => expect(result.current.list.data?.unreadCount).toBe(0));
    expect(result.current.list.data?.items[0]?.isRead).toBe(true);
    expect(listSpy).toHaveBeenCalledTimes(2);
  });

  it("resyncs list on 403/404 and preserves state on network error", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const listSpy = vi
      .spyOn(userApi, "listNotifications")
      .mockResolvedValueOnce({ items: [notice(2, 7, false)], unreadCount: 1 })
      .mockResolvedValueOnce({ items: [], unreadCount: 0 });
    const err404 = new AxiosError(
      "Not Found",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      { status: 404, statusText: "Not Found", headers: new AxiosHeaders(), config: { headers: new AxiosHeaders() }, data: {} },
    );
    const markSpy = vi
      .spyOn(userApi, "markNotificationRead")
      .mockRejectedValueOnce(err404)
      .mockRejectedValueOnce(new Error("Network Error"));

    const { result } = renderHook(
      () => ({
        list: useNotifications(true, 7),
        mark: useMarkNotificationRead(7),
      }),
      { wrapper: createWrapper(client) },
    );

    await waitFor(() => expect(result.current.list.data?.unreadCount).toBe(1));

    await expect(
      act(() => result.current.mark.mutateAsync(2)),
    ).rejects.toThrow();

    await waitFor(() => expect(listSpy).toHaveBeenCalledTimes(2));
    expect(result.current.list.data?.items).toEqual([]);

    await expect(
      act(() => result.current.mark.mutateAsync(2)),
    ).rejects.toThrow("Network Error");
    expect(markSpy).toHaveBeenCalledTimes(2);
    expect(listSpy).toHaveBeenCalledTimes(2);
  });

  it("ignores stale mutation response after query cache is cleared on logout", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.spyOn(userApi, "listNotifications").mockResolvedValue({
      items: [notice(3, 7, false)],
      unreadCount: 1,
    });

    let resolvePatch!: (value: NotificationItem) => void;
    vi.spyOn(userApi, "markNotificationRead").mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePatch = resolve;
        }),
    );

    const { result } = renderHook(
      () => ({
        list: useNotifications(true, 7),
        mark: useMarkNotificationRead(7),
      }),
      { wrapper: createWrapper(client) },
    );

    await waitFor(() => expect(result.current.list.data?.unreadCount).toBe(1));

    let mutationPromise!: Promise<boolean>;
    act(() => {
      mutationPromise = result.current.mark.mutateAsync(3);
    });

    await waitFor(() => expect(resolvePatch).toBeTypeOf("function"));
    client.clear();

    await act(async () => {
      resolvePatch(notice(3, 7, true));
      await expect(mutationPromise).resolves.toBe(false);
    });

    expect(client.getQueryData(notificationsQueryKeys.me(7))).toBeUndefined();
  });

  it("loads older notifications and keeps them after a read and a refetch", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const pageOf = (page: number) =>
      page === 1
        ? Array.from({ length: 100 }, (_, i) => notice(150 - i))
        : // The first one repeats page 1: a new notification pushed it down.
          Array.from({ length: 51 }, (_, i) => notice(51 - i));
    const listSpy = vi
      .spyOn(userApi, "listNotifications")
      .mockImplementation(async (_signal, page = 1) => ({ items: pageOf(page), unreadCount: 150 }));
    vi.spyOn(userApi, "markNotificationRead").mockResolvedValue(notice(3, 7, true));

    const { result } = renderHook(
      () => ({ list: useNotifications(true, 7), mark: useMarkNotificationRead(7) }),
      { wrapper: createWrapper(client) },
    );
    await waitFor(() => expect(result.current.list.data?.items).toHaveLength(100));
    expect(result.current.list.hasOlder).toBe(true);

    await act(async () => {
      expect(await result.current.list.loadOlder()).toBe(true);
    });
    await waitFor(() => expect(result.current.list.data?.items).toHaveLength(150));
    expect(result.current.list.hasOlder).toBe(false);

    listSpy.mockClear();
    await act(() => result.current.mark.mutateAsync(3));
    await waitFor(() => expect(listSpy).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(result.current.list.data?.items).toHaveLength(150);
  });

  it("keeps the list and offers older notifications again when loading them fails", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.spyOn(userApi, "listNotifications").mockImplementation(async (_signal, page = 1) => {
      if (page > 1) throw new Error("Network Error");
      return { items: Array.from({ length: 100 }, (_, i) => notice(150 - i)), unreadCount: 150 };
    });
    const { result } = renderHook(() => useNotifications(true, 7), {
      wrapper: createWrapper(client),
    });
    await waitFor(() => expect(result.current.hasOlder).toBe(true));

    await act(async () => {
      expect(await result.current.loadOlder()).toBe(false);
    });

    await waitFor(() => expect(result.current.isError).toBe(false));
    expect(result.current.data?.items).toHaveLength(100);
    expect(result.current.hasOlder).toBe(true);
  });

  it("still offers older ones when a full page repeats an item", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.spyOn(userApi, "listNotifications").mockImplementation(async (_signal, page = 1) => ({
      items: Array.from({ length: 100 }, (_, i) => notice((page === 1 ? 300 : 201) - i)),
      unreadCount: 250,
    }));
    const { result } = renderHook(() => useNotifications(true, 7), {
      wrapper: createWrapper(client),
    });
    await waitFor(() => expect(result.current.hasOlder).toBe(true));
    await act(() => result.current.loadOlder());
    await waitFor(() => expect(result.current.data?.items).toHaveLength(199));
    expect(result.current.hasOlder).toBe(true);
  });

  const setupMarkAll = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const key = notificationsQueryKeys.me(7);
    client.setQueryData<NotificationList>(key, {
      items: [notice(1)],
      unreadCount: 130,
      pages: 1,
      hasOlder: true,
    });
    const { result } = renderHook(() => useMarkAllNotificationsRead(7), {
      wrapper: createWrapper(client),
    });
    let resolve!: () => void;
    let reject!: () => void;
    const request = vi.spyOn(userApi, "markAllNotificationsRead").mockImplementation(
      () =>
        new Promise((yes, no) => {
          resolve = () => yes({ updated: 130 });
          reject = () => no(new AxiosError());
        }),
    );
    return { client, key, result, request, resolve: () => resolve(), reject: () => reject() };
  };

  it("marks all once confirmed and leaves later arrivals unread", async () => {
    const { client, key, result, request, resolve } = setupMarkAll();
    const before = client.getQueryData<NotificationList>(key)!;

    await act(async () => {
      const pending = result.current.mutateAsync();
      await Promise.resolve();
      expect(client.getQueryData(key)).toEqual(before);
      client.setQueryData(key, { ...before, items: [notice(2), notice(1)], unreadCount: 131 });
      resolve();
      await expect(pending).resolves.toBe(true);
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(key)).toEqual({
      ...before,
      items: [notice(2), notice(1, 7, true)],
      unreadCount: 1,
    });
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it.each([undefined, {}, { updated: -1 }, { updated: "3" }])(
    "keeps everything unread when marking all answers %j",
    async (answer) => {
      const { client, key, result, request } = setupMarkAll();
      const before = client.getQueryData(key);
      request.mockResolvedValue(answer as { updated: number });
      await act(async () => {
        await expect(result.current.mutateAsync()).rejects.toThrow();
      });
      expect(client.getQueryData(key)).toEqual(before);
    },
  );

  it("fails at once when marking all offline, instead of waiting for the network", async () => {
    const { client, key, result, request } = setupMarkAll();
    const before = client.getQueryData(key);
    const error = new AxiosError("Network Error");
    request.mockRejectedValue(error);
    onlineManager.setOnline(false);
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toBe(error);
    });
    expect(client.getQueryData(key)).toEqual(before);
  });

  it.each(["resolve", "reject"] as const)(
    "ignores a prior session's mark all that ends in %s, for the same account too",
    async (end) => {
      const { client, key, result, ...request } = setupMarkAll();
      const before = client.getQueryData(key);
      await act(async () => {
        const pending = result.current.mutateAsync();
        await Promise.resolve();
        client.clear();
        client.setQueryData(key, before);
        request[end]();
        await expect(pending).resolves.toBe(false);
      });
      expect(client.getQueryData(key)).toEqual(before);
    },
  );
});
