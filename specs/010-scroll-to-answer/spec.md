# Feature Specification: Bấm thông báo là tới ngay câu trả lời

**Feature Branch**: `010-scroll-to-answer`

**Created**: 2026-12-25

**Status**: Approved

**Input**: User description: "ca bấm thông báo để mở đơn hoặc câu trả lời: tìm nguyên nhân, nghiên cứu chọn speckit, sửa và merge vào dev"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tới ngay mục được báo (Priority: P1)

Người đặt phòng bấm "Xem câu trả lời" hoặc "Xem phản hồi" trong thông báo. Trang địa điểm mở ra và tự cuộn tới đúng mục, kể cả khi một phần khác của trang tải chậm hoặc lỗi.

**Why this priority**: Đây là toàn bộ yêu cầu. Trước đây một phần không liên quan bị lỗi làm người dùng đứng ở đầu trang gần 8 giây.

**Independent Test**: Cho lịch phòng trống lỗi, bấm thông báo và xem trang có dừng ở mục Hỏi đáp không.

**Acceptance Scenarios**:

1. **Given** lịch phòng trống tải lỗi hoặc chưa xong, **When** bấm "Xem câu trả lời", **Then** trang cuộn tới mục Hỏi đáp mà không chờ lịch.
2. **Given** đánh giá tải chậm nhưng thành công, **When** bấm "Xem câu trả lời", **Then** trang chờ đánh giá hiện xong rồi mới cuộn, và mục Hỏi đáp nằm ngay dưới thanh đầu trang.
3. **Given** đang ở trang địa điểm đó, **When** bấm lại cùng thông báo, **Then** trang cuộn lại tới mục Hỏi đáp.

### Edge Cases

- Đánh giá tải lỗi: trang cuộn sau lần lỗi đầu, không chờ các lần thử lại.
- Địa chỉ chỉ tới mục Vị trí: chờ thêm lần tải đầu của phần Hỏi đáp, vì phần đó nằm trên mục Vị trí.
- Địa chỉ không chỉ mục nào: trang không tự cuộn tới mục.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Việc cuộn MUST chỉ chờ lần tải đầu của phần nằm trên mục cần tới và đổi chiều cao khi tải xong: phần đánh giá, và phần Hỏi đáp khi mục cần tới là Vị trí.
- **FR-002**: Các phần khác tải chậm hoặc lỗi MUST không làm chậm việc cuộn.
- **FR-003**: Mỗi lần mở trang MUST cuộn đúng một lần, và bấm lại MUST cuộn lại.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Khi lịch phòng trống lỗi, mục Hỏi đáp vào vị trí trong vòng 5 giây sau khi đánh giá hiện xong.
- **SC-002**: Kiểm thử "opens the booking or the answer" đạt.

## Assumptions

- Phần mở đơn đặt phòng từ thông báo đang đúng, không đổi.
- Chỉ sửa web. Không đổi backend.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Các cổng duyệt của `speckit-flow-short` và yêu cầu làm một mạch | Người dùng giao chọn lộ trình, sửa và merge trong một yêu cầu, nên không dừng ở Gate 0 và Gate 1 | CONFIRMED | Người dùng, 2026-12-25 | Toàn bộ |
