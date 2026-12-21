export const BOOKING_STATUS = {
  CREATED: "CREATED",
  PENDING_PAYMENT: "PENDING_PAYMENT",
  CONFIRMED: "CONFIRMED",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
} as const;

export type BookingStatus =
  (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export const PAYMENT_STATUS = {
  UNPAID: "UNPAID",
  PAID: "PAID",
  FAILED: "FAILED",
  EXPIRED: "EXPIRED",
  CANCELLED: "CANCELLED",
  REFUND_PENDING: "REFUND_PENDING",
  REFUNDED: "REFUNDED",
} as const;

export type PaymentStatus =
  (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export interface CheckoutPaymentRequest {
  bookingCode: string;
  note?: string;
}

export interface CheckoutPaymentResponse {
  paymentId: number;
  orderCode: number;
  depositAmount: number;
  holdExpiresAt: string;
  qrCode: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ammount: number;
  description: string;
  expiredAt?: number;
}

export interface CancelBookingRequest {
  bookingCode: string;
  reason?: string;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
}

export interface CancelBookingResponse {
  bookingCode: string;
  bookingStatus: number | string;
  paymentStatus: number | string;
  refundAmount: number;
  cancellationFee: number;
  refundPercentage: number;
  refundRequestId?: number | null;
  message: string;
}

/** SSE event data pushed by backend when payment status changes */
export interface PaymentStreamEvent {
  paymentId: number;
  bookingId: number;
  paymentStatus: PaymentStatus | number;
  bookingStatus: BookingStatus | number;
}

/** State passed via navigate to PaymentQRCode page */
export interface PaymentQRCodeState {
  qrCode: string;
  orderCode: number;
  bookingCode: string;
  amount: number;
  currency: string;
  locationId?: number | string;
  accountName: string;
  accountNumber: string;
  bankName?: string;
  description?: string;
}

/** State passed via navigate to PaymentCheckoutResult page */
export interface PaymentCheckoutResultState {
  status: "success" | "failed" | "cancelled" | "expired";
  bookingCode?: string;
  orderCode?: number;
  message?: string;
}

