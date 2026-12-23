import { axiosClient } from "./axiosClient";

export const BOOKING_STATUS = {
  CREATED: 0,
  PENDING_PAYMENT: 1,
  CONFIRMED: 2,
  CANCELLED: 3,
  COMPLETED: 4,
  CHECKED_IN: 5,
  NO_SHOW: 6,
} as const;

export interface BookingTicketResponse {
  bookingId: number;
  bookingCode: string;
  qrTicketToken: string;
  status: number;
  bookingType: "HOURLY" | "NIGHTLY";
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  roomNumber: number;
  totalAmount: number;
  depositAmount: number;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  location: {
    id: number;
    name: string;
    address: string;
  };
  guest: {
    id: number;
    fullName: string;
    phoneNumber: string | null;
    email: string;
  };
  owner?: {
    fullName: string | null;
    /** Null until contactOpensAt, after checkout, or when the profile has none. */
    phoneNumber: string | null;
  } | null;
  contactOpensAt?: string;
}

export async function fetchBookingTicket(
  bookingCode: string,
  signal?: AbortSignal,
): Promise<BookingTicketResponse> {
  const { data } = await axiosClient.get<BookingTicketResponse>(
    `/booking/${encodeURIComponent(bookingCode)}/ticket`,
    { signal },
  );
  return data;
}

export const PAYMENT_STATUS_CODE = {
  UNPAID: 0,
  PAID: 1,
  FAILED: 2,
  CANCELLED: 3,
  EXPIRED: 4,
  REFUND_PENDING: 5,
  REFUNDED: 6,
} as const;

export type RefundStatus =
  | "PENDING"
  | "PROCESSING"
  | "NEEDS_BANK_INFO"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type NoShowState = "WAITING_GUEST" | "DISPUTED" | "CLOSED";

/** What the guest may still have to do, or be told, about a booking. */
export interface BookingFollowUp {
  refundBankUpdateReason?: string | null;
  refundRejectReason?: string | null;
  supportZalo?: string | null;
  noShowState?: NoShowState | null;
  guestDeadline?: string | null;
  canClaimArrival?: boolean;
  cancelledByAdmin?: boolean;
  cancelReason?: string | null;
}

export interface BookingHistoryLocation {
  id: number;
  name: string;
  price?: number;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  address?: {
    fullAddress?: string;
    province?: string;
    district?: string;
  } | null;
  media?: Array<{
    url: string;
    type: string;
  }>;
}

export interface BookingHistoryItem extends BookingFollowUp {
  id: number;
  bookingCode: string;
  bookingType?: "HOURLY" | "NIGHTLY";
  startDate?: string | null;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  roomNumber: number;
  note?: string | null;
  status: number;
  totalAmount: number;
  currency?: string;
  createdAt: string;
  holdExpiresAt: string | null;
  paymentStatus: number | null;
  depositAmount: number | null;
  paidAt: string | null;
  refundStatus: RefundStatus | null;
  refundAmount: number | null;
  location?: BookingHistoryLocation | null;
}

export type PaymentOutcome = "paid" | "failed" | "expired" | "cancelled";

/**
 * How paying for a booking ended, or null while it can still be paid.
 * A cancelled booking may stay PAID (deposit kept, or refund rejected), and one
 * closed by a failed or late payment is CANCELLED too, so neither status is
 * enough alone.
 */
export const paymentOutcome = ({
  status,
  paymentStatus,
}: Pick<BookingHistoryItem, "status" | "paymentStatus">): PaymentOutcome | null => {
  const isOpen =
    status === BOOKING_STATUS.CREATED || status === BOOKING_STATUS.PENDING_PAYMENT;
  // Confirmed or later. The newest attempt may not be the one that was paid.
  if (!isOpen && status !== BOOKING_STATUS.CANCELLED) return "paid";
  if (paymentStatus === PAYMENT_STATUS_CODE.FAILED) return "failed";
  if (paymentStatus === PAYMENT_STATUS_CODE.EXPIRED) return "expired";
  if (!isOpen) return "cancelled";
  // CANCELLED here is one payment link given up: the next one can still be paid.
  return paymentStatus === PAYMENT_STATUS_CODE.PAID ? "paid" : null;
};

export interface BookingHistoryQuery {
  page?: number;
  limit?: number;
  status?: number;
  search?: string;
}

export interface BookingHistoryMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BookingHistorySummary {
  allCount: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  noShowCount?: number;
}

export interface BookingHistoryResponse {
  data: BookingHistoryItem[];
  meta: BookingHistoryMeta;
  summary?: BookingHistorySummary;
}

export interface CancelBookingPayload {
  bookingCode: string;
  reason?: string;
  bankBin?: string;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
}

export interface CancelBookingResult {
  bookingCode: string;
  bookingStatus: number;
  paymentStatus: number;
  refundAmount: number;
  cancellationFee: number;
  refundPercentage: number;
  refundRequestId: number | null;
  message: string;
}

export async function fetchBookingHistory(
  query: BookingHistoryQuery,
  signal?: AbortSignal,
): Promise<BookingHistoryResponse> {
  const params: Record<string, string | number> = {};
  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;
  if (query.status !== undefined) params.status = query.status;
  if (query.search && query.search.trim()) params.search = query.search.trim();

  const { data } = await axiosClient.get<BookingHistoryResponse>("/booking/me", {
    params,
    signal,
  });
  return data;
}

export async function findBookingByExactCode(
  bookingCode: string,
  signal?: AbortSignal,
): Promise<BookingHistoryItem | null> {
  const normalized = bookingCode.trim();
  if (!normalized) return null;

  const response = await fetchBookingHistory(
    { search: normalized, page: 1, limit: 20 },
    signal,
  );
  return response.data.find((item) => item.bookingCode === normalized) ?? null;
}

export interface Bank {
  bin: string;
  name: string;
}

export async function fetchBanks(): Promise<Bank[]> {
  // Short: cancelling falls back to typing, and the refund rate drops with time.
  const { data } = await axiosClient.get<Bank[]>("/banks", { timeout: 5000 });
  return data;
}

export interface UpdateRefundAccountPayload {
  bookingCode: string;
  bankBin: string;
  accountNumber: string;
  accountHolder: string;
}

export async function updateRefundAccount(
  payload: UpdateRefundAccountPayload,
): Promise<{ bookingCode: string; refundStatus: RefundStatus }> {
  const { data } = await axiosClient.put("/transactions/refund-account", payload);
  return data;
}

export async function claimArrival({
  bookingCode,
  note,
}: {
  bookingCode: string;
  note: string;
}): Promise<{ bookingCode: string; status: number; noShowState: NoShowState }> {
  const { data } = await axiosClient.post(
    `/booking/${encodeURIComponent(bookingCode)}/arrival-claim`,
    { note },
  );
  return data;
}

export async function cancelBookingTransaction(
  payload: CancelBookingPayload,
): Promise<CancelBookingResult> {
  const body: Record<string, string> = {
    bookingCode: payload.bookingCode.trim(),
  };
  if (payload.reason?.trim()) body.reason = payload.reason.trim();
  if (payload.bankBin) body.bankBin = payload.bankBin;
  if (payload.bankName?.trim()) body.bankName = payload.bankName.trim();
  if (payload.accountNumber?.trim()) body.accountNumber = payload.accountNumber.trim();
  if (payload.accountHolder?.trim()) body.accountHolder = payload.accountHolder.trim();

  const { data } = await axiosClient.post<CancelBookingResult>(
    "/transactions/cancel-booking",
    body,
  );
  return data;
}
