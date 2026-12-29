# Implementation Plan: Yêu cầu mở khóa tài khoản trên cổng web

**Branch**: `009-account-unlock-request` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

## Summary

Khi đăng nhập trả `AUTH_ACCOUNT_BLOCKED` kèm `lock`, hiện lý do và ô gửi `POST /auth/unlock-requests`. Lý do các lựa chọn ở [research.md](research.md).

## Technical Context

**Stack**: React 19, Ant Design 6, TanStack Query 5, Zustand 5, Axios. Không thêm dependency.

**Testing**: Vitest, Playwright (giả lập và live với `be-datn` thật)

**Constraints**: Không sửa cấu hình, `.env`; cần backend spec 023

**Scale/Scope**: 1 user story, 1 component mới

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module | Đạt. Tất cả trong module `auth` |
| II. Phiên client | Đạt. Qua Axios client chung; gửi yêu cầu không tạo phiên |
| III. Đặt phòng, thanh toán | Không chạm tới |
| IV. Trạng thái | Đạt. Không chép dữ liệu server sang Zustand. Gửi yêu cầu là lệnh một lần, không có dữ liệu cần đệm, nên không qua mutation (R3) |
| V. Đơn giản, kiểm chứng | Đạt. Không thư viện mới |

Kiểm tra lại sau thiết kế: đạt.

## Blast radius

Luồng đăng nhập thường, phiên và làm mới token không đổi. Chạm vào đăng nhập (auth): người dùng đã giao làm hết và merge ngày 2026-12-24.

## Source Code

```text
src/modules/auth/
├── api/{auth.api,auth.endpoints,auth.errors}.ts
├── types.ts
├── hooks/useBlockedSignIn.ts                # giữ trạng thái khóa, dùng ở cả hai nơi
├── components/BlockedAccount/index.tsx      # kèm styles.scss
├── components/AuthModal/index.tsx           # kèm index.test.tsx
└── pages/signIn/index.tsx                   # kèm index.test.tsx
src/app/providers/AuthProvider.tsx           # không giữ mật khẩu trong bộ đệm
src/shared/services/axiosClient.test.ts
src/shared/services/mock/portalMockAdapter.ts
e2e/uc01-account-unlock.spec.ts, e2e/uc01-account-unlock-live.spec.ts
```

## Complexity Tracking

Không có vi phạm.
