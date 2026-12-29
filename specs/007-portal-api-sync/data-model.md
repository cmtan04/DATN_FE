# Data Model: 007-portal-api-sync

Web không lưu dữ liệu mới. Đây là kiểu nhận từ API và quy tắc hiển thị.

## Bank
| Trường | Kiểu | Quy tắc |
|---|---|---|
| `bin` | string | Khóa, gửi dưới tên `bankBin` |
| `name` | string | Nhãn, dùng để tìm |

## RefundAccountForm
| Trường | Quy tắc |
|---|---|
| `bankBin` | Bắt buộc khi có danh sách ngân hàng |
| `bankName` | Chỉ ở biểu mẫu hủy, khi không có danh sách; 1–100 ký tự |
| `accountNumber` | Bỏ khoảng trắng rồi khớp `^[0-9A-Za-z]{6,19}$` |
| `accountHolder` | Cắt khoảng trắng, chuyển chữ hoa, 1–100 ký tự |

## BookingItem (thêm vào đơn hiện có)
| Trường | Kiểu |
|---|---|
| `status` | thêm `6` = khách không đến |
| `refundStatus` | `PENDING`, `PROCESSING`, `NEEDS_BANK_INFO`, `COMPLETED`, `REJECTED`, `CANCELLED` hoặc `null` |
| `refundBankUpdateReason` | string hoặc `null`; chỉ có khi `NEEDS_BANK_INFO` |
| `refundRejectReason`, `supportZalo` | string hoặc `null`; chỉ có khi `REJECTED` |
| `noShowState` | `WAITING_GUEST`, `DISPUTED`, `CLOSED` hoặc `null` |
| `guestDeadline` | ISO hoặc `null` |
| `canClaimArrival` | boolean |
| `cancelledByAdmin` | boolean |
| `cancelReason` | string hoặc `null` |

`summary` thêm `noShowCount`.

### Nhãn hoàn tiền
| Trạng thái | Nhãn |
|---|---|
| `PENDING` | Chờ duyệt hoàn tiền |
| `PROCESSING` | Đang chuyển tiền hoàn |
| `NEEDS_BANK_INFO` | Cần cập nhật tài khoản |
| `COMPLETED` | Đã hoàn tiền |
| `REJECTED` | Đã từ chối hoàn tiền |
| `CANCELLED` | Đã hủy yêu cầu hoàn tiền |
| khác | Đang cập nhật |

### Chuyển trạng thái web kích hoạt
- `NEEDS_BANK_INFO` → `PENDING` khi khách cập nhật tài khoản.
- `WAITING_GUEST` → `DISPUTED` khi khách gửi giải trình.

### Nhãn bước không đến
`WAITING_GUEST`: Chờ bạn phản hồi · `DISPUTED`: Đang xem xét · `CLOSED`: Đã đóng

## ArrivalClaim
| Trường | Quy tắc |
|---|---|
| `note` | Cắt khoảng trắng, 1–500 ký tự |

## LocationQuestion
| Trường | Kiểu |
|---|---|
| `id` | number |
| `content` | string; khi gửi: cắt khoảng trắng, 1–500 ký tự |
| `answer`, `answeredAt` | string hoặc `null` |
| `createdAt` | ISO |
| `isMine` | boolean |
| `asker` | `{ fullName, avatarUrl }`, mỗi trường có thể `null` |

Chờ trả lời khi `answer` là `null`.

## Ticket (thêm)
| Trường | Kiểu |
|---|---|
| `owner` | `{ fullName, phoneNumber }` hoặc `null`; mỗi trường có thể `null` |
| `contactOpensAt` | ISO |

## Location
- `reviewCount: number` ở danh sách, chi tiết, liên quan.
- `owner` bỏ `phoneNumber`.
- `LocationType` thêm `isActive`.

## Nhãn thông báo thêm
| Loại | Nhãn |
|---|---|
| `REFUND_DECIDED` | Kết quả hoàn tiền |
| `REFUND_BANK_INFO_REQUIRED` | Cập nhật tài khoản nhận tiền |
| `BOOKING_NO_SHOW` | Khách không đến |
| `NO_SHOW_DECIDED` | Kết quả xem xét |
| `QUESTION_ANSWERED` | Trả lời câu hỏi |
| `BOOKING_CHECKED_IN` | Nhận phòng |
| `BOOKING_COMPLETED` | Hoàn thành |
| `QUESTION_CREATED` | Câu hỏi mới |
| `REVIEW_CREATED` | Đánh giá mới |
| `OWNER_PAYOUT` | Chi trả |
| `BANK_ACCOUNT_CHANGED` | Tài khoản nhận tiền |

Bốn loại cuối gửi cho Chủ cơ sở; họ cũng đăng nhập web để đặt phòng.
