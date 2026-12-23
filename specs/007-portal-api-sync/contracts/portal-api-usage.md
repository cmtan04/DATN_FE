# API dùng ở web: 007-portal-api-sync

Contract gốc ở `be-datn/specs/{011-srs-alignment,012-auto-refund-payout,013-booking-closure,014-cms-ui-gaps,015-host-qa}/contracts/`. Lỗi theo dạng `{ statusCode, message, error }`; web hiện `message`.

## Mới

| API | Gửi | Nhận | Lỗi và cách xử lý |
|---|---|---|---|
| `GET /banks` | — | `[{ bin, name }]` | Hủy đơn: chuyển sang gõ tên. Cập nhật tài khoản: báo lỗi, cho tải lại |
| `PUT /transactions/refund-account` | `{ bookingCode, bankBin, accountNumber, accountHolder }` | `{ bookingCode, refundStatus }` | 400, 429: giữ biểu mẫu. 404, 409: hiện lý do, tải lại danh sách |
| `POST /booking/:bookingCode/arrival-claim` | `{ note }` | `{ bookingCode, status, noShowState }` | 400: giữ biểu mẫu. 404, 409: hiện lý do, tải lại danh sách |
| `GET /location-questions/location/:locationId` | `page`, `limit=5` | `{ data, meta }` | Báo lỗi tại mục, cho thử lại |
| `POST /location-questions` | `{ locationId, content }` | câu hỏi | 400, 403, 404, 409, 429: hiện lý do, giữ chữ đã nhập |

## Mở rộng

| API | Phần web dùng thêm |
|---|---|
| `POST /transactions/cancel-booking` | gửi `bankBin`. Lỗi 400, 404, 409: hiện lý do, tải lại danh sách, giữ biểu mẫu. 502: như hiện nay |
| `GET /booking/me` | trường ở `BookingItem`; lọc `status=6`; `summary.noShowCount` |
| `GET /booking/:bookingCode/ticket` | `owner`, `contactOpensAt` |
| `GET /locations`, `GET /locations/:id`, `GET /locations/:id/related` | `reviewCount`; `owner` không còn `phoneNumber` |
| `GET /locations/location-types` | `isActive` |
| `GET /notifications/me` | loại thông báo mới |

401 do `axiosClient` xử lý như hiện nay.
