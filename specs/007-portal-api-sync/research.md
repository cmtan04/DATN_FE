# Research: 007-portal-api-sync

Nguồn: controller, DTO và service của `be-datn` tại `origin/develop` `463a580`; code `fe-datn` tại `5f6727c`.

## R1. Gửi ngân hàng khi hủy
- **Decision**: Gửi `bankBin` khi khách chọn từ danh sách; chỉ gửi `bankName` khi `GET /banks` lỗi.
- **Rationale**: Có `bankBin` thì backend lấy tên theo mã và duyệt chuyển tự động được. Mức hoàn giảm theo thời gian, nên lỗi danh sách không được chặn việc hủy.
- **Alternatives considered**: Luôn chặn khi thiếu danh sách (có thể làm khách mất tiền); nhúng danh sách ngân hàng vào web (sẽ lệch với backend).

## R2. Cập nhật tài khoản hoàn
- **Decision**: `PUT /transactions/refund-account` bắt buộc `bankBin`; không tải được danh sách thì báo lỗi và cho tải lại.
- **Rationale**: Backend từ chối khi thiếu mã. Việc này không bị giảm tiền theo thời gian.

## R3. Quyền phản hồi không đến
- **Decision**: Hiện nút theo `canClaimArrival`, không so giờ ở trình duyệt.
- **Rationale**: Đồng hồ máy khách có thể sai; backend trả 409 khi đơn đã được đóng và web tải lại danh sách. Đơn được đóng bởi lịch chạy mỗi phút, nên có thể trễ hơn hạn một chút.

## R4. Khóa cache hỏi đáp
- **Decision**: Khóa gồm địa điểm, trang và id người xem.
- **Rationale**: Kết quả phụ thuộc token (`isMine`, câu chưa trả lời của mình). Thiếu id thì sau khi đăng xuất vẫn thấy câu riêng.

## R5. Lọc thông tin liên hệ
- **Decision**: Không chép bộ lọc sang web. Có dòng nhắc trước, và hiện nguyên lý do backend trả về.
- **Rationale**: Hai bộ lọc sẽ lệch nhau.

## R6. Liên kết Zalo
- **Decision**: Giá trị toàn chữ số thành `https://zalo.me/<số>`; `https://zalo.me/...` giữ nguyên; còn lại hiện chữ. `null` thì dẫn tới trang Hỗ trợ.
- **Rationale**: Không đưa giá trị cấu hình tùy ý vào `href`.

## R7. Liên hệ trên vé
- **Decision**: Có số thì hiện số. Không có số và `contactOpensAt` ở tương lai thì hiện thời điểm. Còn lại ghi "Hiện chưa có số liên hệ". `owner` là `null` thì bỏ cả hai dòng.
- **Rationale**: Backend không phân biệt hồ sơ trống với đã qua giờ trả phòng.

## R8. Loại hình đã tắt
- **Decision**: Lọc trong `getAllLocationType`, giống `getAllServices` đang làm.
- **Rationale**: Một chỗ sửa, mọi nơi gọi đều đúng.

## R9. Kiểm thử live
- **Decision**: Fixture tạo schema MySQL tạm, chạy migration trong đó rồi xóa, theo mẫu `uc05-live-backend.cjs`.
- **Rationale**: MySQL local đang chứa dữ liệu thật; không chạy gì trên schema đó. Fixture nạp thẳng trạng thái `NEEDS_BANK_INFO` và `WAITING_GUEST` nên không gọi payOS.
