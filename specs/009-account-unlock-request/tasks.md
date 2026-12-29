# Tasks: Yêu cầu mở khóa tài khoản trên cổng web

**Input**: [plan.md](plan.md), [spec.md](spec.md), [quickstart.md](quickstart.md). Viết test trước, thấy thất bại, rồi mới viết code.

- [X] T001 Chạy lint, unit, build, E2E giả lập làm mốc
- [X] T002 Thêm ca thất bại cho kịch bản 1 đến 10 vào `src/modules/auth/pages/signIn/index.test.tsx`, ca hộp thoại vào `src/modules/auth/components/AuthModal/index.test.tsx`, ca `401` vào `src/shared/services/axiosClient.test.ts` (FR-001 đến FR-008)
- [X] T003 Thêm API, kiểu, `useBlockedSignIn`, `BlockedAccount`; nối vào trang và hộp thoại (FR-001 đến FR-008)
- [X] T004 Thêm tài khoản bị khóa vào `src/shared/services/mock/portalMockAdapter.ts` kèm test (FR-009)
- [X] T005 Viết `e2e/uc01-account-unlock.spec.ts` và `e2e/uc01-account-unlock-live.spec.ts` (kịch bản 11); chạy toàn bộ quickstart (SC-001 đến SC-003)
- [X] T006 Cập nhật `docs/task.md`, `docs/usecase-audit.md` (UC-01.1)

Thứ tự: T001 → T002 → T003 → T004 → T005 → T006.
