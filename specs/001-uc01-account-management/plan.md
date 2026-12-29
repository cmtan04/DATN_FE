# Implementation Plan: Quản Lý Tài Khoản Cổng Web Khách Hàng (UC-01)

**Branch**: `001-uc01-account-management` | **Date**: `2026-12-17` | **Spec**: [spec.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/spec.md)

**Input**: Feature specification from `/specs/001-uc01-account-management/spec.md`, aligned with backend contract [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md) (`Q-01`–`Q-03`).

## Summary

Complete all 7 user stories of `UC-01` (`UC-01.1` through `UC-01.7`) on `fe-datn` (StayHub Desktop Web Portal):
- **`UC-01.1` (Sign-In & Client Scope)**: Inject `audience: "client"` on login, enforce client role guard (`USER` & `OWNER` only; reject `ADMIN` on both sign-in & `GET /users/me` bootstrap with immediate token clearing), surface exact backend failure reasons, redirect authenticated users off guest auth pages, clean up `axiosClient` (remove debug `console.log`, complete `AUTH_ENDPOINT` bypass list, emit `AUTH_TOKEN_REFRESHED_EVENT` so SSE stays synchronized).
- **`UC-01.2` (Resilient Sign-Out)**: Always attach `refreshToken` to `POST /auth/logout` and run token/TanStack Query cache/SSE teardown in `finally`/`onSettled` regardless of backend/network errors; await `signOut()` in `NavAccountMenu`.
- **`UC-01.3` (Change Password)**: Enforce `PASSWORD_REGEX` (letter + digit, `6..255`), send `confirmPassword` in `POST /users/me/change-password`, reset form on success, and surface exact backend errors via shared `extractApiErrorMessage`.
- **`UC-01.4` (Profile & Avatar)**: Lock `email` read-only, omit `bio` (`Q-03`) and fake hardcoded stats (`"5"`/`"3"`), enforce `PHONE_REGEX` + trim + dirty no-op check, implement Cloudinary signed avatar upload (`/upload/signature`) and propagate `avatarUrl` to `UserAvatar` on both `ProfilePage` and `NavAccountMenu`.
- **`UC-01.5` (Forgot Password)**: Explicit `purpose: "RESET"` on `POST /otp/send` and `POST /otp/verify`, enforce `PASSWORD_REGEX` on new password, trim inputs.
- **`UC-01.6` (Customer Sign-Up + Email OTP `REG`)**: Do NOT store tokens on `POST /auth/sign-up`; transition immediately to a 2-step `REG` Email OTP verification screen (`POST /auth/verify-email`), 60s resend (`POST /otp/send`), email edit rollback, and redirect to `/signin`.
- **`UC-01.7` (Owner Registration — Both Paths)**:
  - **Path A (Authenticated Customer Upgrade)**: `OwnerUpgradeSection` inside `ProfilePage` (and link from `NavAccountMenu`), rendering role/status (`Chủ nhà`, `Đang chờ duyệt`, `Bị từ chối`), collecting business fields + optional Cloudinary upload OR URL `identityDocUrl` + `OWN` 6-digit OTP verification -> `POST /users/me/owner-request`.
  - **Path B (Public Visitor Registration)**: Public route `/register-owner` linked from `NavBar`, `SignIn`, and `SignUp` (redirecting authenticated `USER` to `/user/profile#owner-upgrade` and `OWNER` to `/user/profile`), collecting account + business fields + optional URL `identityDocUrl` (never calling JWT-protected `/upload/signature`) + `OWN` 6-digit OTP verification -> `POST /auth/owner-register`.

## Technical Context

**Language/Version**: TypeScript `~6.0.2`, React `^19.2.4`, Vite `^8.0.0`  
**Primary Dependencies**: Ant Design `^6.3.5`, `@ant-design/icons`, `react-router-dom` `^7.13.2`, `@tanstack/react-query` `^5.95.2`, Axios `^1.14.0`, Zustand `^5.0.12`, Sass `^1.99.0`  
**Storage**: Browser `localStorage` (`accessToken`, `refreshToken`) + Cloudinary signed upload via backend `/upload/signature`  
**Testing**: Vitest + `@testing-library/react` + `@testing-library/jest-dom` + `@testing-library/user-event` + `jsdom` (unit/component via standalone `vitest.config.ts`) + Playwright `@playwright/test` `^1.59.1` (E2E via `playwright.config.ts` on `PLAYWRIGHT_PORT || "5175"`)  
**Target Platform**: Desktop Web Browser (Chromium / Evergreen)  
**Project Type**: Modular SPA Frontend Web Portal (`fe-datn`)  
**Performance Goals**: Instant client-side form feedback before HTTP calls; <1s local logout/SSE teardown; strict ESLint/TypeScript zero-error build  
**Constraints**: Protected build configs `vite.config.ts` and `clean-deprecated.js` remain untouched (`package.json` test additions pre-approved by user); no new `src/shared -> @modules/*` imports; `userRole === 0` (`ADMIN`) strictly blocked; Playwright `page.route` handlers restricted to `xhr`/`fetch`/`eventsource`  
**Scale/Scope**: UC-01 account lifecycle across auth/user/shared/app modules (`7` stories, `5` routes, `10`+ components/hooks)

