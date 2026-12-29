# Tasks: Bấm thông báo là tới ngay câu trả lời

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [quickstart.md](quickstart.md)

**Tests**: Viết test trước, thấy thất bại, rồi mới viết code. Giữ và commit test.

## Phase 1: User Story 1 - Tới ngay mục được báo (P1) 🎯 MVP

**Independent Test**: Kịch bản 1, 2, 3 trong [quickstart.md](quickstart.md).

- [X] T001 [US1] Thêm ca thất bại vào `src/modules/location/pages/LocationDetail/LocationDetail.test.tsx`: truy vấn khác chưa xong vẫn cuộn, đánh giá chưa xong thì chờ, `#map` chờ thêm hỏi đáp, đánh giá lỗi thì không chờ thử lại (FR-001, FR-002, FR-003)
- [X] T002 [US1] Cho API xem trước phòng trống trả lỗi trong `e2e/uc02-notifications.spec.ts` (SC-001, SC-002)
- [X] T003 [US1] Chỉ chờ truy vấn nằm trên mục cần tới trong `src/modules/location/pages/LocationDetail/index.tsx` theo R2

## Phase 2: Polish

- [X] T004 Chạy [quickstart.md](quickstart.md) và mọi E2E giả lập
- [X] T005 Cập nhật `docs/task.md` và `docs/usecase-audit.md`

## Dependencies

T001, T002 → T003 → T004 → T005.
