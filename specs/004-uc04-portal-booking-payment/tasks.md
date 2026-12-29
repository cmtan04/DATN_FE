---

description: "Task list for Portal booking, VietQR, cancellation, refund and history"
---

# Tasks: Đặt phòng và thanh toán VietQR trên Portal

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contract](contracts/portal-uc04.md) và [quickstart.md](quickstart.md).

**Tests**: Viết ca hồi quy trước thay đổi hành vi. Giữ các unit/E2E mới. Live Playwright phải qua trước khi đánh dấu PASS.

## Format: `[ID] [P?] [Story] Description`

- `[P]` dùng cho các task không phụ thuộc task chưa xong và sửa file khác nhau.
- `[US1]`–`[US4]` trỏ tới các user story trong đặc tả.

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Kiểm tra baseline Portal qua `package.json` và `playwright.config.ts`, ghi baseline và backend commit mục tiêu trong [quickstart.md](quickstart.md). Xác nhận phương án schema riêng và chạy Chromium với backend được ghim.
- [x] T002 Đối chiếu caller theo graph của `src/modules/payment/hooks/usePaymentStream.ts`, `src/modules/payment/hooks/usePaymentLeaveGuard.ts`, `src/modules/user/hooks/useUserBookings.ts`, `src/modules/location/hooks/useBookingFlow.ts` và các API/chức năng bị ảnh hưởng. Áp dụng Blast Radius Gate nếu chạm payment hoặc HIGH/CRITICAL.

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 [P] Thêm ca kiểu dữ liệu số 0, null, timestamp và mã đơn khớp chính xác cho truy vấn dùng chung trong `src/shared/services/bookingHistory.test.ts`.
- [x] T004 Tái sử dụng client xác thực hiện hành để đọc lịch sử trong `src/shared/services/bookingHistory.ts` hoặc service dùng chung có sẵn. Định nghĩa DTO dùng chung theo [data-model.md](data-model.md) với History.bookingCode, History.holdExpiresAt, History.paymentStatus, History.depositAmount, History.paidAt, History.refundStatus, History.refundAmount, HistoryQuery.page, HistoryQuery.limit, HistoryQuery.status, HistoryQuery.search, HistoryMeta.page, HistoryMeta.limit, HistoryMeta.total, HistoryMeta.totalPages, Summary.pendingCount, Summary.allCount, Summary.confirmedCount, Summary.completedCount và Summary.cancelledCount. Giữ session token trong cơ chế hiện tại.

## Phase 3: User Story 1 - Tạo đơn theo giờ hoặc đêm (Priority: P1)

**Goal**: Gửi dữ liệu đặt phòng đúng hai chế độ và hiển thị giá, cọc, hạn được backend xác nhận.

**Independent Test**: Tạo đơn hourly/nightly và thử lỗi tự đặt, not found, hết phòng. Kiểm tra thông tin sau tạo đơn trước khi thanh toán.

- [x] T005 [US1] Mở rộng `src/modules/location/components/LocationBookingSummary/LocationBookingSummary.test.tsx` và ca US1 trong `e2e/uc04-portal-booking-payment.spec.ts` cho hai chế độ, ghi chú, giá backend và hạn giữ chỗ, Owner đặt địa điểm của người khác thành công và tự đặt bị chặn.
- [x] T006 [US1] Cập nhật `src/modules/location/types.ts`, `src/modules/location/api/location.api.ts` và `src/modules/location/hooks/useLocationBooking.ts` theo [data-model.md](data-model.md) BookingRequest.locationId, BookingRequest.bookingType, BookingRequest.startDate, BookingRequest.endDate, BookingRequest.startTime, BookingRequest.endTime, BookingRequest.roomNumber, BookingRequest.note, BookingRequest.currency, Booking.id, Booking.bookingCode, Booking.totalAmount, Booking.depositAmount và Booking.holdExpiresAt.
- [x] T007 [US1] Hoàn thiện chọn và kiểm tra hai chế độ/thời gian trong `src/modules/location/components/LocationBookingSummary/index.tsx`. Giữ các cổng kiểm tra tự đặt, số phòng, lỗi backend và giới hạn ghi chú. Chuyển dữ liệu tạm cần thiết qua `src/modules/location/store/useBookingStore.ts`.
- [x] T008 [US1] Hiển thị mã đơn, tổng giá, cọc và thời điểm hết hạn ở `src/modules/location/pages/LocationBooking/index.tsx` và component `src/modules/location/components/BookingSummary/index.tsx`. Chuyển sang route VietQR bằng mã đơn sở hữu.

## Phase 4: User Story 2 - Thanh toán cọc bằng VietQR (Priority: P1)

**Goal**: Đồng hồ 10 phút theo backend, khôi phục thanh toán an toàn và xử lý trạng thái cuối.

**Independent Test**: Tải lại khi còn hạn, kiểm tra đúng paymentId, mô phỏng SSE thành công/thất bại/hết hạn/hủy và lỗi checkout 409.

