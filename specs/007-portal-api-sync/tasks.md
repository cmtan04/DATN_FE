# Tasks: Nối web khách hàng với các API mới của backend

**Input**: Design documents from `/specs/007-portal-api-sync/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/portal-api-usage.md, quickstart.md

**Tests**: Có. `AGENTS.md` Mục 6 yêu cầu unit, mocked E2E và live E2E, và giữ lại file test. Viết test trước, thấy test lỗi rồi mới code.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 Chạy `npm run lint`, `npm run build`, `npm test` trên nhánh mới để có mốc so sánh; ghi kết quả vào phần Notes của `specs/007-portal-api-sync/tasks.md`

---

## Phase 2: Foundational

- [X] T002 Mở rộng kiểu đơn và vé theo `data-model.md` `BookingItem.status`, `BookingItem.refundStatus`, `BookingItem.refundBankUpdateReason`, `BookingItem.refundRejectReason`, `BookingItem.supportZalo`, `BookingItem.noShowState`, `BookingItem.guestDeadline`, `BookingItem.canClaimArrival`, `BookingItem.cancelledByAdmin`, `BookingItem.cancelReason`, `Ticket.owner`, `Ticket.contactOpensAt` trong `src/shared/services/bookingHistory.ts` và `src/modules/user/type.ts`; thêm trạng thái `6`. Trường mới ở `BookingHistoryItem` là tùy chọn, để không phải sửa test trong `modules/payment`
- [X] T003 [P] Mở rộng kiểu `Location.reviewCount`, `LocationType.isActive`, `LocationQuestion.*` theo `data-model.md` và bỏ `owner.phoneNumber` trong `src/shared/types/location.ts`; sửa cùng lúc fixture của test, `src/shared/services/mock/fixtures.ts` và `toListItem` trong `src/shared/services/mock/portalMockAdapter.ts` để build đạt
- [X] T004 Thêm nhãn trạng thái đơn `6`, nhãn hoàn tiền và nhãn bước không đến theo `data-model.md` trong `src/modules/user/constants.ts`

**Checkpoint**: `npm run build` đạt.

---

## Phase 3: User Story 1 - Nhận lại tiền cọc đúng tài khoản (Priority: P1) 🎯 MVP

**Goal**: Khách chọn ngân hàng khi hủy, sửa được tài khoản khi khoản hoàn bị vướng, đọc được trạng thái.

**Independent Test**: Đơn `NEEDS_BANK_INFO` → cập nhật tài khoản → "Chờ duyệt hoàn tiền".

### Tests for User Story 1

- [X] T005 [P] [US1] Test gửi `bankBin`, `GET /banks`, `PUT /transactions/refund-account` trong `src/shared/services/bookingHistory.test.ts`
- [X] T006 [P] [US1] Test liên kết hỗ trợ theo R6 (số, liên kết Zalo, giá trị lạ, `null`) trong `src/modules/user/utils/booking.utils.test.ts`
- [X] T007 [P] [US1] Test biểu mẫu hủy: chọn ngân hàng, gõ tên khi danh sách lỗi, số tài khoản sai, trong `src/modules/user/components/BookingCancelModal/index.test.tsx`
- [X] T008 [P] [US1] Test biểu mẫu cập nhật: gửi đúng, giữ dữ liệu khi lỗi, tải lại danh sách ngân hàng, trong `src/modules/user/components/RefundAccountModal/index.test.tsx`
- [X] T009 [P] [US1] Test nhãn tiếng Việt cho mọi trạng thái hoàn và trạng thái lạ, lý do cập nhật, lý do từ chối, trong `src/modules/user/components/BookingDetailModal/index.test.tsx`
- [X] T046 [P] [US1] Test thẻ đơn hiện lý do và nút cập nhật khi `NEEDS_BANK_INFO` trong `src/modules/user/components/BookingCard/index.test.tsx`
- [X] T047 [P] [US1] Test hủy đơn lỗi 400, 404, 409 thì tải lại danh sách và giữ biểu mẫu trong `src/modules/user/hooks/useUserBookings.test.tsx`

### Implementation for User Story 1

- [X] T010 [US1] Thêm `bankBin` vào `cancelBookingTransaction`, thêm `fetchBanks` (`data-model.md` `Bank.bin`, `Bank.name`) và `updateRefundAccount` trong `src/shared/services/bookingHistory.ts`; nối qua `src/modules/user/api/user.api.ts`
- [X] T011 [P] [US1] Tạo `useBanks` chỉ tải khi biểu mẫu mở trong `src/modules/user/hooks/useBanks.ts`
- [X] T012 [P] [US1] Thêm hàm liên kết hỗ trợ theo R6 trong `src/modules/user/utils/booking.utils.ts`
- [X] T013 [US1] Tạo 3 ô tài khoản với quy tắc `data-model.md` `RefundAccountForm.bankBin`, `RefundAccountForm.bankName`, `RefundAccountForm.accountNumber`, `RefundAccountForm.accountHolder` trong `src/modules/user/components/RefundAccountFields/index.tsx`
- [X] T014 [US1] Dùng `RefundAccountFields` trong `src/modules/user/components/BookingCancelModal/index.tsx`
- [X] T015 [US1] Tạo hộp cập nhật tài khoản trong `src/modules/user/components/RefundAccountModal/index.tsx`
- [X] T016 [US1] Tạo dải thông báo hoàn tiền trong `src/modules/user/components/BookingNotice/index.tsx`; gắn vào `src/modules/user/components/BookingCard/index.tsx` và `src/modules/user/components/BookingDetailModal/index.tsx` cùng nút cập nhật, nhãn, lý do từ chối, kênh hỗ trợ
- [X] T017 [US1] Thêm mutation cập nhật tài khoản (404, 409 thì đóng hộp và tải lại danh sách; lỗi khác thì giữ biểu mẫu); gửi `bankBin` khi hủy; khi hủy lỗi 400, 404, 409 thì tải lại danh sách và giữ biểu mẫu; đóng chi tiết đơn khi mở biểu mẫu để không còn dữ liệu cũ, trong `src/modules/user/hooks/useUserBookings.ts`; nối vào `src/modules/user/pages/UserBookingsPage/index.tsx`

**Checkpoint**: US1 chạy độc lập. Commit.

---

## Phase 4: User Story 2 - Hỏi chủ phòng và liên hệ đúng lúc (Priority: P1)

**Goal**: Hỏi đáp công khai ở trang địa điểm; liên hệ trên vé.

**Independent Test**: Gửi câu hỏi thấy nhãn chờ; vé trước và sau thời điểm mở số hiện đúng.

### Tests for User Story 2

- [X] T018 [P] [US2] Test mục hỏi đáp: danh sách, nhãn chờ, gửi, lỗi giữ chữ, chưa đăng nhập, chủ địa điểm, tải lỗi, đổi người xem, trong `src/modules/location/components/LocationDetail/LocationQuestionsSection/index.test.tsx`
- [X] T019 [P] [US2] Test liên hệ trên vé theo R7 (có số, chưa mở, không có số, `owner` là `null`) trong `src/modules/user/components/DigitalQrTicketModal/index.test.tsx`
- [X] T020 [P] [US2] Test trang địa điểm không có nút gọi, có nút hỏi và mục lục, trong `src/modules/location/pages/LocationDetail/LocationDetail.test.tsx`

### Implementation for User Story 2

- [X] T021 [US2] Thêm endpoint và hàm lấy, gửi câu hỏi trong `src/modules/location/api/location.endpoints.ts` và `src/modules/location/api/location.api.ts`; thêm khóa cache có id người xem trong `src/modules/location/constants/queryKeys.ts`
- [X] T022 [US2] Tạo mục hỏi đáp với quy tắc `data-model.md` `LocationQuestion.content` trong `src/modules/location/components/LocationDetail/LocationQuestionsSection/index.tsx`
- [X] T023 [US2] Thay nút gọi bằng nút hỏi và ghi chú 72 giờ trong `src/modules/location/components/LocationDetail/LocationOwnerCard/index.tsx`; gắn mục hỏi đáp và mục lục trong `src/modules/location/pages/LocationDetail/index.tsx`
- [X] T024 [US2] Thêm dòng chủ phòng và liên hệ trong `src/modules/user/components/DigitalQrTicketModal/index.tsx`

**Checkpoint**: US2 chạy độc lập. Commit.

---

## Phase 5: User Story 3 - Phản hồi khi bị báo không đến (Priority: P2)

**Goal**: Khách thấy trạng thái, hạn và gửi được giải trình.

**Independent Test**: Đơn `WAITING_GUEST` → gửi giải trình → "Đang xem xét".

### Tests for User Story 3

- [X] T025 [P] [US3] Test gửi `POST /booking/:bookingCode/arrival-claim` trong `src/shared/services/bookingHistory.test.ts`
- [X] T026 [P] [US3] Test hộp giải trình: trống, quá 500 ký tự, lỗi giữ chữ, trong `src/modules/user/components/ArrivalClaimModal/index.test.tsx`
- [X] T027 [P] [US3] Test thẻ đơn: nút theo `canClaimArrival`, hạn, ba bước xử lý, trong `src/modules/user/components/BookingCard/index.test.tsx`
- [X] T028 [P] [US3] Test lý do hủy và người hủy là quản trị viên trong `src/modules/user/components/BookingDetailModal/index.test.tsx`

### Implementation for User Story 3

- [X] T029 [US3] Thêm `claimArrival` trong `src/shared/services/bookingHistory.ts` và `src/modules/user/api/user.api.ts`
- [X] T030 [US3] Tạo hộp giải trình với quy tắc `data-model.md` `ArrivalClaim.note` trong `src/modules/user/components/ArrivalClaimModal/index.tsx`
- [X] T031 [US3] Thêm phần khách không đến vào `src/modules/user/components/BookingNotice/index.tsx`, nút vào `src/modules/user/components/BookingCard/index.tsx`, nút và lý do hủy vào `src/modules/user/components/BookingDetailModal/index.tsx`
- [X] T032 [US3] Thêm mutation giải trình (404, 409 thì đóng hộp và tải lại danh sách; đóng chi tiết đơn khi mở hộp) trong `src/modules/user/hooks/useUserBookings.ts`; nối vào `src/modules/user/pages/UserBookingsPage/index.tsx`
- [X] T033 [P] [US3] Thêm bộ lọc và số lượng `noShowCount` trong `src/modules/user/constants.ts`, `src/modules/user/components/BookingsToolbar/index.tsx` và `src/modules/user/components/BookingsHeader/index.tsx`

**Checkpoint**: US3 chạy độc lập. Commit.

---

## Phase 6: User Story 4 - Thông tin địa điểm và thông báo đầy đủ (Priority: P3)

**Goal**: Số lượt đánh giá, bộ lọc sạch, nhãn thông báo đúng.

**Independent Test**: Loại hình đã tắt không có trong bộ lọc; thẻ có số lượt đánh giá; thông báo mới không ghi "Chung".

### Tests for User Story 4

- [X] T034 [P] [US4] Test số lượt đánh giá (0 và lớn hơn 0) trong `src/shared/components/LocationCard/LocationCard.test.tsx`
- [X] T035 [P] [US4] Test `getAllLocationType` bỏ loại hình đã tắt, với `axiosClient` giả, trong `src/shared/api/locationCatalog.api.test.ts`
- [X] T036 [P] [US4] Test nhãn mọi loại trong bảng nhãn của `data-model.md` trong `src/shared/components/NavBar/NavNotifications/NavNotifications.test.tsx`

### Implementation for User Story 4

- [X] T037 [P] [US4] Hiện `reviewCount` trong `src/shared/components/LocationCard/index.tsx`, `src/modules/location/components/LocationDetail/Header/index.tsx` và `src/modules/map/components/LocationResultPanel/index.tsx`
- [X] T038 [P] [US4] Lọc `isActive !== false` trong `getAllLocationType` ở `src/shared/api/locationCatalog.api.ts`
- [X] T039 [P] [US4] Thêm nhãn thông báo trong `src/shared/components/NavBar/NavNotifications/index.tsx`

**Checkpoint**: US4 chạy độc lập. Commit.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T040 Thêm các endpoint mới và trường mới vào chế độ mock trong `src/shared/services/mock/portalMockAdapter.ts` và `src/shared/services/mock/fixtures.ts`; bổ sung `src/shared/services/mock/portalMockAdapter.test.ts`
- [X] T041 Viết mocked E2E cho cả 4 story, gồm thao tác bằng bàn phím và tìm ô theo nhãn ở 3 biểu mẫu mới (FR-022), trong `e2e/uc07-portal-api-sync.spec.ts`
- [X] T042 Viết fixture schema tạm theo R9 trong `e2e/helpers/uc07-live-backend.cjs` và live E2E trong `e2e/uc07-portal-api-sync-live.spec.ts`; xác nhận schema tạm đã bị xóa
- [X] T043 Kiểm tra số tài khoản không nằm trong `localStorage`, `sessionStorage`, địa chỉ trang hoặc console (FR-008) trong `e2e/uc07-portal-api-sync.spec.ts`
- [X] T044 Chạy toàn bộ `quickstart.md`, mocked E2E cũ và live E2E cũ của UC-04, UC-05, UC-06 (FR-023); chụp màn hình các màn đã sửa; đo tương phản chữ mới đạt 4.5:1 (FR-022)
- [X] T048 [P] Sửa câu hỏi thường gặp nói sai mốc hoàn tiền và nhắc chức năng nhắn tin với chủ phòng trong `src/modules/support/constants/faqData.tsx`
- [X] T045 Cập nhật `docs/task.md`, `docs/usecase-audit.md` và `docs/gap-analysis.md`

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → các story → Phase 7.
- US1 → US3: cùng sửa `BookingNotice`, `BookingCard`, `BookingDetailModal`, `useUserBookings`, nên làm tuần tự.
- US2 và US4 không phụ thuộc story khác.
- Trong mỗi story: test trước, rồi service, component, nối vào trang.

## Parallel Example: User Story 1

```text
T005 đến T009, T046, T047 cùng lúc (khác file)
T011, T012 cùng lúc sau T010
```

## Implementation Strategy

MVP là US1. Sau đó US2, US3, US4, mỗi story một cụm commit nhỏ. Không push khi chưa được đồng ý.

## Notes

- T046 đến T048 thêm sau bước analyze; số thứ tự không phải thứ tự chạy, vị trí trong phase mới là thứ tự.
- Đụng `modules/payment` ngoài phạm vi plan thì dừng và hỏi.
- T001: trước khi sửa, lint đạt, build đạt, unit test 94/94. Sau khi sửa: lint đạt, build đạt, unit test 161/161.
