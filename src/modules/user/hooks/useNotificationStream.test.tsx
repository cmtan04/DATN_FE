import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTH_TOKEN_REFRESHED_EVENT } from "@shared/services/axiosClient";
import * as authStorage from "@shared/services/auth.storage";
import type { NotificationItem, NotificationList } from "../type";
import { notificationsQueryKeys } from "./useNotifications";
import { useNotificationStream } from "./useNotificationStream";

class MockEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static instances: MockEventSource[] = [];

  readonly url: string;
  readyState = MockEventSource.CONNECTING;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  close = vi.fn(() => {
    this.readyState = MockEventSource.CLOSED;
  });

  constructor(url: string) {
    this.url = url;
    MockEventSource.instances.push(this);
  }
}

const notice = (id: number, userId = 10, createdAt = "2026-12-18T10:00:00.000Z"): NotificationItem => ({
  id,
  userId,
  type: "BOOKING_CREATED",
  title: `Đặt phòng #${id}`,
  message: "Đặt phòng thành công",
  isRead: false,
  createdAt,
  updatedAt: createdAt,
});

const createWrapper = (client: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };

describe("useNotificationStream (UC-02.3)", () => {
  beforeEach(() => {
    MockEventSource.instances = [];
    vi.stubGlobal("EventSource", MockEventSource);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("connects with audience=client, merges newest-first without duplicates, and ignores wrong user/malformed events", async () => {
    vi.spyOn(authStorage, "getAccessToken").mockReturnValue("tok-1");
    const client = new QueryClient();
    const key = notificationsQueryKeys.me(10);
    client.setQueryData<NotificationList>(key, {
      items: [notice(1, 10, "2026-12-18T09:00:00.000Z")],
      unreadCount: 1,
    });
    const cancelSpy = vi.spyOn(client, "cancelQueries");
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    renderHook(() => useNotificationStream({ enabled: true, userId: 10 }), {
      wrapper: createWrapper(client),
    });

    expect(MockEventSource.instances).toHaveLength(1);
    const source = MockEventSource.instances[0];
    const url = new URL(source.url);
    expect(url.pathname).toBe("/notifications/stream/10");
    expect(url.searchParams.get("token")).toBe("tok-1");
    expect(url.searchParams.get("audience")).toBe("client");

    await act(async () => {
      source.onopen?.();
    });
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      await source.onmessage?.({ data: "not-json" } as MessageEvent<string>);
      await source.onmessage?.({ data: JSON.stringify(notice(99, 999)) } as MessageEvent<string>);
      await source.onmessage?.({
        data: JSON.stringify(notice(2, 10, "2026-12-18T10:05:00.000Z")),
      } as MessageEvent<string>);
      await source.onmessage?.({
        data: JSON.stringify(notice(2, 10, "2026-12-18T10:05:00.000Z")),
      } as MessageEvent<string>);
    });

    const data = client.getQueryData<NotificationList>(key);
    expect(data?.items.map((item) => item.id)).toEqual([2, 1]);
    expect(data?.unreadCount).toBe(2);
  });

  it("resyncs once on terminal CLOSED error, reconnects on token refresh, and closes on cleanup", async () => {
    const tokenSpy = vi.spyOn(authStorage, "getAccessToken").mockReturnValue("tok-1");
    const client = new QueryClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    const { unmount } = renderHook(
      () => useNotificationStream({ enabled: true, userId: 10 }),
      { wrapper: createWrapper(client) },
    );

    const first = MockEventSource.instances[0];
    await act(async () => {
      first.readyState = MockEventSource.CLOSED;
      first.onerror?.();
      first.onerror?.();
    });
    expect(invalidateSpy).toHaveBeenCalledTimes(1);

    tokenSpy.mockReturnValue("tok-2");
    await act(async () => {
      window.dispatchEvent(new CustomEvent(AUTH_TOKEN_REFRESHED_EVENT));
    });

    expect(first.close).toHaveBeenCalledTimes(1);
    expect(MockEventSource.instances).toHaveLength(2);
    expect(new URL(MockEventSource.instances[1].url).searchParams.get("token")).toBe("tok-2");

    const second = MockEventSource.instances[1];
    unmount();
    expect(second.close).toHaveBeenCalledTimes(1);
  });
});
