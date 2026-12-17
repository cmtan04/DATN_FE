---

description: "Executable task list for UC-01 Account Management (fe-datn)"
---

# Tasks: Quản Lý Tài Khoản Cổng Web Khách Hàng (UC-01) (`fe-datn`)

**Input**: Design documents from `specs/001-uc01-account-management/`
**Prerequisites**: [plan.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/plan.md), [spec.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/spec.md), [research.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/research.md), [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md), [fe-uc01-api-ui.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/contracts/fe-uc01-api-ui.md)

**Tests**: Unit/component tests (Vitest + React Testing Library) and Chromium Playwright E2E specs are MANDATORY (write story unit tests first, observe failure, then implement minimal code to pass).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to User Story (`US1`–`US7`) from `spec.md`

---

## Phase 1: Setup (Test Tooling & Isolation Config)

**Purpose**: Install Vitest + React Testing Library + JSDOM and isolate Playwright port/ESLint globals without altering protected `vite.config.ts` or `clean-deprecated.js`.

- [X] T001 Install `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, and `jsdom` devDependencies and add `"test": "vitest run"` script in `package.json`
- [X] T002 [P] Create standalone `vitest.config.ts` mirroring path aliases (`@`, `@app`, `@modules`, `@shared`) with `jsdom` environment and `src/test/setup.ts` (excluding `e2e/**`, `node_modules/**`, `dist/**`)
- [X] T003 [P] Create JSDOM test setup in `src/test/setup.ts` registering `@testing-library/jest-dom` matchers plus `window.matchMedia` and `ResizeObserver` polyfills for Ant Design 6
- [X] T004 [P] Update `playwright.config.ts` to bind dedicated `PLAYWRIGHT_PORT || "5175"` (`--strictPort`, `reuseExistingServer: !process.env.CI`) and update `eslint.config.js` to ignore `playwright-report`/`test-results` and allow `vitest`/`node` globals in config/test files

---

## Phase 2: Foundational (Shared Validation, Error Handling, Upload, Axios & Auth/User Contracts)

**Purpose**: Core shared primitives and domain contracts that block all UC-01 stories (`FR-001`–`FR-013`).

**⚠️ CRITICAL**: Complete Phase 2 before any User Story implementation begins.

- [X] T005 [P] Create shared validation helpers (`PASSWORD_REGEX`, `PHONE_REGEX`, `OTP_REGEX`, strict `isValidHttpUrl` for `identityDocUrl` vs `isValidMediaOrRelativeUrl` for `avatarUrl`, whitespace trim helpers, `isClientPortalUser`) in `src/shared/utils/auth-validation.ts`
- [X] T006 [P] Create pure `extractApiErrorMessage(error, fallback)` helper (no `@modules/*` imports; filters generic HTTP phrases `"Request failed with status code ..."`, `"Network Error"`, `"Bad Request"`, `"Unauthorized"`, `"Forbidden"`, `"Conflict"`, `"Internal Server Error"`) in `src/shared/utils/api-error.ts` (`FR-002`)
- [X] T007 [P] Create authenticated signed media upload service (`UploadSignatureRequest.resourceType`, `UploadSignatureRequest.purpose`, `UploadSignatureResponse.cloudName`, `UploadSignatureResponse.apiKey`, `UploadSignatureResponse.timestamp`, `UploadSignatureResponse.signature`, `UploadSignatureResponse.folder`, `UploadSignatureResponse.resourceType`, `UploadSignatureResponse.uploadUrl`, `UploadSignatureResponse.maxFileSize`, `UploadSignatureResponse.allowedMimeTypes`, plus pre-request `UploadFile.mimeType` `image/jpeg|image/png|image/webp` and `UploadFile.size` `<= 5 MB` check per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md)) in `src/shared/services/upload.service.ts` (`FR-007`, `FR-012`)
- [X] T008 Update `USER_ROLE`, `OWNER_REQUEST_STATUS`, and strict `User` type (`User.id`, `User.email`, `User.userRole`, `User.ownerRequestStatus`, `User.status`, `User.profile` without `bio` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md)) in `src/shared/types/user.types.ts` (`FR-001`, `FR-006`)
- [X] T009 Clean up `src/shared/services/axiosClient.ts` (`FR-003`): remove debug `console.log`, ensure `/auth/verify-email` and `/auth/owner-register` are excluded from 401 refresh retries, and dispatch `AUTH_TOKEN_REFRESHED_EVENT` after refresh token persistence
- [X] T010 Update `src/modules/auth/api/auth.endpoints.ts`, `src/modules/auth/types.ts`, `src/modules/auth/api/auth.errors.ts`, and `src/modules/auth/api/auth.api.ts` for `LoginRequest` (`LoginRequest.email`, `LoginRequest.password`, `LoginRequest.rememberMe`, `LoginRequest.audience`), `RegisterRequest`, `VerifyEmailRequest`, `OtpSendRequest`, `OtpVerifyRequest`, `ResetPasswordRequest`, and `OwnerRegisterRequest`/`OwnerRegisterResponse` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md) (`FR-001`, `FR-002`, `FR-009`, `FR-010`, `FR-011`)
- [X] T011 Update `src/modules/user/type.ts`, `src/modules/user/api/user.api.ts`, `src/modules/user/hooks/useUpdateCurrentUser.ts`, and `src/modules/user/hooks/useSubmitOwnerRequest.ts` to add `ChangePasswordPayload.confirmPassword`, `UpdateCurrentUserPayload` fields, and `OwnerRequestPayload` fields (`OwnerRequestPayload.businessName`, `OwnerRequestPayload.businessAddress`, `OwnerRequestPayload.identityDocUrl`, `OwnerRequestPayload.description`, `OwnerRequestPayload.verificationToken` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md)) using `extractApiErrorMessage` (`FR-002`, `FR-005`, `FR-011`, `FR-012`)

**Checkpoint**: Shared contracts, validation, upload service, axios refresh, and API clients ready.

---

## Phase 3: User Story 1 - Client Sign-In, Admin Guard & Token Refresh (Priority: P1) 🎯 MVP

**Goal**: Authenticate `Customer`/`Owner` under `audience: "client"`, block `Admin` (`userRole === 0`) on both login and bootstrap, surface real backend failure messages, redirect signed-in guests away from `/signin`/`/signup`, and verify axios refresh + SSE token sync (`UC-01.1`, `FR-001`, `FR-002`, `FR-003`, `SC-002`).

**Independent Test**: Run `npx vitest run src/modules/auth/pages/signIn/index.test.tsx src/shared/services/axiosClient.test.ts` verifying client audience login, `Admin` rejection + token clearing, exact error toast, and 401 refresh concurrency.

### Tests for User Story 1

- [X] T012 [P] [US1] Write unit tests for `axiosClient` 401 single-flight refresh, auth-endpoint exclusion (including `/auth/verify-email` and `/auth/owner-register`), and `AUTH_SESSION_EXPIRED_EVENT` / `AUTH_TOKEN_REFRESHED_EVENT` in `src/shared/services/axiosClient.test.ts`
- [X] T013 [P] [US1] Write component tests for `SignIn` + `AuthProvider` covering `audience: "client"`, `Admin` rejection on both sign-in and bootstrap, exact backend error surfacing, whitespace trim, and authenticated redirect in `src/modules/auth/pages/signIn/index.test.tsx`

### Implementation for User Story 1

- [X] T014 [US1] Update `src/app/providers/AuthProvider.tsx` to enforce `isClientPortalUser` on both `signInMutation` and `getCurrentUser` bootstrap (clearing tokens immediately on `Admin`), and surface `getAuthErrorMessage` cleanly (`FR-001`, `FR-002`)
- [X] T015 [US1] Update `src/modules/user/hooks/useNotificationStream.ts` to listen to `AUTH_TOKEN_REFRESHED_EVENT` so active SSE streams reconnect with fresh tokens and close cleanly when `enabled` turns false (`FR-003`, `FR-004`)
- [X] T016 [US1] Update `src/modules/auth/pages/signIn/index.tsx` to bind `LoginRequest.email`, `LoginRequest.password`, `LoginRequest.rememberMe`, `LoginRequest.audience` (injected via `authApi.signIn` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md)), trim email, surface actual login failure toast, redirect already-authenticated non-Admin users to `/home` (or `redirectTo`), and display navigation links to forgot-password, sign-up, and public owner registration (`FR-001`, `FR-002`, `FR-003`, `FR-008`, `FR-011`)

**Checkpoint**: `UC-01.1` independently functional and verified by Vitest.

---

## Phase 4: User Story 2 - Resilient Sign-Out & SSE Teardown (Priority: P1)

**Goal**: Terminate session via `POST /auth/logout` with `{ refreshToken }` and guarantee local tokens, TanStack Query cache, user state, and SSE cleanup even on 401/network failure (`UC-01.2`, `FR-004`, `SC-003`).

**Independent Test**: Run `npx vitest run src/app/providers/AuthProvider.logout.test.tsx` verifying `refreshToken` delivery and full cache/token cleanup on both 200 and 401/network errors.

### Tests for User Story 2

- [X] T017 [P] [US2] Write unit tests for `AuthProvider` `signOut` + `NavAccountMenu` logout flow covering `{ refreshToken }` payload, `queryClient.clear()`, `clearAuthToken()`, and `onSettled`/`finally` resilience under API 401/network failure in `src/app/providers/AuthProvider.logout.test.tsx`

### Implementation for User Story 2

- [X] T018 [US2] Update `signOut` in `src/app/providers/AuthProvider.tsx` to automatically pass `getRefreshToken()` when `values.refreshToken` is omitted and run `clearAuthToken()`, `queryClient.clear()`, user state reset, and modal resets inside `onSettled`/`finally` (`FR-004`, `SC-003`)
- [X] T019 [US2] Update `src/shared/components/NavBar/NavAccountMenu/index.tsx` to await `signOut()` before navigating to `ROUTER_PATH.HOME` (`FR-004`)

**Checkpoint**: `UC-01.2` independently functional and verified by Vitest.

---

## Phase 5: User Story 6 - Customer Sign-Up with 6-Digit Email OTP Verification (Priority: P1)

**Goal**: Register customer via `POST /auth/sign-up` without storing premature tokens, then verify 6-digit `REG` Email OTP via `POST /auth/verify-email` with 60s resend cooldown via `POST /otp/send` (`UC-01.6`, `FR-002`, `FR-008`, `FR-010`, `SC-004`, `SC-005`).

**Independent Test**: Run `npx vitest run src/modules/auth/pages/signUp/index.test.tsx` verifying field validation, Step 1 -> Step 2 transition without storing tokens, OTP verification -> `/signin` redirect, 60s resend cooldown, and email edit reset.

### Tests for User Story 6

- [X] T020 [P] [US6] Write unit tests for 2-step `SignUp` (`POST /auth/sign-up` validation & 409 error -> Step 2 `POST /auth/verify-email`, 60s `POST /otp/send { purpose: "REG" }`, edit-email rollback, zero premature token storage) in `src/modules/auth/pages/signUp/index.test.tsx`

### Implementation for User Story 6

- [X] T021 [US6] Update `signUpMutation` in `src/app/providers/AuthProvider.tsx` to remove `handleAuthSuccess` token persistence (returning `AuthMessageResponse` cleanly) (`FR-010`)
- [X] T022 [US6] Refactor `src/modules/auth/pages/signUp/index.tsx` into a 2-step registration + Email OTP (`REG`) verification flow binding `RegisterRequest.fullName`, `RegisterRequest.email`, `RegisterRequest.phoneNumber`, `RegisterRequest.password`, `VerifyEmailRequest.email`, `VerifyEmailRequest.otp`, `OtpSendRequest.email`, and `OtpSendRequest.purpose` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md), enforcing `PASSWORD_REGEX`, `PHONE_REGEX`, `OTP_REGEX`, whitespace trim, 60s resend cooldown, email edit reset, backend error toast, and redirect if already authenticated (`FR-002`, `FR-003`, `FR-008`, `FR-010`)

**Checkpoint**: `UC-01.6` independently functional and verified by Vitest.

---

## Phase 6: User Story 3 - Change Password (Priority: P2)

**Goal**: Enforce `PASSWORD_REGEX` + `confirmPassword` match, send `{ currentPassword, newPassword, confirmPassword }`, catch rejections, and show backend error messages (`UC-01.3`, `FR-002`, `FR-005`, `SC-004`).

**Independent Test**: Run `npx vitest run src/modules/user/components/ChangePasswordForm/index.test.tsx` verifying validation blocking, full payload submission, form reset, and backend error toast.

### Tests for User Story 3

- [X] T023 [P] [US3] Write unit tests for `ChangePasswordForm` verifying `PASSWORD_REGEX` + confirm-match client validation, `{ currentPassword, newPassword, confirmPassword }` submission, form reset on success, and extracted backend error toast in `src/modules/user/components/ChangePasswordForm/index.test.tsx`

### Implementation for User Story 3

- [X] T024 [US3] Update `src/modules/user/components/ChangePasswordForm/index.tsx` to bind `ChangePasswordPayload.currentPassword`, `ChangePasswordPayload.newPassword`, and `ChangePasswordPayload.confirmPassword` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md) with `validateFirst` rules, form reset on success, and `.catch(() => undefined)` unhandled-rejection guard (`FR-002`, `FR-005`)

**Checkpoint**: `UC-01.3` independently functional and verified by Vitest.

---

## Phase 7: User Story 4 - View & Edit Personal Profile + Avatar Upload (Priority: P2)

**Goal**: Lock `email` read-only, omit `bio` and fake stats, validate `fullName`/`phoneNumber`, guard no-op submits, support Cloudinary avatar upload, and sync avatar across `ProfilePage` and `NavAccountMenu` (`UC-01.4`, `FR-006`, `FR-007`, `FR-008`, `SC-004`).

**Independent Test**: Run `npx vitest run src/modules/user/pages/ProfilePage/index.test.tsx` verifying read-only `email`, absence of `bio`/fake counters, no-op PATCH prevention, valid PATCH + avatar upload, and `UserAvatar` `src` rendering.

### Tests for User Story 4

- [X] T025 [P] [US4] Write unit tests for `ProfilePage`, `PersonalInfoForm`, and `UserAvatar` covering read-only `email`, no `bio` / fake stats, `PHONE_REGEX` validation, no-op submit guard, image upload validation/PATCH, and synchronized `avatarUrl` rendering in `src/modules/user/pages/ProfilePage/index.test.tsx`

### Implementation for User Story 4

- [X] T026 [P] [US4] Update `src/shared/components/UserAvatar/index.tsx` to forward resolved `src` cleanly alongside initials fallback (`FR-007`)
- [X] T027 [US4] Update `src/shared/components/NavBar/NavAccountMenu/index.tsx` to pass resolved `avatarUrl` (`resolveMediaUrl`) into `UserAvatar` (`FR-007`, `FR-011`)
- [X] T028 [US4] Update `src/modules/user/components/PersonalInfoForm/index.tsx` to bind `UpdateCurrentUserPayload.fullName` and `UpdateCurrentUserPayload.phoneNumber` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md), keep `User.email` strictly `disabled readOnly`, trim inputs, prevent no-op PATCH submissions, and catch rejections cleanly (`FR-006`, `FR-008`)
- [X] T029 [US4] Update `src/modules/user/pages/ProfilePage/index.tsx` to render `UserAvatar` with `User.profile` (`avatarUrl`) + Cloudinary image upload calling `upload.service.ts` -> `PATCH /users/me` (`UpdateCurrentUserPayload.avatarUrl` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md)), replace hardcoded `"5"`/`"3"` counters and `"Quản trị viên"` label with genuine `User.userRole` (`Chủ nhà`/`Người dùng`) and `User.ownerRequestStatus` status, and omit `bio` (`FR-006`, `FR-007`)

**Checkpoint**: `UC-01.4` independently functional and verified by Vitest.

---

## Phase 8: User Story 5 - Forgot Password via Email OTP `RESET` (Priority: P2)

**Goal**: Pass explicit `purpose: "RESET"` in OTP send/verify, enforce `PASSWORD_REGEX` + trim in `ForgotPassword`, and verify 3-step recovery (`UC-01.5`, `FR-002`, `FR-008`, `FR-009`, `SC-004`).

**Independent Test**: Run `npx vitest run src/modules/auth/pages/forgotPassword/index.test.tsx` verifying `purpose: "RESET"`, 60s resend cooldown, password regex enforcement, and `/signin` navigation.

### Tests for User Story 5

- [X] T030 [P] [US5] Write unit tests for `ForgotPassword` & `useForgotPasswordFlow` covering explicit `purpose: "RESET"`, 60s resend cooldown, `PASSWORD_REGEX` enforcement, backend errors, and `/signin` redirect in `src/modules/auth/pages/forgotPassword/index.test.tsx`

### Implementation for User Story 5

- [X] T031 [US5] Update `src/modules/auth/hooks/useForgotPasswordFlow.ts` and `src/modules/auth/pages/forgotPassword/index.tsx` to supply `OtpSendRequest.email`, `OtpSendRequest.purpose` (`"RESET"`), `OtpVerifyRequest.email`, `OtpVerifyRequest.otp`, `OtpVerifyRequest.purpose` (`"RESET"`), `ResetPasswordRequest.resetToken`, and `ResetPasswordRequest.password` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md) with `PASSWORD_REGEX`, `OTP_REGEX`, `validateFirst`, trim `normalize`, and `resetToken` invalidation whenever email changes (`FR-002`, `FR-008`, `FR-009`)

**Checkpoint**: `UC-01.5` independently functional and verified by Vitest.

---

## Phase 9: User Story 7 - Dual-Path Owner Registration (Priority: P2)

**Goal**: Support BOTH authenticated Customer Owner Upgrade (`POST /users/me/owner-request` + Cloudinary upload or URL + `OWN` OTP on `ProfilePage` / `NavAccountMenu`) AND public Visitor Owner Sign-Up (`POST /auth/owner-register` + optional URL + `OWN` OTP on `/register-owner` linked from `NavBar`, `SignIn`, `SignUp`) (`UC-01.7`, `FR-008`, `FR-011`, `FR-012`, `FR-013`, `SC-006`).

**Independent Test**: Run `npx vitest run src/modules/user/components/OwnerUpgradeSection/index.test.tsx src/modules/auth/pages/ownerRegister/index.test.tsx` verifying status badges (`NONE`/`PENDING`/`APPROVED`/`REJECTED`), `OWN` OTP flow, uploaded/URL identity doc, public `/register-owner` URL-only submission without `/upload/signature`, and confirmation screen.

### Tests for User Story 7

- [X] T032 [P] [US7] Write unit tests for `OwnerUpgradeSection` covering `OWNER`/`PENDING`/`REJECTED`/`NONE` states, `OWN` OTP send (`60s` cooldown) & verify, optional Cloudinary image upload or URL `identityDocUrl`, and `POST /users/me/owner-request` submission in `src/modules/user/components/OwnerUpgradeSection/index.test.tsx`
- [X] T033 [P] [US7] Write unit tests for `OwnerRegister` verifying public visitor fields, URL-only `identityDocUrl` (no `/upload/signature` calls), `OWN` OTP verification + email-change token invalidation, `POST /auth/owner-register`, and pending confirmation UI in `src/modules/auth/pages/ownerRegister/index.test.tsx`

### Implementation for User Story 7

- [X] T034 [P] [US7] Add public route `ROUTER_NAME.OWNER_REGISTER` (`"register-owner"`) & `ROUTER_PATH.OWNER_REGISTER` in `src/app/router/routes.ts`, mount route in `src/app/router/Route.tsx`, and export `OwnerRegister` in `src/modules/auth/index.ts` (`FR-011`)
- [X] T035 [US7] Create `src/modules/user/components/OwnerUpgradeSection/index.tsx` and mount it in `src/modules/user/pages/ProfilePage/index.tsx`, rendering status UI (`NONE`, `PENDING`, `APPROVED`, `REJECTED`), `OWN` Email OTP verification (`OtpSendRequest.purpose` = `"OWN"`, `OtpVerifyRequest.purpose` = `"OWN"`), optional image upload via `upload.service.ts` OR URL input, and submitting `OwnerRequestPayload.businessName`, `OwnerRequestPayload.businessAddress`, `OwnerRequestPayload.identityDocUrl`, `OwnerRequestPayload.description`, `OwnerRequestPayload.verificationToken` per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md) (`FR-008`, `FR-011`, `FR-012`, `FR-013`)
- [X] T036 [US7] Add `"Đăng ký làm chủ nhà"` link in `src/shared/components/NavBar/NavAccountMenu/index.tsx` for `Customer` (`userRole === 2`) navigating to `/user/profile#owner-upgrade`, and add guest `"Trở thành chủ nhà"` action in `src/shared/components/NavBar/index.tsx` navigating to `ROUTER_PATH.OWNER_REGISTER` (`FR-011`)
- [X] T037 [US7] Create `src/modules/auth/pages/ownerRegister/index.tsx` and link to it from `SignIn`/`SignUp`, redirecting authenticated users (`USER` -> `/user/profile#owner-upgrade`, `OWNER` -> `/user/profile`), capturing `OwnerRegisterRequest.fullName`, `OwnerRegisterRequest.email`, `OwnerRegisterRequest.phoneNumber`, `OwnerRegisterRequest.password`, `OwnerRegisterRequest.businessName`, `OwnerRegisterRequest.businessAddress`, URL-only `OwnerRegisterRequest.identityDocUrl`, `OwnerRegisterRequest.description`, and `OwnerRegisterRequest.verificationToken` (`OWN` OTP verified, cleared whenever email changes) -> rendering `OwnerRegisterResponse.applicationId` & `OwnerRegisterResponse.ownerRequestStatus` pending confirmation per [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md) (`FR-002`, `FR-008`, `FR-011`, `FR-012`, `SC-006`)

**Checkpoint**: `UC-01.7` dual flows independently functional and verified by Vitest.

---

## Phase 10: Polish, Playwright E2E & Verification Gates

**Purpose**: End-to-end verification across all 7 UC-01 flows (`SC-001`–`SC-006`), lint/type/build checks, and audit synchronization.

- [X] T038 Create Playwright E2E suite in `e2e/uc01-account.spec.ts` covering `UC-01.1` through `UC-01.7` (`Client` login, `Admin` block, resilient logout, change password, profile/avatar upload without `bio`, forgot password, SignUp + Email OTP `REG`, Customer Owner Upgrade & Guest Owner Registration) with mandatory `isApiRequest` (`xhr`/`fetch`/`eventsource`) route guards (`SC-001`–`SC-006`)
- [X] T039 Run full verification suite (`npm test`, `npm run lint`, `npm run build`, `npm run test:e2e -- e2e/uc01-account.spec.ts e2e/smoke.spec.ts`) in `d:\DATN\CODE\fe-datn` per [quickstart.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/quickstart.md) (`SC-001`)
- [X] T040 Update UC-01 audit statuses (`UC-01.1`–`UC-01.7` -> `PASS`) in `docs/usecase-audit.md` and `docs/task.md` (`SC-001`)

---

## Dependencies & Execution Order

- **Setup (Phase 1)**: Must finish `T001`–`T004` before running `npm test` / `npm run test:e2e`.
- **Foundational (Phase 2)**: `T005`–`T011` block ALL story phases (`US1`–`US7`).
- **P1 Stories**: `US1` (Phase 3), `US2` (Phase 4), `US6` (Phase 5) depend only on Phase 2 and can execute independently once Phase 2 passes (`US2` shares `AuthProvider.tsx` with `US1`/`US6`, so update `AuthProvider.tsx` sequentially).
- **P2 Stories**: `US3` (Phase 6), `US4` (Phase 7), `US5` (Phase 8), `US7` (Phase 9) depend only on Phase 2 (`US7` `T035` mounts onto `ProfilePage` from `US4` `T029` and `T036` shares `NavAccountMenu` with `US4` `T027`).
- **Polish & Verification (Phase 10)**: Runs after `US1`–`US7` complete.

### Parallel Opportunities

- Phase 1: `T002`, `T003`, `T004` can run in parallel after/alongside `T001`.
- Phase 2: `T005`, `T006`, `T007` can run in parallel.
- Within each User Story phase: unit test tasks `[P]` run first to establish red TDD baseline before implementing production files.

## Implementation Strategy

1. **MVP First**: Phases 1–3 deliver Client Sign-In, Admin role guard, exact error handling, and single-flight 401 refresh (`UC-01.1`).
2. **Core P1 Auth Completeness**: Add Phase 4 (`UC-01.2` resilient logout) and Phase 5 (`UC-01.6` Sign-Up + Email OTP `REG`).
3. **Self-Service Account & Owner Onboarding**: Complete Phases 6–9 (`UC-01.3`, `UC-01.4`, `UC-01.5`, `UC-01.7` dual paths), then run Playwright E2E + full build/lint/test gates in Phase 10.
