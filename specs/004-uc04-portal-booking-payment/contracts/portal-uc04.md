# UI and Integration Contract — Portal UC-04

**Backend baseline**: [Contract UC-04 @ eed72d0](../../../../be-datn/specs/004-uc04-booking-payment/contracts/uc04-booking-payment.md). Đây là bản tham chiếu trong workspace. Xác thực nội dung trước khi kiểm thử bằng `git show eed72d0:specs/004-uc04-booking-payment/contracts/uc04-booking-payment.md` trong repo backend.

| Flow | Request/response | Kết quả trên Portal |
| --- | --- | --- |
| Tạo đơn | `POST /booking`; gửi thời gian theo hình thức thuê, ghi chú hợp lệ | Sau 201, hiện tổng tiền, cọc và hạn backend trả. Với 400/403/404, hiện lý do và giữ dữ liệu nhập. |
| Checkout | `POST /transactions/checkout` với mã đơn; nhận VietQR, `paymentId`, cọc và hạn | URL `/payment/qr-code?bookingCode=…` phục hồi màn hiện có theo phiên sở hữu. Hiển thị trạng thái đang xử lý cho 409; cho thử lại với lỗi tạm thời. Cho checkout đơn CREATED/PENDING_PAYMENT. Với deep link sở hữu hợp lệ mà lịch sử chưa có hạn, chờ deadline từ checkout. Khi 400 hết hạn, ẩn QR và thông tin chuyển khoản. |
| Theo dõi | `GET /transactions/stream` với `paymentId` và token theo contract | Backend xác thực `aud=client`, quyền sở hữu `paymentId` và dừng khi phiên bị thu hồi. Đọc lại đơn khớp chính xác ngay sau đăng ký SSE, mỗi 5 giây khi còn hiển thị QR, và một lần tại hạn. SSE có thể thiếu cập nhật hủy ở tab khác hoặc hết hạn bởi scheduler. Dừng khi mất phiên hoặc đạt trạng thái cuối. Dữ liệu đọc cũ không được hiện lại QR đã ẩn; xác nhận PAID/CONFIRMED từ backend trước khi báo thành công, kể cả khi vào URL trả về trực tiếp. Không ghi URL stream hay token vào log. |
| Hủy/hoàn tiền | `POST /transactions/cancel-booking` | Hiện cọc, tỷ lệ dự kiến và ngân hàng theo điều kiện; dùng response để hiển thị kết quả. Với 502, tải lại đơn để xác nhận trạng thái và chỉ thông báo link đang được đóng khi phù hợp. |
| Tra cứu | `GET /booking/me` nhận trang, giới hạn, từ khóa, trạng thái 0–4 | Giữ tìm kiếm/bộ lọc/phân trang trong URL, phân biệt null và 0. Hiện thao tác tiếp tục thanh toán với đơn còn hạn và hủy với trạng thái hợp lệ. |

Reuse layout, controls và nhãn của Portal. Đồng hồ và trạng thái quan trọng có nhãn chữ rõ ràng, hủy dùng modal xác nhận, và dữ liệu chưa có hiển thị trạng thái phù hợp.
