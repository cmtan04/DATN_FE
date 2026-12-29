# Implementation Plan: Nút đánh dấu tất cả thông báo là đã đọc

**Branch**: `008-mark-all-read` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/008-mark-all-read/spec.md`

## Summary

Thêm một nút vào bảng thông báo mở từ chuông, gọi `PATCH /notifications/read-all` rồi cập nhật bộ nhớ đệm sau khi có xác nhận. Lý do ở [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: React 19, Ant Design 6, TanStack Query 5, Axios. Không thêm dependency.

**Storage**: Không có; bộ nhớ đệm TanStack Query

**Testing**: Vitest, Playwright (giả lập API và live với `be-datn` thật)

**Project Type**: web app (portal)

**Performance Goals**: Một yêu cầu cho mỗi lần bấm

**Constraints**: Không sửa `package.json`, `.env`, cấu hình; cần backend spec 020

**Scale/Scope**: 2 user story, 9 yêu cầu, 1 nút

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module | Đạt. Sửa đúng nơi đang chứa thông báo, không thêm phụ thuộc giữa các module |
| II. Phiên client | Đạt. Gọi qua Axios client chung; phía do token quyết định |
| III. Đặt phòng, thanh toán | Đạt. Không chạm tới |
| IV. Trạng thái | Đạt. Dữ liệu server chỉ ở TanStack Query, không chép sang Zustand |
| V. Đơn giản, kiểm chứng | Đạt. Không thư viện mới; chạy lint, build, Playwright |

Kiểm tra lại sau thiết kế: đạt.

## Blast radius

Chỉ thêm hàm mới và một nút. `useMarkNotificationRead` không đổi.

## Project Structure

### Documentation (this feature)

```text
specs/008-mark-all-read/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/mark-all-read.md
└── checklists/{requirements,ux}.md
```

### Source Code (repository root)

```text
src/modules/user/api/user.api.ts, user.endpoints.ts  # gọi API
src/modules/user/hooks/useNotifications.ts  # useMarkAllNotificationsRead
src/shared/components/NavBar/NavNotifications/index.tsx  # nút
src/shared/components/NavBar/NavNotifications/style.scss  # hàng chứa nút
src/shared/services/mock/portalMockAdapter.ts  # API dữ liệu mẫu
```

**Structure Decision**: Sửa tại chỗ, không thêm module.

## Complexity Tracking

Không có vi phạm.
