# Quickstart Validation Guide: `UC-01` Account Management (`fe-datn`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

## Prerequisites

- Working directory: `d:\DATN\CODE\fe-datn`
- Node.js & npm dependencies installed (including Vitest + Testing Library devDependencies from Phase 1 setup)
- Playwright Chromium browser installed

## Validation Commands

1. **Unit & Component Tests (`Vitest` + React Testing Library)**:
   ```powershell
   Set-Location d:\DATN\CODE\fe-datn
   npm test
   ```
   Expected: All unit suites under `src/**/*.test.{ts,tsx}` pass (`UC-01.1`–`UC-01.7` validation, `axiosClient` refresh, `AuthProvider` Admin guard & logout cleanup, `PersonalInfoForm` & avatar upload, `ChangePasswordForm`, `ForgotPassword`, `SignUp` Email OTP, `OwnerUpgradeSection` & `OwnerRegister`).

2. **ESLint Check**:
   ```powershell
   Set-Location d:\DATN\CODE\fe-datn
   npm run lint
   ```
   Expected: `0` errors and `0` warnings across app and test files.

3. **TypeScript & Production Bundle Build**:
   ```powershell
   Set-Location d:\DATN\CODE\fe-datn
   npm run build
   ```
   Expected: `clean-deprecated.js` + `tsc -b && vite build` succeed with exit code `0`.

4. **Playwright E2E Tests (Dedicated Port `5175`)**:
   ```powershell
   Set-Location d:\DATN\CODE\fe-datn
   npm run test:e2e -- e2e/uc01-account.spec.ts e2e/smoke.spec.ts
   ```
   Expected: Chromium E2E specs pass across all 7 UC-01 user journeys (`UC-01.1`–`UC-01.7`) + smoke test without uncaught console/page errors or Vite port collision.

## Manual Cross-Reference

- Data validation bounds: [data-model.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/data-model.md)
- API & UI route contracts: [fe-uc01-api-ui.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/contracts/fe-uc01-api-ui.md)
