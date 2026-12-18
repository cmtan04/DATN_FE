import { axiosClient } from "@shared/services/axiosClient";
import { USER_ENDPOINTS } from "./user.endpoints";
import type {
  ChangePasswordPayload,
  GetUserBookingsParams,
  GetUserBookingsResponse,
  NotificationItem,
  NotificationList,
  OwnerRequestPayload,
  UpdateCurrentUserPayload,
  User,
} from "../type";

export const userApi = {
  async getCurrentUser() {
    const { data } = await axiosClient.get<User>(USER_ENDPOINTS.CURRENT_USER);
    return data;
  },

  async updateCurrentUser(payload: UpdateCurrentUserPayload) {
    const { data } = await axiosClient.patch<User>(
      USER_ENDPOINTS.CURRENT_USER,
      payload,
    );
    return data;
  },

  async submitOwnerRequest(payload: OwnerRequestPayload) {
    const { data } = await axiosClient.post<User>(
      USER_ENDPOINTS.OWNER_REQUEST,
      payload,
    );
    return data;
  },

  async listNotifications(signal?: AbortSignal) {
    const { data } = await axiosClient.get<NotificationList>(
      USER_ENDPOINTS.NOTIFICATIONS,
      { params: { includeUnreadCount: true }, signal },
    );
    return data;
  },

  async markNotificationRead(notificationId: number) {
    const { data } = await axiosClient.patch<NotificationItem>(
      USER_ENDPOINTS.NOTIFICATION_READ(notificationId),
    );
    return data;
  },

  async changePassword(
    payload: ChangePasswordPayload,
  ): Promise<{ message: string }> {
    const { data } = await axiosClient.post(
      USER_ENDPOINTS.CHANGE_PASSWORD,
      payload,
    );
    return data;
  },

  async getUserBookings(
    params: GetUserBookingsParams,
  ): Promise<GetUserBookingsResponse> {
    const { data } = await axiosClient.get<GetUserBookingsResponse>(
      USER_ENDPOINTS.BOOKINGS,
      { params },
    );
    return data;
  },

  async cancelBooking(
    bookingCode: string,
    bankInfo?: {
      bankName?: string;
      accountNumber?: string;
      accountHolder?: string;
      reason?: string;
    },
  ): Promise<void> {
    await axiosClient.post(USER_ENDPOINTS.CANCEL_BOOKING, {
      bookingCode,
      reason: bankInfo?.reason || "Người dùng yêu cầu hủy",
      bankName: bankInfo?.bankName,
      accountNumber: bankInfo?.accountNumber,
      accountHolder: bankInfo?.accountHolder,
    });
  },
};