- [x] T009 [US2] Viết unit tests cho luồng theo dõi và checkout, gồm SSE ngắt, hoàn tất trước khi subscribe, hủy ngoài tab dù SSE vẫn mở, hạn giữ nguyên sau reload và ngưỡng hết hạn, URL phục hồi/return và 409, tại `src/modules/payment/pages/PaymentQRCode/PaymentQRCode.test.tsx`. Thêm ca US2 vào `e2e/uc04-portal-booking-payment.spec.ts`.
- [x] T010 [US2] Sửa `src/modules/payment/types.ts`, `src/modules/payment/api/payment.api.ts`, `src/modules/location/hooks/useBookingFlow.ts` và `src/app/router/routes.ts` nếu cần để payment sở hữu checkout, location chỉ điều hướng bằng mã đơn và bỏ import/call payment từ location. Dẫn [data-model.md](data-model.md) CheckoutRequest.bookingCode, CheckoutRequest.note, Checkout.paymentId, Checkout.orderCode, Checkout.depositAmount, Checkout.holdExpiresAt, Checkout.qrCode, Checkout.bankName, Checkout.accountName, Checkout.accountNumber, Checkout.ammount, Checkout.description và Checkout.expiredAt.
- [x] T011 [US2] Chỉnh `src/modules/payment/pages/PaymentQRCode/index.tsx` nhận mã đơn từ URL hoặc state tương thích, phục hồi đúng đơn CREATED/PENDING_PAYMENT theo quyền sở hữu, lấy hạn thật qua checkout nếu lịch sử cũ thiếu hạn, dùng hạn tuyệt đối và cọc của server, phân biệt loading, hết hạn và thử lại hợp lệ. Ẩn cả QR và thông tin chuyển tiền khi trạng thái đóng.
- [x] T012 [US2] Chỉnh `src/modules/payment/hooks/usePaymentStream.ts`, `src/modules/payment/utils/paymentErrors.ts` và `src/modules/payment/pages/PaymentCheckoutResult/index.tsx` cho bốn trạng thái cuối, đọc đơn khớp mã ngay sau đăng ký SSE, định kỳ mỗi 5 giây khi còn hiển thị QR, dừng khi tới hạn, mất phiên hoặc đạt trạng thái cuối. Dữ liệu cũ không được hiện lại QR. URL kết quả/PayOS redirect chỉ báo thành công sau khi backend xác nhận thanh toán theo mã đơn sở hữu. Giữ mã đơn qua điều hướng Portal; nếu không có mã xác minh được, hiện trạng thái chưa xác minh và liên kết lịch sử. Kiểm thử URL trả về thiếu mã. Dẫn [data-model.md](data-model.md) Stream.paymentId, Stream.bookingId, Stream.paymentStatus và Stream.bookingStatus.
- [x] T013 [US2] Thay hành vi rời trang trong `src/modules/payment/hooks/usePaymentLeaveGuard.ts` và caller `src/modules/payment/pages/PaymentQRCode/index.tsx` bằng giữ đơn cho khách tiếp tục; tái sử dụng xác nhận rõ ràng cho hành động hủy.

## Phase 5: User Story 3 - Hủy đơn và hoàn tiền (Priority: P2)

**Goal**: Hủy đúng trạng thái, hiển thị tiền hoàn từ backend và chỉ thu thông tin ngân hàng đúng điều kiện.

**Independent Test**: Hủy đơn chưa trả cọc và đơn có cọc ở ba bậc. Kiểm tra đúng 72 giờ, đúng 24 giờ, dưới 24 giờ, cùng lỗi 502 đóng link.

- [x] T014 [US3] Viết unit test ba bậc theo giờ/đêm, dữ liệu chưa có, 502 sau hủy và không gửi thông tin ngân hàng khi không cần, trong `src/modules/user/utils/booking.utils.test.ts` và ca US3 trong `e2e/uc04-portal-booking-payment.spec.ts`.
- [x] T015 [US3] Viết preview ở `src/modules/user/utils/booking.utils.ts` và tích hợp vào `src/modules/user/components/BookingCancelModal/index.tsx`. Dùng đúng giờ nhận phòng, dữ liệu cọc thực và cập nhật dự kiến sát ngưỡng. Xóa dữ liệu ngân hàng khỏi form khi không cần, làm tròn số tiền hoàn theo backend và tính phí bằng cọc trừ tiền hoàn; giữ modal có thể xử lý xác thực do backend trả nếu dữ liệu thiếu hoặc thời điểm đổi bậc trước submit. Không hiển thị cam kết thời hạn hoàn tiền ngoài contract.
- [x] T016 [US3] Cập nhật `src/modules/user/api/user.api.ts`, `src/modules/user/hooks/useUserBookings.ts` và đường hủy tại VietQR để cả payment và user gọi hợp đồng hủy qua shared service, bỏ phụ thuộc API chéo module. Xử lý 502 bằng xác nhận trạng thái từ lịch sử. Dẫn [data-model.md](data-model.md) CancelRequest.bookingCode, CancelRequest.reason, CancelRequest.bankName, CancelRequest.accountNumber, CancelRequest.accountHolder, Cancellation.bookingCode, Cancellation.bookingStatus, Cancellation.message, Cancellation.refundAmount, Cancellation.cancellationFee, Cancellation.refundPercentage, Cancellation.refundRequestId và Cancellation.paymentStatus.

