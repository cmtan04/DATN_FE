# Research — Portal UC-04

## R1. Điểm nối hiện có và phạm vi thay đổi

**Decision**: Tái sử dụng `LocationBookingSummary`, `LocationBooking`, `PaymentQRCode`, `UserBookingsPage` và các modal/card đang có. Chuyển trang VietQR bằng mã đặt phòng, thực hiện checkout ở module payment thay cho giữ response trong điều hướng như điều kiện bắt buộc.

**Rationale**: Đồ thị cho thấy `usePaymentStream` và `usePaymentLeaveGuard` mỗi hook có một caller là `PaymentQRCode`. `useUserBookings` có một caller là `UserBookingsPage`. Ba cạnh mang nhãn CRITICAL. Kiểm tra trực tiếp xác nhận countdown 15 phút, dùng `orderCode` để đăng ký SSE, và guard hiện biến việc rời trang thành lời mời hủy. Nhánh mới dựa trên HEAD `974b53b`, giữ phần discovery đã hoàn tất và sửa autofill.

**Alternatives considered**: Lưu toàn bộ response vào storage làm dữ liệu dễ cũ và thêm dữ liệu nhạy cảm; dùng lại dữ liệu checkout từ backend theo mã đơn tránh hai nguồn trạng thái.

## R2. Khôi phục thanh toán và thân thiện khi gặp lỗi

**Decision**: Dùng mã đơn trong URL hiện có, kiểm tra dữ liệu sở hữu có mã khớp chính xác, dùng lại checkout cho CREATED hoặc PENDING_PAYMENT có quyền sở hữu. Nếu deep link hợp lệ nhưng lịch sử thiếu hạn, đợi checkout trả hạn thật trước khi mở QR. Đọc lại lịch sử ngay sau khi đăng ký, mỗi 5 giây trong khi còn hiển thị QR và tại hạn. Lượt đọc định kỳ bao phủ hủy từ tab khác và scheduler, vì SSE backend chỉ được phát từ webhook. Khi kết nối gián đoạn, tiếp tục đọc lịch sử trong thời hạn chung. Khi chuyển trạng thái cuối hoặc mất phiên, đóng SSE và ngừng kiểm tra định kỳ.

**Rationale**: Response checkout có `paymentId`, `holdExpiresAt` và `depositAmount`. Backend hỗ trợ gọi lại checkout trên cùng đơn và có thể trả 409 khi đang xử lý. Lịch sử cho biết kết quả ngay cả khi lần đăng ký SSE đến chậm.

**Alternatives considered**: Chỉ dựa vào SSE không phục hồi được sự kiện đã xảy ra trước khi đăng ký. Điều hướng về trang chủ khi thiếu state không hỗ trợ trường hợp tải lại.

## R3. Trạng thái và giá trị hoàn tiền

**Decision**: Preview dùng dữ liệu đơn và thời điểm hiện tại với bậc 100/50/0. Dùng giờ bắt đầu cho HOURLY và 14:00 GMT+7 của ngày bắt đầu cho NIGHTLY. Đọc kết quả thật từ response hủy. Với 502, đọc lại đơn để xác nhận trạng thái hủy trước khi mô tả link đang được đóng.

**Rationale**: Contract không có yêu cầu báo giá hoàn tiền riêng. Preview có thể đổi ngay tại các ngưỡng; backend quyết định số tiền cuối và quyền cần dữ liệu ngân hàng. Đơn cũ thiếu thông tin không được gắn số tiền suy đoán.

**Alternatives considered**: Dùng 15% tổng tiền hoặc báo một thời hạn hoàn tiền cố định không phản ánh contract.

## R4. Kiểm chứng

**Decision**: Giữ Vitest/Playwright. Dùng Playwright với NestJS tại `eed72d0` và schema MySQL riêng cổng 3306. Cho PayOS và kênh gửi thông báo ngoài chạy fixture nội bộ; dùng HTTP, xác thực, DB, webhook và SSE thật trong kịch bản.

**Rationale**: Các đường kiểm thử UC-02/03 đã có helper khởi động backend và fixture; cân nhắc tái sử dụng phần an toàn. Kịch bản mới phải xác nhận backend đúng commit và tự dọn schema, process cùng dữ liệu `e2e-*`.

**Alternatives considered**: Chỉ mock toàn bộ API không đủ chứng minh luồng giữa Portal và backend.