## Constitution Check

*GATE: Checked pre-design and re-checked post-design against `d:\DATN\CODE\fe-datn\.specify\memory\constitution.md`.*

- **Principle I (Feature-Modular Client Architecture)**: **PASS**. Auth pages/API stay in `src/modules/auth/`, user/profile/owner-upgrade stay in `src/modules/user/`, shared UI (`NavBar`, `NavAccountMenu`, `UserAvatar`) & pure helpers (`auth-validation.ts`, `api-error.ts`, `upload.service.ts`) stay in `src/shared/` without adding any new `src/shared -> @modules/*` imports. `src/app/` wires providers and routes (`ProtectedRoute`, `WebRouter`).
- **Principle II (Client Session Scope & Role Guardrails)**: **PASS**. `audience: "client"` enforced on login; `Admin` (`userRole === 0`) rejected at both login and bootstrap; token refresh & logout cleanup centralized cleanly.
- **Principle III (Real-Time Booking & Payment UX Integrity)**: **PASS**. SSE connection lifecycle in `useNotificationStream` stays active for valid sessions, reconnects on `AUTH_TOKEN_REFRESHED_EVENT`, and closes immediately on logout/expiration without breaking downstream booking/payment pages.
- **Principle IV (State Separation & Type Safety)**: **PASS**. Server state managed in TanStack Query (`currentUserQueryKey`), no server data mirrored in Zustand; AntD 6 current props (`<Alert title=...>`, `<Space orientation="vertical">`) & React 19 ESLint hooks compliance; `npm run build` (`clean-deprecated.js` + `tsc -b && vite build`) and `npm run lint` verified to 0 errors.
- **Principle V (Pragmatic Verification & Simplicity)**: **PASS**. YAGNI respected (shared `auth-validation.ts` & `api-error.ts` eliminate duplicate regex/error logic); `bio` omitted (`Q-03`); unit tests (Vitest + RTL) + Chromium Playwright E2E (`e2e/uc01-account.spec.ts`) verify every UC-01 flow.
- **Development Workflow & Protected Files**: **PASS**. Standalone `vitest.config.ts` preserves protected `vite.config.ts` and `clean-deprecated.js`; `package.json` Vitest/RTL additions pre-approved by user; feature work isolated on branch `001-uc01-account-management`.

## Project Structure

### Documentation (this feature)

```text
specs/001-uc01-account-management/
├── spec.md                         # Feature specification (US1-US7, Clarifications, FRs, SCs)
├── plan.md                         # This file
├── research.md                     # Codebase gap audit & Vitest/Playwright/AntD6 decisions
├── data-model.md                   # Exact DTOs, enums & field validation rules
├── quickstart.md                   # Verification runbook
├── contracts/
│   └── fe-uc01-api-ui.md           # API endpoints, route contracts, error rules, E2E mock guard
├── checklists/
│   ├── requirements.md             # Spec quality checklist (16/16)
│   └── security-ux.md              # Security & UX pre-implementation checklist
└── tasks.md                        # Executable TDD-ordered task breakdown
```

### Source Code (`d:\DATN\CODE\fe-datn`)