## Phase 6: User Story 4 - Xem lịch sử đặt phòng (Priority: P3)

**Goal**: Lọc đầy đủ, hiển thị tình trạng giữ/cọc/hoàn tiền và cung cấp thao tác hợp lệ.

**Independent Test**: Lọc 0 và 1 độc lập trong dữ liệu đủ cả năm trạng thái, xem bộ đếm toàn bộ và cập nhật sau thanh toán/hủy.

- [x] T017 [US4] Thêm ca `page`, `limit`, lọc 0/1, `search`, URL sau reload và back, phân biệt tổng đã lọc với bộ đếm toàn bộ, trạng thái null và quyền thao tác ở `src/modules/user/api/user.api.test.ts` và ca US4 trong `e2e/uc04-portal-booking-payment.spec.ts`.
- [x] T018 [US4] Cập nhật `src/modules/user/constants.ts`, `src/modules/user/type.ts`, `src/modules/user/hooks/useUserBookings.ts`, `src/modules/user/components/BookingsToolbar/index.tsx` và `src/modules/user/components/BookingsHeader/index.tsx` để dùng đúng trạng thái 0–4, nhóm pending, tổng đã lọc, bộ đếm toàn bộ, phân trang và tìm theo mã/tên địa điểm. Khôi phục query từ URL sau tải lại. Dẫn [data-model.md](data-model.md) History.status, HistoryQuery.search, HistoryMeta.total, HistoryMeta.totalPages và Summary.pendingCount.
- [x] T019 [US4] Cập nhật `src/modules/user/components/BookingCard/index.tsx`, `src/modules/user/components/BookingDetailModal/index.tsx` và `src/modules/user/pages/UserBookingsPage/index.tsx`. Hiển thị dữ liệu cọc/hoàn tiền, hủy trạng thái hợp lệ và tiếp tục checkout cho đơn còn hạn. Làm mới dữ liệu sau thao tác.

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T020 Thêm `e2e/uc04-portal-booking-payment-live.spec.ts` và helper cần thiết trong `e2e/helpers/uc04-live-backend.cjs`. Khởi động NestJS từ nội dung `eed72d0`, dùng MySQL 3306 schema riêng, seed tài khoản `e2e-*`, fixture gateway, kiểm thử đặt/checkout/SSE/hủy/hoàn/lịch sử, Owner-as-booker, sai audience/quyền sở hữu và teardown khi thu hồi phiên. Dùng tiến trình Vite mới/cổng riêng, API loopback riêng, xác minh chính trình duyệt gọi backend đã ghim; tắt trace/video live. Xác minh cleanup kể cả thất bại.
- [x] T021 Chạy và ghi đủ các cổng từ [quickstart.md](quickstart.md), gồm lint/build/typecheck, Vitest, Playwright mocked và live. Dùng `e2e/uc04-portal-booking-payment.spec.ts` và `e2e/uc04-portal-booking-payment-live.spec.ts` để kiểm chứng các ca nghiệm thu.
- [x] T022 Sau convergence và Independent Spec Review với 0 blocker, cập nhật `docs/task.md` và `docs/usecase-audit.md` trong FE. Giữ test mới và commit cục bộ. Báo evidence trước khi chuyển sang mobile. Checklist yêu cầu chỉ do reviewer ký.

## Dependencies & Execution Order

- T001–T002 chuẩn bị cho T003–T004. Các thay đổi mã bắt đầu sau Gate 2 và Blast Radius Gate áp dụng.
- T005–T008 xong trước kết nối vào T009–T013. Màn VietQR có thể tự kiểm tra bằng một đơn fixture tạo trước.
- T014–T016 và T017–T019 dùng DTO và trạng thái chung. Khi sửa cùng hook/API, hoàn thành theo thứ tự T016 rồi T018–T019.
- T020–T022 phụ thuộc các luồng đã triển khai. UC-04 FE đạt PASS trước khi bắt đầu mobile.

## Parallel Execution Examples

- T003 và đọc baseline T001 có thể chuẩn bị độc lập sau khi Gate 2 qua.
- Các task T005, T009, T014 và T017 dùng chung file E2E, nên thực hiện tuần tự. Các phần unit test thuộc vùng mã riêng.

## Implementation Strategy

Hoàn chỉnh tạo đơn và checkout trước, sau đó hủy/hoàn tiền rồi lịch sử. Từng pha có ca kiểm thử độc lập. Giữ layout và các controls sẵn có.
