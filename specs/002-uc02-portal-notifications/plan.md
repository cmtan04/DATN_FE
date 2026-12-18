# Implementation Plan: Quản lý thông báo cá nhân trên Desktop Web Portal

**Branch**: `002-uc02-portal-notifications` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

**Input**: Đặc tả UC-02.1–02.3, SRS Tuần 4 §4.2 và NFR-02, hợp đồng backend UC-02 đã kiểm chứng trên MySQL local.

## Summary

Cập nhật luồng thông báo Portal (`UC-02.1`–`UC-02.3`) trong `src/modules/user/`, `src/app/providers/NotificationStream.tsx` và `src/shared/components/NavBar/NavNotifications/` để dùng `GET /notifications/me?includeUnreadCount=true`, tách TanStack Query key theo `userId`, bổ sung nhãn phân loại (`type`) với fallback `"Chung"`, trạng thái tải/trống/lỗi + nút `"Thử lại"` và thao tác bàn phím, phản hồi lỗi + đồng bộ lại `PATCH /notifications/:id/read` (chặn gọi lặp và phiên cũ), và kết nối SSE `audience=client` có tự đồng bộ lại lịch sử khi mở/kết nối lại hoặc `EventSource.CLOSED`.

## Technical Context

**Language/Version**: TypeScript 6 và React 19.

**Primary Dependencies**: Vite 8, Ant Design 6, TanStack Query 5, Axios, React Router 7, Sass và EventSource trình duyệt.

**Storage**: Lịch sử ghi ở backend; snapshot thông báo trong TanStack `QueryClient` theo `userId` (không mirror trong Zustand).

**Testing**: Vitest, Playwright Chromium giả lập và live full-stack với `be-datn` UC-02 cùng MySQL local cổng `3306`.

**Target Platform**: Desktop Web Portal cho Khách hàng và Chủ cơ sở (`aud = "client"`).

**Project Type**: Ứng dụng web Vite.

**Performance Goals**: Danh sách tự đồng bộ lại khi kết nối lại; trong lượt live local với kết nối ổn định, đo từ trước khi gửi yêu cầu kích hoạt sự kiện thật đến khi thông báo hiển thị trên chuông đạt `< 1 giây` (NFR-02).

**Constraints**: Giữ ranh giới phiên `audience = "client"`, xử lý token qua `axiosClient` + `AUTH_TOKEN_REFRESHED_EVENT`, không ghi credential ra log/URL trace hoặc query key, không sửa tệp cấu hình bảo vệ (`package.json`, `vite.config.ts`, `vercel.json`, `clean-deprecated.js`, `.env*`, `.gitignore`).

**Scale/Scope**: Một kết nối SSE đang hoạt động mỗi phiên Portal, chuông `NavNotifications` trên `NavBar`, ba câu chuyện `UC-02.1`–`UC-02.3`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kiểm tra trước và sau thiết kế |
|---|---|
| I. Feature-Modular Client Architecture | Đạt. API/types/hooks giữ trong `src/modules/user/`, UI chuông giữ trong `src/shared/components/NavBar/NavNotifications/`, stream provider giữ ở `src/app/providers/NotificationStream.tsx`. |
| II. Client Session Scope & Role Guardrails | Đạt. Stream truyền `audience=client`, cache tách theo `userId`, kiểm tra `item.userId === userId`, dọn cache khi logout/đổi tài khoản. |
| III. Real-Time Booking & Payment UX Integrity | Đạt. SSE đẩy tin tức thì, tự resync lịch sử khi `onopen`/terminal `onerror`, chống trùng theo `id` và xử lý lỗi đọc rõ ràng. |
| IV. State Separation, Map Performance & Type Safety | Đạt. Server state chỉ nằm trong TanStack Query v5 (không mirror vào `notification.store.ts`), `npm run build` (`clean-deprecated.js` + `tsc -b && vite build`) và `npm run lint` đạt 0 lỗi. |
| V. Pragmatic Verification & Simplicity | Đạt. Tái sử dụng Axios/QueryClient/AntD hiện có, kiểm chứng đủ unit (Vitest), mocked E2E, và live full-stack E2E (`be-datn` + MySQL). |

## Project Structure

### Documentation (this feature)

```text
specs/002-uc02-portal-notifications/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   ├── requirements.md
│   └── notification-requirements.md
├── contracts/
│   └── portal-notifications.md
├── tasks.md
└── analysis-report.md
```

### Source Code (repository root)

```text
src/
├── app/providers/NotificationStream.tsx
├── modules/user/
│   ├── type.ts
│   ├── api/
│   │   ├── user.api.ts
│   │   └── user.api.test.ts
│   └── hooks/
│       ├── useNotifications.ts
│       ├── useNotifications.test.tsx
│       ├── useNotificationStream.ts
│       └── useNotificationStream.test.tsx
└── shared/components/NavBar/NavNotifications/
    ├── index.tsx
    ├── NavNotifications.test.tsx
    └── style.scss
e2e/
├── helpers/
│   ├── uc02-live-backend.cjs
│   └── uc02-live-db.ts
├── uc02-notifications.spec.ts
└── uc02-notifications-live.spec.ts
```

**Structure Decision**: Giữ nguyên kiến trúc module `user` + `NavNotifications` + `NotificationStream` hiện có; không thêm dependency mới và không sửa tệp cấu hình bảo vệ.

## Complexity Tracking

Không có ngoại lệ constitution.
