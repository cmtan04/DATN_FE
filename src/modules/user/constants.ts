import type { BookingStatus } from "./type";

export const statusConfig: Record<BookingStatus, { label: string; color: string }> = {
  pending: { label: "Chờ thanh toán", color: "orange" },
  confirmed: { label: "Đã xác nhận", color: "blue" },
  completed: { label: "Hoàn thành", color: "green" },
  cancelled: { label: "Đã hủy", color: "red" },
};

export const filters: { key: "all" | BookingStatus; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ thanh toán" },
  { key: "confirmed", label: "Đã xác nhận" },
  { key: "completed", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];
