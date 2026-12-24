import type {
  BookingFollowUp,
  RefundStatus,
} from "@shared/services/bookingHistory";

export type { User } from "@/shared/types/user.types";

export interface UpdateCurrentUserPayload {
  fullName?: string;
  phoneNumber?: string;
  avatarUrl?: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  bookingCode?: string | null;
  locationId?: number | null;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationList {
  items: NotificationItem[];
  unreadCount: number;
  /** Pages of 100 loaded so far; only kept in the cache. */
  pages?: number;
  /** The last page came back full, so there may be older ones. */
  hasOlder?: boolean;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword?: string;
}

export interface OwnerRequestPayload {
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string;
  description?: string;
  verificationToken?: string;
  otp?: string;
}

export const BookingStatus = {
  CREATED: 0,
  PENDING_PAYMENT: 1,
  CONFIRMED: 2,
  CANCELLED: 3,
  COMPLETED: 4,
  CHECKED_IN: 5,
  NO_SHOW: 6,
} as const;

export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];

export type BookingType = "HOURLY" | "NIGHTLY";

export interface LocationSummary {
  id: number;
  name: string;
  price: number;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  priceUnit: string;
  area: number;
  address: string;
  thumbnailUrl: string;
}

export interface UserBookingItem extends BookingFollowUp {
  id: number;
  bookingCode: string;
  bookingType?: BookingType;
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  roomNumber: number;
  note?: string;
  status: BookingStatus;
  totalAmount: number;
  currency: string;
  createdAt: string;
  holdExpiresAt?: string | null;
  paymentStatus?: number | null;
  depositAmount?: number | null;
  paidAt?: string | null;
  refundStatus?: RefundStatus | null;
  refundAmount?: number | null;
  location: LocationSummary;
}

export interface BookingSummaryDto {
  allCount: number;
  /** createdCount and awaitingPaymentCount together. */
  pendingCount?: number;
  createdCount?: number;
  awaitingPaymentCount?: number;
  confirmedCount: number;
  checkedInCount?: number;
  completedCount: number;
  cancelledCount: number;
  noShowCount?: number;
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
