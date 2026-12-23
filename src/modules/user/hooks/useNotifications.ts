import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { userApi } from "../api/user.api";
import type { NotificationList } from "../type";

export const notificationsQueryKeys = {
  me: (userId?: number) => ["notifications", "me", userId ?? null] as const,
};

/** The server sends this many per page. */
const PAGE_SIZE = 100;

export const useNotifications = (enabled = true, userId?: number) => {
  const client = useQueryClient();
  const queryKey = notificationsQueryKeys.me(userId);

  const query = useQuery({
    queryKey,
    enabled: enabled && userId !== undefined,
    retry: false,
    queryFn: async ({ signal }): Promise<NotificationList> => {
      const pages = client.getQueryData<NotificationList>(queryKey)?.pages ?? 1;
      const lists = await Promise.all(
        Array.from({ length: pages }, (_, index) =>
          userApi.listNotifications(signal, index + 1),
        ),
      );
      if (
        lists.some(
          (list) =>
            !Array.isArray(list?.items) ||
            list.items.some((item) => item?.userId !== userId) ||
            !Number.isSafeInteger(list.unreadCount) ||
            list.unreadCount < 0,
        )
      ) {
        throw new Error("Invalid notification list");
      }
      // A new notification moves others to the next page, so ids can repeat.
      const byId = new Map(
        lists.flatMap(({ items }) => items).map((item) => [item.id, item]),
      );
      return {
        items: [...byId.values()],
        unreadCount: lists[0].unreadCount,
        pages,
        hasOlder: lists[pages - 1].items.length >= PAGE_SIZE,
      };
    },
  });

  const pages = query.data?.pages ?? 1;
  const setPages = (next: number) =>
    client.setQueryData<NotificationList>(
      queryKey,
      (current) => current && { ...current, pages: next },
    );

  return {
    ...query,
    hasOlder: query.data?.hasOlder ?? false,
    /** False when they could not be loaded; the list then stays as it was. */
    loadOlder: async () => {
      setPages(pages + 1);
      const { isError } = await query.refetch();
      if (isError) setPages(pages);
      return !isError;
    },
  };
};

export const useMarkNotificationRead = (userId?: number) => {
  const client = useQueryClient();
  const queryKey = notificationsQueryKeys.me(userId);
  const scope = { queryKey, exact: true } as const;

  return useMutation({
    mutationFn: async (notificationId: number) => {
      const cache = client.getQueryCache();
      const activeQuery = cache.find(scope);
      if (userId === undefined || !activeQuery) return false;
      const isCurrent = () => cache.find(scope) === activeQuery;

      try {
        const updated = await userApi.markNotificationRead(notificationId);
        if (!isCurrent()) return false;
        if (
          updated.id !== notificationId ||
          updated.userId !== userId ||
          !updated.isRead
        ) {
          throw new Error("Invalid notification read confirmation");
        }

        await client.cancelQueries(scope);
        if (!isCurrent()) return false;
        client.setQueryData<NotificationList>(queryKey, (current) => {
          const existing = current?.items.find((item) => item.id === notificationId);
          if (!current || !existing || existing.isRead) return current;
          return {
            ...current,
            items: current.items.map((item) =>
              item.id === notificationId ? updated : item,
            ),
            unreadCount: Math.max(0, current.unreadCount - 1),
          };
        });
        void client.invalidateQueries(scope);
        return true;
      } catch (error) {
        if (!isCurrent()) return false;
        if (isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0)) {
          await client.cancelQueries(scope);
          if (!isCurrent()) return false;
          void client.invalidateQueries(scope);
        }
        throw error;
      }
    },
  });
};

export const useMarkAllNotificationsRead = (userId?: number) => {
  const client = useQueryClient();
  const queryKey = notificationsQueryKeys.me(userId);
  const scope = { queryKey, exact: true } as const;

  return useMutation({
    // Offline, the default waits for the network and never reports an error.
    networkMode: "always",
    /** False when the session changed meanwhile; there is nothing to show then. */
    mutationFn: async () => {
      const cache = client.getQueryCache();
      const activeQuery = cache.find(scope);
      if (userId === undefined || !activeQuery) return false;
      // Logout clears the cache, even when the same account signs in again.
      const isCurrent = () => cache.find(scope) === activeQuery;
      const listed = new Set(
        client.getQueryData<NotificationList>(queryKey)?.items.map(({ id }) => id),
      );

      try {
        const result = await userApi.markAllNotificationsRead();
        if (!isCurrent()) return false;
        if (!Number.isSafeInteger(result?.updated) || result.updated < 0) {
          throw new Error("Invalid mark all confirmation");
        }

        await client.cancelQueries(scope);
        if (!isCurrent()) return false;
        client.setQueryData<NotificationList>(queryKey, (current) => {
          if (!current) return current;
          // One that arrived meanwhile may be newer than the server's update.
          const items = current.items.map((item) =>
            listed.has(item.id) ? { ...item, isRead: true } : item,
          );
          return {
            ...current,
            items,
            unreadCount: items.filter(({ isRead }) => !isRead).length,
          };
        });
        void client.invalidateQueries(scope);
        return true;
      } catch (error) {
        if (!isCurrent()) return false;
        throw error;
      }
    },
  });
};
