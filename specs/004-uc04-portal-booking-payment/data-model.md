# Data Model — Portal UC-04

Canonical names identify the fields used by Portal tasks. The backend contract at `eed72d0` defines the wire representation.

| Entity | Fields | Constraints |
| --- | --- | --- |
| `BookingRequest` | `locationId`, `roomNumber` | Required positive integers. |
| `BookingRequest` | `bookingType`, `startDate`, `endDate`, `startTime`, `endTime` | HOURLY requires start/end timestamps. NIGHTLY requires start/end dates. Start precedes end. Omitted mode defaults to NIGHTLY. |
| `BookingRequest` | `note`, `currency` | Optional. Note at most 2,000 characters. Currency defaults to VND. Client may omit the legacy price input. |
| `Booking` | `id`, `bookingCode`, `totalAmount`, `depositAmount`, `holdExpiresAt` | Server ID, booking code, confirmed total/deposit in VND and absolute hold deadline. Exact-match lookup uses the booking code and session ownership. |
| `CheckoutRequest` | `bookingCode`, `note` | Booking code required. Optional note at most 2,000 characters. |
| `Checkout` | `paymentId`, `orderCode`, `depositAmount`, `holdExpiresAt` | Use paymentId for subscriptions and orderCode for display. Deposit and deadline come from backend. |
| `Checkout` | `qrCode`, `bankName`, `accountName`, `accountNumber`, `ammount`, `description`, `expiredAt` | Transfer details come from the response; keep legacy spelling `ammount` at the wire boundary. Optional gateway expiration does not replace booking deadline. |
| `Stream` | `paymentId`, `bookingId`, `paymentStatus`, `bookingStatus` | Numeric event IDs and statuses. Ignore events that do not match the active checkout. |
| `CancelRequest` | `bookingCode`, `reason`, `bankName`, `accountNumber`, `accountHolder` | Booking code required by contract. Reason optional. All three bank fields required for a nonzero refund; omit empty fields in other cases. |
| `Cancellation` | `bookingCode`, `bookingStatus`, `paymentStatus`, `refundAmount`, `cancellationFee`, `refundPercentage`, `refundRequestId`, `message` | Display backend result. Percentage is 0/50/100. Null refundRequestId means no refund record was created. |
| `HistoryQuery` | `page`, `limit`, `status`, `search` | Optional. Page and limit positive integers. Status includes 0–4. Search accepts location name or booking code. |
| `History` | `bookingCode`, `status` | Exact code for recovery and numeric booking status 0–4. |
| `History` | `holdExpiresAt`, `paymentStatus`, `depositAmount`, `paidAt`, `refundStatus`, `refundAmount` | Nullable. Payment status 0 is a real value. A missing deadline cannot produce a local countdown. |
| `HistoryMeta` | `page`, `limit`, `total`, `totalPages` | Pagination follows filtered response. |
| `Summary` | `allCount`, `pendingCount`, `confirmedCount`, `completedCount`, `cancelledCount` | Unfiltered account totals. Pending combines booking status 0 and 1. |

BookingStatus: 0 CREATED, 1 PENDING_PAYMENT, 2 CONFIRMED, 3 CANCELLED, 4 COMPLETED.  
PaymentStatus: 0 UNPAID, 1 PAID, 2 FAILED, 3 CANCELLED, 4 EXPIRED, 5 REFUND_PENDING, 6 REFUNDED.  
RefundStatus: PENDING, COMPLETED, REJECTED, CANCELLED.
