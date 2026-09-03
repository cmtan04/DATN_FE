export type { User } from "@/shared/types/user.types";

export interface UpdateCurrentUserPayload {
  fullName?: string;
  phoneNumber?: string;
  avatarUrl?: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  userId: number;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const BookingStatus = {
  CREATED: 0,
  PENDING_PAYMENT: 1,
  CONFIRMED: 2,
  CANCELLED: 3,
  COMPLETED: 4,
} as const;

export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];

export interface LocationSummary {
  id: number;
  name: string;
  price: number;
  priceUnit: string;
  area: number;
  address: string;
  thumbnailUrl: string;
}

export interface UserBookingItem {
  id: number;
  bookingCode: string;
  startDate: string;
  endDate: string;
  roomNumber: number;
  note?: string;
  status: BookingStatus;
  totalAmount: number;
  currency: string;
  createdAt: string;
  location: LocationSummary;
}

export interface BookingSummaryDto {
  allCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
}

export interface BookingMetaDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetUserBookingsParams {
  page?: number;
  limit?: number;
  status?: BookingStatus;
  search?: string;
}

export interface GetUserBookingsResponse {
  data: UserBookingItem[];
  meta: BookingMetaDto;
  summary: BookingSummaryDto;
}
