import { axiosClient } from "@shared/services/axiosClient";
import {
  cancelBookingTransaction,
  claimArrival,
  fetchBookingHistory,
  fetchBookingTicket,
  updateRefundAccount,
  type BookingTicketResponse,
  type CancelBookingResult,
} from "@shared/services/bookingHistory";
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

  async listNotifications(signal?: AbortSignal, page = 1) {
    const { data } = await axiosClient.get<NotificationList>(
      USER_ENDPOINTS.NOTIFICATIONS,
      { params: { includeUnreadCount: true, ...(page > 1 && { page }) }, signal },
    );
    return data;
  },

  async markNotificationRead(notificationId: number) {
    const { data } = await axiosClient.patch<NotificationItem>(
      USER_ENDPOINTS.NOTIFICATION_READ(notificationId),
    );
    return data;
  },

  async markAllNotificationsRead() {
    const { data } = await axiosClient.patch<{ updated: number }>(
      USER_ENDPOINTS.NOTIFICATIONS_READ_ALL,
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
    const res = await fetchBookingHistory(params);
    return res as unknown as GetUserBookingsResponse;
  },

  async getBookingTicket(
    bookingCode: string,
    signal?: AbortSignal,
  ): Promise<BookingTicketResponse> {
    return fetchBookingTicket(bookingCode, signal);
  },

  updateRefundAccount,
  claimArrival,

  async cancelBooking(
    bookingCode: string,
    bankInfo?: {
      bankBin?: string;
      bankName?: string;
      accountNumber?: string;
      accountHolder?: string;
      reason?: string;
    },
  ): Promise<CancelBookingResult> {
    return cancelBookingTransaction({
      bookingCode,
      reason: bankInfo?.reason || "Người dùng yêu cầu hủy",
      bankBin: bankInfo?.bankBin,
      bankName: bankInfo?.bankName,
      accountNumber: bankInfo?.accountNumber,
      accountHolder: bankInfo?.accountHolder,
    });
  },
};

