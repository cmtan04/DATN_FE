import dayjs from "dayjs";

/**
 * Tính số đêm lưu trú (tối thiểu 1 đêm)
 */
export const calculateNights = (
  startDate?: string,
  endDate?: string,
): number => {
  if (!startDate || !endDate) return 1;
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  if (!start.isValid() || !end.isValid()) return 1;
  return Math.max(1, end.diff(start, "day"));
};

/**
 * Tính số giờ thuê (tối thiểu 1 giờ)
 */
export const calculateHours = (
  startTime?: string | null,
  endTime?: string | null,
): number => {
  if (!startTime || !endTime) return 1;
  const start = dayjs(startTime);
  const end = dayjs(endTime);
  if (!start.isValid() || !end.isValid()) return 1;
  const diffHours = end.diff(start, "minute") / 60;
  return diffHours > 0 ? Number(diffHours.toFixed(1)) : 1;
};

/**
 * Tính số tiền cọc (mặc định 15%)
 */
export const calculateDeposit = (
  totalAmount?: number,
  rate: number = 0.15,
): number => {
  if (!totalAmount || totalAmount <= 0) return 0;
  return Math.round(totalAmount * rate);
};

/**
 * Format số tiền sang chuỗi tiền tệ VNĐ (ví dụ: 1.500.000đ)
 */
export const formatCurrency = (amount?: number): string => {
  if (typeof amount !== "number" || isNaN(amount)) return "0đ";
  return `${amount.toLocaleString("vi-VN")}đ`;
};

/**
 * Format ngày tháng theo format chuẩn
 */
export const formatDate = (
  date?: string,
  formatStr: string = "DD/MM/YYYY",
): string => {
  if (!date) return "—";
  const parsed = dayjs(date);
  return parsed.isValid() ? parsed.format(formatStr) : "—";
};

/**
 * Format ngày giờ
 */
export const formatDateTime = (
  date?: string,
  formatStr: string = "HH:mm DD/MM/YYYY ",
): string => {
  if (!date) return "—";
  const parsed = dayjs(date);
  return parsed.isValid() ? parsed.format(formatStr) : "—";
};
