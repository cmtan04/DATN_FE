# Frontend API & UI Contracts: `UC-01` Account Management (`fe-datn`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

---

## 1. Backend HTTP Endpoint Mapping (`axiosClient`)

| Use Case | Action | Method & Path | Request Payload | Success Response | Error Handling Contract |
|---|---|---|---|---|---|
| `UC-01.1` | Sign In | `POST /auth/sign-in` | `{ email, password, rememberMe, audience: "client" }` (`rememberMe` forwarded to API; tokens saved in `localStorage`) | `200 { message, accessToken, refreshToken }` -> `GET /users/me` | Reject `ADMIN` (`userRole === 0`) immediately (`clearAuthToken()` + localized error). Surface exact backend error message (`401` invalid credentials / unverified / blocked / inactive, `403` admin forbidden). |
| `UC-01.1` | Refresh Token | `POST /auth/refresh-token` | `{ refreshToken }` | `200 { message, accessToken }` | Centralized in `axiosClient` 401 interceptor; queue concurrent requests; skip for all `AUTH_ENDPOINT` URLs; on success persist token & emit `AUTH_TOKEN_REFRESHED_EVENT`; on failure clear storage & dispatch `AUTH_SESSION_EXPIRED_EVENT`. |
| `UC-01.2` | Logout | `POST /auth/logout` | Header `Authorization: Bearer <token>`, Body `{ refreshToken }` | `200 { message }` | Execute local cleanup (`clearAuthToken()`, `user = null`, `queryClient.clear()`, close SSE via `isAuthenticated=false`) inside `try/finally` regardless of server `200`/`401`/network failure; `NavAccountMenu` awaits `signOut()` before `navigate("/home")`. |
| `UC-01.3` | Change Password | `POST /users/me/change-password` | `{ currentPassword, newPassword, confirmPassword }` | `200 { message }` | Display `extractApiErrorMessage(err)` (`message.error`); reset form on success; prevent unhandled rejection. |
| `UC-01.4` | Get / Update Profile | `GET /users/me`, `PATCH /users/me` | `{ fullName?, phoneNumber?, avatarUrl? }` | `200 User` | `email` read-only; no `bio` field; skip `PATCH` on no-op (`trimmed values unchanged`); update `currentUserQueryKey` cache & header avatar/name; display `extractApiErrorMessage(err)`. |
| `UC-01.4`, `UC-01.7` (Auth) | Signed Image Upload | `POST /upload/signature` -> Cloudinary `POST uploadUrl` | `{ resourceType: "image", purpose: "general" }` -> FormData (`file`, `api_key`, `timestamp`, `signature`, `folder`) | `201/200 signature` -> `{ secure_url }` | Client pre-check BEFORE `/upload/signature`: `image/jpeg`, `image/png`, `image/webp` & `<= 5 MB` (also capped by `signature.maxFileSize` & `allowedMimeTypes`); authenticated flows ONLY (`ProfilePage` avatar, Customer Owner upgrade `identityDocUrl`). |
| `UC-01.5`, `UC-01.6`, `UC-01.7` | Send OTP | `POST /otp/send` | `{ email, purpose: "REG" \| "RESET" \| "OWN" }` | `200 { success, message }` | Start 60s countdown cooldown; surface backend error (`404`, `409`, rate limit). |
| `UC-01.5`, `UC-01.7` | Verify OTP (Token) | `POST /otp/verify` | `{ email, otp, purpose: "RESET" \| "OWN" }` | `200 { success, message, resetToken }` | Save `resetToken` (`verificationToken` for `OWN`); clear stored token immediately if email edits. |
| `UC-01.5` | Reset Password | `POST /auth/reset-password` | `{ resetToken, password }` | `200 { message }` | Enforce `PASSWORD_REGEX` + confirm match; navigate `/signin`. |
| `UC-01.6` | Customer Sign-Up | `POST /auth/sign-up` | `{ fullName, email, phoneNumber, password }` | `201 { message }` | **Do NOT store tokens**; transition to Step 2 Email OTP (`REG`) verification screen. |
| `UC-01.6` | Verify Registration Email | `POST /auth/verify-email` | `{ email, otp }` | `200 { success, message }` | On success toast confirmation and navigate to `/signin`. |
| `UC-01.7` (Path A) | Upgrade Customer to Owner | `POST /users/me/owner-request` | `{ businessName, businessAddress, identityDocUrl?, description?, verificationToken }` | `201 User` (`ownerRequestStatus: 1`) | Only allowed for `userRole === 2` when `ownerRequestStatus` is `NONE (0)` or `REJECTED (3)`. Update `currentUserQueryKey` cache with returned `User`. |
| `UC-01.7` (Path B) | Visitor Direct Owner Sign-Up | `POST /auth/owner-register` | `{ fullName, email, phoneNumber, password, businessName, businessAddress, identityDocUrl?, description?, verificationToken }` | `201 { message, applicationId, ownerRequestStatus }` | Public unauthenticated route (`/register-owner`). Show pending confirmation state & button to `/signin`. Never call `/upload/signature` here. |

