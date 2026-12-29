import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getAccessToken } from "@shared/services/auth.storage";
import { AUTH_TOKEN_REFRESHED_EVENT } from "@shared/services/axiosClient";
import {
  MOCK_SSE_EVENT,
  isMockModeEnabled,
  type MockSsePayload,
} from "@shared/services/mock/mockConfig";
import type { NotificationItem, NotificationList } from "../type";
import { notificationsQueryKeys } from "./useNotifications";

/**
 * ponytail: a notice sent between the list and the stream of a page load shows
 * up with the next load, notice or reconnect. Have the API replay it if needed.
 */
const JUST_LOADED_MS = 1_000;

interface UseNotificationStreamParams {
  enabled: boolean;
  userId?: number;
}

export const useNotificationStream = ({
  enabled,
  userId,
}: UseNotificationStreamParams) => {
  const client = useQueryClient();
  const [tokenRevision, setTokenRevision] = useState(0);
  const openedForRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const handleTokenRefreshed = () => {
      setTokenRevision((prev) => prev + 1);
    };

    window.addEventListener(AUTH_TOKEN_REFRESHED_EVENT, handleTokenRefreshed);
    return () => {
      window.removeEventListener(
        AUTH_TOKEN_REFRESHED_EVENT,
        handleTokenRefreshed,
      );
    };
  }, []);

  useEffect(() => {
    const token = getAccessToken();

    if (!enabled || !userId || !token) {
      return;
    }

    const queryKey = notificationsQueryKeys.me(userId);
    const scope = { queryKey, exact: true } as const;

    if (isMockModeEnabled()) {
      const handleMockEvent = (evt: Event) => {
        const payload = (evt as CustomEvent<MockSsePayload>).detail;
        if (payload?.channel !== "notification") return;
        const notification = parseNotification(JSON.stringify(payload.data));
        if (!notification) return;
        client.setQueryData<NotificationList>(queryKey, (current) => {
          if (!current) {
            return { items: [notification], unreadCount: notification.isRead ? 0 : 1 };
          }
          if (current.items.some((item) => item.id === notification.id)) {
            return current;
          }
          return {
            ...current,
            items: [notification, ...current.items],
            unreadCount: current.unreadCount + (notification.isRead ? 0 : 1),
          };
        });
      };
      window.addEventListener(MOCK_SSE_EVENT, handleMockEvent);
      return () => {
        window.removeEventListener(MOCK_SSE_EVENT, handleMockEvent);
      };
    }

    const eventSource = new EventSource(buildNotificationStreamUrl(userId, token));
    let active = true;
    let terminalProbeStarted = false;

    const reconcile = async () => {
      if (!active) return;
      await client.cancelQueries(scope);
      if (active) await client.invalidateQueries(scope);
    };

    eventSource.onopen = () => {
      const isFirst = openedForRef.current !== userId;
      openedForRef.current = userId;
      const list = client.getQueryState(queryKey);
      const hasJustLoaded =
        list?.fetchStatus === "fetching" ||
        (list?.status === "success" &&
          Date.now() - list.dataUpdatedAt < JUST_LOADED_MS);
      // A page load asks for the list and the stream together: once is enough.
      if (isFirst && hasJustLoaded) return;
      void reconcile();
    };

    eventSource.onerror = () => {
      if (eventSource.readyState === EventSource.CLOSED && !terminalProbeStarted) {
        terminalProbeStarted = true;
        void reconcile();
      }
    };

    eventSource.onmessage = async (event: MessageEvent<string>) => {
      if (!active) return;
      const notification = parseNotification(event.data);
      if (!notification || notification.userId !== userId) {
        return;
      }

      const cached = client.getQueryData<NotificationList>(queryKey);
      if (cached?.items.some((item) => item.id === notification.id)) {
        return;
      }

      // What the notice is about changed, so other pages load again when opened.
      void client.invalidateQueries({
        predicate: ({ queryKey: [root] }) => root !== "notifications",
        refetchType: "none",
      });
      if (notification.bookingCode) {
        void client.invalidateQueries({ queryKey: ["user-bookings"] });
      }

      await client.cancelQueries(scope);
      if (!active) return;

      client.setQueryData<NotificationList>(queryKey, (current) => {
        if (!current || current.items.some((item) => item.id === notification.id)) {
          return current;
        }

        return {
          ...current,
          items: [notification, ...current.items].sort(
            (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id,
          ),
          unreadCount: current.unreadCount + (notification.isRead ? 0 : 1),
        };
      });
      void client.invalidateQueries(scope);
    };

    return () => {
      active = false;
      eventSource.close();
    };
  }, [client, enabled, tokenRevision, userId]);
};

const buildNotificationStreamUrl = (userId: number, token: string) => {
  const baseURL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
  const url = new URL(
    `${baseURL}/notifications/stream/${userId}`,
    window.location.origin,
  );

  url.searchParams.set("token", token);
  url.searchParams.set("audience", "client");

  return url.toString();
};

const parseNotification = (rawData: string): NotificationItem | null => {
  try {
    const value: unknown = JSON.parse(rawData);
    return isNotificationItem(value) ? value : null;
  } catch {
    return null;
  }
};

const isNotificationItem = (value: unknown): value is NotificationItem => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const notification = value as Partial<NotificationItem>;

  return (
    typeof notification.id === "number" &&
    Number.isSafeInteger(notification.id) &&
    notification.id >= 1 &&
    typeof notification.userId === "number" &&
    typeof notification.type === "string" &&
    typeof notification.title === "string" &&
    typeof notification.message === "string" &&
    typeof notification.isRead === "boolean" &&
    typeof notification.createdAt === "string" &&
    Number.isFinite(Date.parse(notification.createdAt)) &&
    typeof notification.updatedAt === "string" &&
    Number.isFinite(Date.parse(notification.updatedAt))
  );
};
