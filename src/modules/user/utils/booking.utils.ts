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

export interface RefundPreview {
  isPaid: boolean;
  depositAmount: number;
  refundPercentage: 0 | 50 | 100;
  refundAmount: number;
  cancellationFee: number;
  requiresBankInfo: boolean;
}

/**
 * Dự kiến hoàn cọc theo chính sách backend:
 * - Chưa thanh toán (CREATED / PENDING_PAYMENT): hủy miễn phí, không cần ngân hàng
 * - Đã thanh toán: >= 72h -> 100%, >= 24h -> 50%, < 24h -> 0% (không cần ngân hàng)
 * - Giờ nhận phòng NIGHTLY cố định 14:00 GMT+7 (07:00 UTC)
 */
export const computeRefundPreview = (
  booking: {
    status: number;
    bookingType?: "HOURLY" | "NIGHTLY";
    startDate?: string | null;
    startTime?: string | null;
    totalAmount: number;
    depositAmount?: number | null;
    paymentStatus?: number | null;
  },
  now: Date = new Date(),
): RefundPreview => {
  const depositAmount =
    typeof booking.depositAmount === "number" && booking.depositAmount >= 0
      ? booking.depositAmount
      : calculateDeposit(booking.totalAmount);

  const isPaid =
    booking.status === 2 &&
    booking.paymentStatus !== 0 &&
    booking.paymentStatus !== null &&
    booking.paymentStatus !== 2 &&
    booking.paymentStatus !== 3 &&
    booking.paymentStatus !== 4;

  if (!isPaid) {
    return {
      isPaid: false,
      depositAmount,
      refundPercentage: 0,
      refundAmount: 0,
      cancellationFee: 0,
      requiresBankInfo: false,
    };
  }

  let checkInAt: Date | null = null;
  if (booking.bookingType === "HOURLY" && booking.startTime) {
    checkInAt = new Date(booking.startTime);
  } else if (booking.startDate) {
    const datePart = booking.startDate.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      checkInAt = new Date(`${datePart}T07:00:00.000Z`);
    } else {
      checkInAt = new Date(booking.startDate);
    }
  }

  if (!checkInAt || Number.isNaN(checkInAt.getTime())) {
    return {
      isPaid: true,
      depositAmount,
      refundPercentage: 0,
      refundAmount: 0,
      cancellationFee: depositAmount,
      requiresBankInfo: false,
    };
  }

  const diffHours = (checkInAt.getTime() - now.getTime()) / 3_600_000;
  const refundPercentage: 0 | 50 | 100 =
    diffHours >= 72 ? 100 : diffHours >= 24 ? 50 : 0;
  const refundAmount = Math.round((depositAmount * refundPercentage) / 100);
  const cancellationFee = depositAmount - refundAmount;

  return {
    isPaid: true,
    depositAmount,
    refundPercentage,
    refundAmount,
    cancellationFee,
    requiresBankInfo: refundPercentage > 0,
  };
};

/** Only digits or a zalo.me address may become a link; the value is free-form config. */
export const getZaloLink = (value: string): string | null => {
  const contact = value.trim();
  if (/^\d+$/.test(contact)) return `https://zalo.me/${contact}`;
  return contact.startsWith("https://zalo.me/") ? contact : null;
};

export const normalizeRefundAccount = (account: {
  accountNumber: string;
  accountHolder: string;
}) => ({
  accountNumber: account.accountNumber.replace(/\s/g, ""),
  accountHolder: account.accountHolder.trim().toUpperCase(),
});

export const isHoldActive = (holdExpiresAt?: string | null): boolean =>
  !holdExpiresAt || Date.parse(holdExpiresAt) > Date.now();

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
