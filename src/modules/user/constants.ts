import type { NoShowState, RefundStatus } from "@shared/services/bookingHistory";
import { BookingStatus } from "./type";

export const statusConfig: Record<
  BookingStatus,
  { label: string; color: string; class: string }
> = {
  [BookingStatus.CREATED]: {
    label: "Mới tạo",
    color: "gold",
    class: "pending",
  },
  [BookingStatus.PENDING_PAYMENT]: {
    label: "Chờ thanh toán",
    color: "orange",
    class: "pending",
  },
  [BookingStatus.CONFIRMED]: {
    label: "Đã cọc",
    color: "blue",
    class: "confirmed",
  },
  [BookingStatus.CHECKED_IN]: {
    label: "Đã nhận phòng",
    color: "cyan",
    class: "checked-in",
  },
  [BookingStatus.COMPLETED]: {
    label: "Hoàn thành",
    color: "green",
    class: "completed",
  },
  [BookingStatus.CANCELLED]: {
    label: "Đã hủy",
    color: "red",
    class: "cancelled",
  },
  [BookingStatus.NO_SHOW]: {
    label: "Khách không đến",
    color: "volcano",
    class: "no-show",
  },
};

export const PAYMENT_STATUS_LABELS: Record<number, string> = {
  0: "Chưa thanh toán",
  1: "Đã cọc",
  2: "Thanh toán thất bại",
  3: "Đã hủy thanh toán",
  4: "Hết hạn thanh toán",
  5: "Đang xử lý hoàn tiền",
  6: "Đã hoàn tiền",
};

const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  PENDING: "Chờ duyệt hoàn tiền",
  PROCESSING: "Đang chuyển tiền hoàn",
  NEEDS_BANK_INFO: "Cần cập nhật tài khoản",
  COMPLETED: "Đã hoàn tiền",
  REJECTED: "Đã từ chối hoàn tiền",
  CANCELLED: "Đã hủy yêu cầu hoàn tiền",
};

/** Falls back for a status added to the API later, never shows a raw code. */
export const getRefundStatusLabel = (status: string): string =>
  REFUND_STATUS_LABELS[status as RefundStatus] ?? "Đang cập nhật";

export const NO_SHOW_STATE_LABELS: Record<NoShowState, string> = {
  WAITING_GUEST: "Chờ bạn phản hồi",
  DISPUTED: "Đang xem xét",
  CLOSED: "Đã đóng",
};

export type BookingFilterKey = "all" | BookingStatus;

export const BOOKING_FILTERS: { key: "all" | BookingStatus; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: BookingStatus.CREATED, label: "Mới tạo" },
  { key: BookingStatus.PENDING_PAYMENT, label: "Chờ thanh toán" },
  { key: BookingStatus.CONFIRMED, label: "Đã cọc" },
  { key: BookingStatus.CHECKED_IN, label: "Đã nhận phòng" },
  { key: BookingStatus.COMPLETED, label: "Hoàn thành" },
  { key: BookingStatus.CANCELLED, label: "Đã hủy" },
  { key: BookingStatus.NO_SHOW, label: "Khách không đến" },
];

export const filters = BOOKING_FILTERS;

export const CANCELLATION_REASONS = [
  { label: "Thay đổi lịch trình cá nhân", value: "Thay đổi lịch trình cá nhân" },
  { label: "Tìm thấy địa điểm lưu trú phù hợp hơn", value: "Tìm thấy địa điểm lưu trú phù hợp hơn" },
  { label: "Thời tiết / Sự cố bất khả kháng", value: "Thời tiết / Sự cố bất khả kháng" },
  { label: "Đặt nhầm ngày / thông tin phòng", value: "Đặt nhầm ngày / thông tin phòng" },
  { label: "Lý do khác", value: "other" },
];
