import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { userApi } from "../api/user.api";
import type { NotificationList } from "../type";

export const notificationsQueryKeys = {
  me: (userId?: number) => ["notifications", "me", userId ?? null] as const,
};

export const useNotifications = (enabled = true, userId?: number) =>
  useQuery({
    queryKey: notificationsQueryKeys.me(userId),
    enabled: enabled && userId !== undefined,
    retry: false,
    queryFn: async ({ signal }) => {
      const data = await userApi.listNotifications(signal);
      if (
        !Array.isArray(data?.items) ||
        data.items.some((item) => item?.userId !== userId) ||
        !Number.isSafeInteger(data.unreadCount) ||
        data.unreadCount < 0
      ) {
        throw new Error("Invalid notification list");
      }
      return data;
    },
  });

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
