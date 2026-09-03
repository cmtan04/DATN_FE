import { BookingStatus } from "./type";

export const statusConfig: Record<
  BookingStatus,
  { label: string; color: string; class: string }
> = {
  [BookingStatus.CREATED]: {
    label: "Chờ thanh toán",
    color: "orange",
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
};

export type BookingFilterKey =
  | "all"
  | typeof BookingStatus.CONFIRMED
  | typeof BookingStatus.COMPLETED
  | typeof BookingStatus.CANCELLED;

export const BOOKING_FILTERS: { key: "all" | BookingStatus; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: BookingStatus.CONFIRMED, label: "Đã cọc" },
  { key: BookingStatus.COMPLETED, label: "Hoàn thành" },
  { key: BookingStatus.CANCELLED, label: "Đã hủy" },
];

export const filters = BOOKING_FILTERS;

export const CANCELLATION_REASONS = [
  { label: "Thay đổi lịch trình cá nhân", value: "Thay đổi lịch trình cá nhân" },
  { label: "Tìm thấy địa điểm lưu trú phù hợp hơn", value: "Tìm thấy địa điểm lưu trú phù hợp hơn" },
  { label: "Thời tiết / Sự cố bất khả kháng", value: "Thời tiết / Sự cố bất khả kháng" },
  { label: "Đặt nhầm ngày / thông tin phòng", value: "Đặt nhầm ngày / thông tin phòng" },
  { label: "Lý do khác", value: "other" },
];