```text
package.json                        # (Pre-approved) Add Vitest/RTL devDependencies + "test": "vitest run"
vitest.config.ts                    # Standalone Vitest jsdom config mirroring vite aliases (leaves vite.config.ts untouched)
playwright.config.ts                # Dedicated PLAYWRIGHT_PORT || "5175" with --strictPort
eslint.config.js                    # Ignore playwright-report/test-results; Node/Vitest globals for test/config files

src/
├── test/
│   └── setup.ts                    # @testing-library/jest-dom + matchMedia/ResizeObserver polyfills for AntD 6 in jsdom
├── app/
│   ├── providers/
│   │   └── AuthProvider.tsx        # Client role guard (login & bootstrap), login error surfacing, resilient signOut, guest->home
│   └── router/
│       ├── routes.ts               # Add ROUTER_NAME.OWNER_REGISTER / ROUTER_PATH.OWNER_REGISTER
│       ├── Route.tsx               # Mount public /register-owner route
│       └── ProtectedRoute.tsx      # Respect Admin rejection / unauthenticated gating cleanly
├── modules/
│   ├── auth/
│   │   ├── index.ts                # Export OwnerRegister & updated types
│   │   ├── types.ts                # LoginRequest (+audience), VerifyEmailRequest, OtpPurpose, OwnerRegisterRequest/Response
│   │   ├── api/
│   │   │   ├── auth.endpoints.ts   # Add VERIFY_EMAIL & OWNER_REGISTER endpoints
│   │   │   ├── auth.errors.ts      # Delegate to shared extractApiErrorMessage with localized defaults
│   │   │   └── auth.api.ts         # Pass audience="client", add verifyEmail & ownerRegister
│   │   ├── hooks/
│   │   │   └── useForgotPasswordFlow.ts  # Pass explicit purpose="RESET"
│   │   └── pages/
│   │       ├── signIn/index.tsx    # Show actual backend/role errors, redirect if authenticated, link to /register-owner
│   │       ├── signUp/index.tsx    # 2-step SignUp + 6-digit REG Email OTP verification + 60s resend + error display
│   │       ├── forgotPassword/index.tsx # Strengthen password rules + trim normalize
│   │       └── ownerRegister/index.tsx  # New UC-01.7 Path B public visitor Owner Sign-Up (+style.scss if needed)
│   └── user/
│       ├── type.ts                 # Update ChangePasswordPayload (+confirmPassword) & add OwnerRequestPayload
│       ├── api/
│       │   └── user.api.ts         # submitOwnerRequest(payload) accepting OwnerRequestPayload
│       ├── hooks/
│       │   ├── useUpdateCurrentUser.ts   # Extract backend errors via extractApiErrorMessage
│       │   ├── useSubmitOwnerRequest.ts  # Pass OwnerRequestPayload & extract error cleanly
│       │   └── useNotificationStream.ts  # Listen to AUTH_TOKEN_REFRESHED_EVENT for token updates
│       ├── components/
│       │   ├── PersonalInfoForm/index.tsx    # Lock email readOnly, PHONE_REGEX, no-op guard, avatar upload, no bio
│       │   ├── ChangePasswordForm/index.tsx  # PASSWORD_REGEX, confirmPassword payload, .catch()
│       │   └── OwnerUpgradeSection/index.tsx # New UC-01.7 Path A authenticated Customer -> Owner upgrade + OWN OTP
│       └── pages/
│           └── ProfilePage/index.tsx         # Avatar display/upload, honest account status (no fake stats/Admin role), mount OwnerUpgradeSection
└── shared/
    ├── types/
    │   └── user.types.ts           # USER_ROLE & OWNER_REQUEST_STATUS constants, strict User profile interface (no bio)
    ├── utils/
    │   ├── auth-validation.ts      # Shared PASSWORD_REGEX, PHONE_REGEX, OTP_REGEX, URL check, trim normalizer, role guard helpers
    │   └── api-error.ts            # Pure extractApiErrorMessage helper (no @modules/* imports)
    ├── services/
    │   ├── axiosClient.ts          # Remove debug console.log, ensure all AUTH_ENDPOINT routes excluded, emit AUTH_TOKEN_REFRESHED_EVENT
    │   └── upload.service.ts       # Authenticated Cloudinary signed upload (POST /upload/signature -> Cloudinary secure_url)
    └── components/
        ├── UserAvatar/index.tsx    # Support src media resolution cleanly with fallback initials
        └── NavBar/
            ├── index.tsx           # Add guest "Trở thành chủ nhà" link to /register-owner
            └── NavAccountMenu/index.tsx # Await signOut(), pass avatarUrl to UserAvatar, add "Đăng ký làm chủ nhà" link

e2e/
└── uc01-account.spec.ts            # Playwright E2E covering UC-01.1..UC-01.7 with isApiRequest route guard
```

**Structure Decision**: Retain `fe-datn` feature-modular React/Vite layout (`app` / `modules/{auth,user}` / `shared`) with standalone `vitest.config.ts` and `e2e/uc01-account.spec.ts`.

## Complexity Tracking

No Constitution violations require exceptions.
