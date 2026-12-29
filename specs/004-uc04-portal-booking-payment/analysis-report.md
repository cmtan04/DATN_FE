# Báo cáo phân tích độc lập Portal UC-04

**Feature**: `004-uc04-portal-booking-payment`  
**Backend baseline**: `eed72d0`  
**Ngày**: 2026-12-18  
**Trạng thái**: `READY_FOR_GATE_2`

## Phạm vi

Reviewer chỉ đọc đã đối chiếu [đặc tả](spec.md), [kế hoạch](plan.md), [data model](data-model.md), [contract Portal](contracts/portal-uc04.md), [checklist](checklists/booking-payment.md), [tasks](tasks.md), constitution FE và contract backend tại commit chỉ định.

## Kết quả

- Vòng đầu có 1 CRITICAL, 6 HIGH và 2 MEDIUM. Sau sửa hồ sơ, reviewer xác nhận 0 CRITICAL, 0 HIGH và đủ 65/65 trường được truy vết.
- Hai đề xuất MEDIUM tại vòng tái kiểm đã được ghi vào hồ sơ sau phản hồi reviewer. URL trả về thiếu mã đơn dẫn về lịch sử với kết quả chưa xác minh. Quickstart dừng khi bước kiểm chứng lỗi và dùng PowerShell con cho biến môi trường live.
- Checklist mặc định 16/16. Checklist chuyên đề 0/12 đang chờ reviewer hoặc người dùng duyệt.
- Cổng triển khai và nghiệm thu sẽ áp dụng ở các bước sau. Phiên này chỉ tạo và rà soát hồ sơ.

| Phát hiện ban đầu | Khắc phục trong hồ sơ |
| --- | --- |
| C1 Phụ thuộc chéo location/payment/user | Location chuyển route bằng mã đơn. Payment thực hiện checkout. Tra cứu sở hữu và hủy dùng lớp shared. T010, T016. |
| H1 Định danh trường không truy vết được | Chuẩn hóa 65 trường và đối chiếu citation từng trường. T004, T006, T010, T012, T016, T018. |
| H2 Phục hồi thiếu đơn CREATED và hành vi khi thiếu hạn | Ghi rõ CREATED/PENDING_PAYMENT và chờ deadline do checkout cấp trước khi hiện QR nếu lịch sử chưa có. T011, T019. |
| H3 SSE thiếu trạng thái hủy ngoài tab và scheduler | Đọc lại đơn khớp mã ngay khi subscribe và mỗi 5 giây khi còn hiển thị QR. Dừng hoặc ẩn dữ liệu chuyển khoản đúng trạng thái/hạn. T009, T011–T012. |
| H4 Vai trò và phạm vi token | Ghi rõ Customer/Owner với `aud=client`, chặn Admin, tự đặt, đơn khác chủ và kiểm thử thu hồi phiên. T005, T020. |
| H5 Môi trường E2E chưa đảm bảo định tuyến cô lập | Chốt tiến trình Vite riêng, cổng loopback FE/BE riêng, pin commit và xác minh đích API và cleanup. T001, T020. |
| H6 Tìm kiếm, URL và tổng phân trang chưa tường minh | Chốt kiểm thử `page`, `limit`, `status=0`, `search`, reload/back và tổng lọc. T017–T018. |
| M1 Preview và ngưỡng tiền hoàn | Dùng dữ liệu cọc backend, làm tròn theo contract, giữ UI xử lý lỗi nghiệp vụ nếu bậc thay đổi. T014–T016. |
| M2 Các task E2E xung đột file với marker song song | Bỏ marker song song ở các task viết cùng spec E2E. |

## Bao phủ

| Yêu cầu | Task |
| --- | --- |
| FR-001, SC-001 | T005–T008, T020 |
| FR-002, FR-003, SC-002 | T009–T013, T020 |
| FR-004, FR-005, SC-003 | T014–T016, T019–T020 |
| FR-006, SC-004 | T003–T004, T017–T020 |
| FR-007 | T004–T005, T011–T012, T020 |
| FR-008 | T009, T011, T014, T016 |

## Phạm vi tác động cần duyệt

Code graph đánh dấu CRITICAL tại các caller của tạo đơn, theo dõi checkout, guard rời trang thanh toán, hủy và lịch sử. Các đường gọi quan sát được có từ một đến hai caller trực tiếp tùy symbol. Phạm vi gồm ba cụm Portal: xác nhận đặt phòng, VietQR/SSE, và hủy/hoàn tiền/lịch sử. Checkout và hủy chạm payment. T002 tiếp tục kiểm tra caller cụ thể trước mỗi thay đổi mã khi đã được duyệt.
