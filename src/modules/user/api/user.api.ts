import { axiosClient } from "@shared/services/axiosClient";
import { USER_ENDPOINTS } from "./user.endpoints";
import type {
  ChangePasswordPayload,
  NotificationItem,
  UpdateCurrentUserPayload,
  User,
} from "../type";
import dayjs from "dayjs";

interface BackendBooking {
  id: number;
  bookingCode: string;
  startDate: string;
  endDate: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  location: {
    id: number;
    name: string;
    thumbnailUrl?: string | null;
    address?: string | null;
    area: number;
    price: number;
  };
}

interface UserBookingListItem {
  id: string;
  hotelId: number;
  hotelName: string;
  hotelImg: string;
  hotelLocation: string;
  roomName: string;
  roomSize: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  pricePerNight: number;
  subtotal: number;
  total: number;
  status: "pending" | "completed" | "confirmed" | "cancelled";
  bookedAt: string;
  confirmationCode: string;
}

interface Meta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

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

  async submitOwnerRequest() {
    const { data } = await axiosClient.post<User>(USER_ENDPOINTS.OWNER_REQUEST);
    return data;
  },

  async listNotifications() {
    const { data } = await axiosClient.get<NotificationItem[]>(
      USER_ENDPOINTS.NOTIFICATIONS,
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

  async getUserBookings(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<{ data: UserBookingListItem[]; meta: Meta }> {
    const { data } = await axiosClient.get<{
      data: BackendBooking[];
      meta: Meta;
    }>("/booking", {
      params,
    });

    const mappedData = data.data.map((b) => {
      const checkInDate = dayjs(b.startDate);
      const checkOutDate = dayjs(b.endDate);
      const nights = Math.max(1, checkOutDate.diff(checkInDate, "day"));

      let mappedStatus: "pending" | "completed" | "confirmed" | "cancelled" =
        "pending";
      const upperStatus = b.status ? b.status.toUpperCase() : "";
      if (upperStatus === "CONFIRMED") {
        if (dayjs().isAfter(checkOutDate)) {
          mappedStatus = "completed";
        } else {
          mappedStatus = "confirmed";
        }
      } else if (
        upperStatus === "PENDING_PAYMENT" ||
        upperStatus === "CREATED"
      ) {
        mappedStatus = "pending";
      } else if (upperStatus === "CANCELLED" || upperStatus === "EXPIRED") {
        mappedStatus = "cancelled";
      }

      const loc = b.location || {};

      return {
        id: String(b.id),
        hotelId: Number(loc.id || 0),
        hotelName: loc.name || "Khách sạn",
        hotelImg: loc.thumbnailUrl || "",
        hotelLocation: loc.address || "Việt Nam",
        roomName: loc.name || "Phòng",
        roomSize: loc.area ? `${loc.area}m²` : "Standard",
        checkIn: checkInDate.isValid() ? checkInDate.format("YYYY-MM-DD") : "",
        checkOut: checkOutDate.isValid() ? checkOutDate.format("YYYY-MM-DD") : "",
        nights: nights,
        guests: 1,
        pricePerNight: Number(loc.price || 0),
        subtotal: Number(b.totalAmount || 0),
        total: Number(b.totalAmount || 0),
        status: mappedStatus,
        bookedAt: b.createdAt,
        confirmationCode: b.bookingCode || "",
      };
    });

    return { data: mappedData, meta: data.meta };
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
    await axiosClient.post("/transactions/cancel-booking", {
      bookingCode,
      reason: bankInfo?.reason || "Người dùng yêu cầu hủy",
      bankName: bankInfo?.bankName,
      accountNumber: bankInfo?.accountNumber,
      accountHolder: bankInfo?.accountHolder,
    });
  },
};
