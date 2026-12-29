# Checklist Chất Lượng Yêu Cầu — Portal Notifications (`fe-datn`)

**Purpose**: Đánh giá độ đầy đủ, tính nhất quán và khả năng kiểm thử của đặc tả & thiết kế UC-02 Portal trước khi triển khai.
**Created**: 2026-12-18
**Feature**: [spec.md](../spec.md)

## Domain & UX Completeness

- [x] **CHK001** Danh sách thông báo giữ nguyên thứ tự `createdAt DESC, id DESC` từ backend và hiển thị `unreadCount` nhất quán. [FR-001, SC-001]
- [x] **CHK002** Mọi trạng thái giao diện (`loading`, `empty`, `error` + nút `"Thử lại"`, unread highlight) và thao tác bàn phím/a11y (`aria-label`, `aria-description`, `<button>`) đều được định nghĩa. [FR-002]
- [x] **CHK003** Loại sự kiện chưa nhận diện hoặc dữ liệu cũ hiển thị nhãn `"Chung"` và vẫn đánh dấu đọc bình thường. [FR-002, Edge Cases]
- [x] **CHK004** Portal không hiển thị lối tắt quản trị nội bộ CMS (`/admin/owners`). [Edge Cases]

## Session Isolation & Security

- [x] **CHK005** Query key tách theo `userId` (`["notifications", "me", userId]`), không chứa `accessToken` và không lưu server state vào Zustand. [FR-007, Decision C-01]
- [x] **CHK006** Luồng SSE truyền `audience=client`, kiểm tra `item.userId === userId`, đóng nguồn cũ khi token xoay vòng/logout/đổi tài khoản và xóa cache phiên trước. [FR-005, FR-007, SC-004]

## Reliability & Error Handling

- [x] **CHK007** Đánh dấu đã đọc bỏ qua mục đã đọc, chặn cập nhật từ phiên cũ (`isCurrent()`), báo lỗi rõ ràng và đồng bộ lại cache khi gặp `403`/`404`. [FR-003, FR-004, SC-002]
- [x] **CHK008** SSE `onopen` và terminal `onerror` (`EventSource.CLOSED`) tự đồng bộ lại lịch sử qua `GET`, khử trùng theo `id` và giữ thứ tự mới nhất trước. [FR-005, FR-006, SC-003]
- [x] **CHK009** Live full-stack E2E đo độ trễ `< 1000 ms` trên kết nối local ổn định, tắt trace chứa token/credential và dọn sạch schema tạm `uc02_fe_e2e_*`. [SC-003, Assumptions]
