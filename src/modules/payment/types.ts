export const BOOKING_STATUS = {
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
  REFUNDED: "REFUNDED",
} as const;

export type PaymentStatus =
  (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export interface CheckoutPaymentRequest {
  locationId: number;
  startDate: string;
  endDate: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  note?: string;
}

export interface CheckoutPaymentResponse {
  bookingId: number;
  paymentId: number;
  amount: number;
  checkoutUrl: string;
  qrCode: string;
  status: PaymentStatus;
}

export interface PaymentCheckUpdateResponse {
  bookingId: number;
  paymentId: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  amount: number;
  currency: string;
  checkoutUrl?: string | null;
  qrCode?: string | null;
}

/** SSE event data pushed by backend when payment status changes */
export interface PaymentStreamEvent {
  paymentId: number;
  bookingId: number;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
}

/** State passed via navigate to PaymentQRCode page */
export interface PaymentQRCodeState {
  qrCode: string;
  bookingId: number;
  paymentId: number;
  amount: number;
  currency: string;
  locationId?: number | string;
  accountName: string;
  accountNumber: string;
  bankName?: string;
  description?: string;
}