---

## 2. Router & Navigation Contract (`src/app/router/`)

| Route Constant | Path | Access | Entry Points | Behavior When Authenticated |
|---|---|---|---|---|
| `ROUTER_PATH.SIGNIN` | `/signin` | Public (Guest) | `NavBar`, `SignUp`, `OwnerRegister`, `ForgotPassword`, `LoginRequiredModal` | Redirect to `redirectTo \|\| ROUTER_PATH.HOME` (if not blocked Admin). |
| `ROUTER_PATH.SIGNUP` | `/signup` | Public (Guest) | `NavBar`, `SignIn` | Redirect to `ROUTER_PATH.HOME`. |
| `ROUTER_PATH.FORGOT_PASSWORD` | `/forgot-password` | Public | `SignIn` | Public access preserved. |
| `ROUTER_PATH.OWNER_REGISTER` | `/register-owner` | Public (Guest) | `NavBar` (guest `"Trở thành chủ nhà"`), `SignIn`, `SignUp` | Deterministic redirect when authenticated: `USER` -> `/user/profile#owner-upgrade`, `OWNER` -> `/user/profile`. |
| `ROUTER_PATH.USER_PROFILE` / `ROUTER_PATH.PROFILE` | `/user/profile`, `/profile` | Protected (`Customer` / `Owner`) | `NavAccountMenu` (`"Thông tin cá nhân"` & `"Đăng ký làm chủ nhà"` -> `/user/profile#owner-upgrade`) | Renders profile info, avatar upload, change password, and Owner Upgrade section. |

---

## 3. Shared Error Extraction Contract (`src/shared/utils/api-error.ts`)

1. Inspect `error.response.data.message`:
   - If `string` (non-empty after trim) -> return it.
   - If `string[]` -> join non-empty strings with `", "`.
2. Else inspect `error.response.data.error` (if string and not a generic HTTP status phrase) or `error.message` when non-generic, ignoring boilerplate strings (`/^Request failed with status code \d+$/`, `"Network Error"`, `"Bad Request"`, `"Unauthorized"`, `"Forbidden"`, `"Conflict"`, `"Internal Server Error"`), falling back to caller-supplied Vietnamese default message.

---

## 4. Playwright E2E Network Mocking Contract (`e2e/uc01-account.spec.ts`)

All `page.route(...)` interceptors MUST enforce the resourceType guard so browser page navigations (`document`) and Vite ESM module loads (`script`) under `/src/modules/auth/...` or `/src/modules/user/...` NEVER get intercepted by API globs:

```ts
const isApiRequest = (route: Route) =>
  ["xhr", "fetch", "eventsource"].includes(route.request().resourceType());
```
