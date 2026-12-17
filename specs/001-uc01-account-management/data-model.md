# Data Model: `UC-01` Account Management (`fe-datn`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

---

## 1. Enumerations & Constants (`src/shared/types/user.types.ts`, `src/modules/auth/types.ts`)

| Enum / Constant | Values | Meanings & Portal Rules |
|---|---|---|
| `USER_ROLE` | `ADMIN = 0`, `OWNER = 1`, `USER = 2` | `fe-datn` (`aud = "client"`) allows `OWNER (1)` and `USER (2)` ONLY. `ADMIN (0)` MUST be rejected on sign-in and session bootstrap. |
| `OWNER_REQUEST_STATUS` | `NONE = 0`, `PENDING = 1`, `APPROVED = 2`, `REJECTED = 3` | Tracks Customer -> Owner upgrade application lifecycle (`UC-01.7`). |
| `OTP_PURPOSE` | `"REG" \| "RESET" \| "OWN"` | `REG`: customer email verification; `RESET`: forgot-password recovery; `OWN`: owner upgrade & public owner registration. |

---

## 2. Entities & Validation Contracts

### 2.1 `User` (`src/shared/types/user.types.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `User.id` | `number` | Positive integer user ID from backend (`GET /users/me`, `PATCH /users/me`, `POST /users/me/owner-request`). |
| `User.email` | `string` | Valid email; always displayed read-only on profile/upgrade views (`never` editable in `PersonalInfoForm`). |
| `User.userRole` | `number` | One of `0` (`ADMIN` - rejected), `1` (`OWNER` - `"Chủ nhà"`), `2` (`USER` - `"Người dùng"`). Never label role `0` as valid in client UI. |
| `User.ownerRequestStatus` | `number` | One of `0` (`NONE`), `1` (`PENDING`), `2` (`APPROVED`), `3` (`REJECTED`). |
| `User.status` | `string` | Account status (`"ACTIVE"`, `"INACTIVE"`, `"BLOCKED"`). |
| `User.profile` | `{ fullName: string; phoneNumber: string; avatarUrl?: string } \| null` | Strict Tuần 5 ERD shape — NO `bio` field (`Q-03`). |

### 2.2 `LoginRequest` (`src/modules/auth/types.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `LoginRequest.email` | `string` | Required, trimmed, valid email format, max `255` chars. |
| `LoginRequest.password` | `string` | Required, non-empty string, `6..255` chars. |
| `LoginRequest.rememberMe` | `boolean \| undefined` | Optional boolean (`false` default); forwarded as-is to `POST /auth/sign-in` while `auth.storage.ts` persists tokens in `localStorage`. |
| `LoginRequest.audience` | `"client"` | Always injected as `"client"` by `authApi.signIn` (`UC-01.1`, `Q-01`). |

### 2.3 `RegisterRequest` & `VerifyEmailRequest` (`src/modules/auth/types.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `RegisterRequest.fullName` | `string` | Required, trimmed, `1..255` chars. |
| `RegisterRequest.email` | `string` | Required, trimmed, valid email format, max `255` chars. |
| `RegisterRequest.phoneNumber` | `string` | Required, trimmed, matches `PHONE_REGEX = /^(\+84\|0)[0-9]{8,10}$/`, max `50` chars. |
| `RegisterRequest.password` | `string` | Required, `6..255` chars, matches `PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/` (at least 1 letter and 1 digit). UI requires `confirmPassword` matching `password`. |
| `VerifyEmailRequest.email` | `string` | Required, trimmed, valid email of pending registration. |
| `VerifyEmailRequest.otp` | `string` | Required, trimmed, exact 6 digits (`/^\d{6}$/`). |

### 2.4 `OtpSendRequest`, `OtpVerifyRequest` & `ResetPasswordRequest` (`src/modules/auth/types.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `OtpSendRequest.email` | `string` | Required, trimmed, valid email format, max `255` chars. |
| `OtpSendRequest.purpose` | `"REG" \| "RESET" \| "OWN"` | Explicitly supplied by each flow (`"REG"`, `"RESET"`, or `"OWN"`). |
| `OtpVerifyRequest.email` | `string` | Required, trimmed, valid email format. |
| `OtpVerifyRequest.otp` | `string` | Required, trimmed, exact 6 digits (`/^\d{6}$/`). |
| `OtpVerifyRequest.purpose` | `"REG" \| "RESET" \| "OWN"` | Explicitly supplied by each flow; returns `{ success, message, resetToken? }`. |
| `ResetPasswordRequest.resetToken` | `string` | Required non-empty token returned by `POST /otp/verify` (`purpose: "RESET"`). |
| `ResetPasswordRequest.password` | `string` | Required, `6..255` chars, matches `PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/`. UI requires `confirmPassword` matching `password`. |

### 2.5 `UpdateCurrentUserPayload` & `ChangePasswordPayload` (`src/modules/user/type.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `UpdateCurrentUserPayload.fullName` | `string \| undefined` | Optional, trimmed, `1..255` chars when provided. |
| `UpdateCurrentUserPayload.phoneNumber` | `string \| undefined` | Optional, trimmed, matches `PHONE_REGEX = /^(\+84\|0)[0-9]{8,10}$/`, max `50` chars when provided. |
| `UpdateCurrentUserPayload.avatarUrl` | `string \| undefined` | Optional valid URL (`http(s)://...` or `/...`), max `500` chars. |
| `ChangePasswordPayload.currentPassword` | `string` | Required, non-empty string (`1..255` chars). |
| `ChangePasswordPayload.newPassword` | `string` | Required, `6..255` chars, matches `PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/`. |
| `ChangePasswordPayload.confirmPassword` | `string` | Required, exact match with `newPassword`. |

### 2.6 `OwnerRequestPayload` (`src/modules/user/type.ts`) & `OwnerRegisterRequest` (`src/modules/auth/types.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `OwnerRegisterRequest.fullName` | `string` | Required (visitor flow only), trimmed, `1..255` chars. |
| `OwnerRegisterRequest.email` | `string` | Required (visitor flow only), trimmed, valid email format, max `255` chars. |
| `OwnerRegisterRequest.phoneNumber` | `string` | Required (visitor flow only), trimmed, matches `PHONE_REGEX = /^(\+84\|0)[0-9]{8,10}$/`, max `50` chars. |
| `OwnerRegisterRequest.password` | `string` | Required (visitor flow only), `6..255` chars, matches `PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/`. UI requires matching `confirmPassword`. |
| `OwnerRequestPayload.businessName` / `OwnerRegisterRequest.businessName` | `string` | Required in BOTH flows, trimmed, `1..255` chars. |
| `OwnerRequestPayload.businessAddress` / `OwnerRegisterRequest.businessAddress` | `string` | Required in BOTH flows, trimmed, `1..500` chars. |
| `OwnerRequestPayload.identityDocUrl` / `OwnerRegisterRequest.identityDocUrl` | `string \| undefined` | Optional, trimmed valid `http(s)://` URL, max `500` chars. Authenticated upgrade supports Cloudinary image upload (`image/*`, `<= 5 MB`) OR URL input; visitor flow accepts URL input only. |
| `OwnerRequestPayload.description` / `OwnerRegisterRequest.description` | `string \| undefined` | Optional, trimmed, max `2000` chars (aligned with backend DTOs). |
| `OwnerRequestPayload.verificationToken` / `OwnerRegisterRequest.verificationToken` | `string` | Required in BOTH flows before submission (resolved from `POST /otp/verify` with `purpose: "OWN"`). |
| `OwnerRegisterResponse.applicationId` / `OwnerRegisterResponse.ownerRequestStatus` | `number` | Backend confirmation (`ownerRequestStatus = 1` Pending) returned by `POST /auth/owner-register`. |

### 2.7 `UploadSignature` & `UploadFile` (`src/shared/services/upload.service.ts`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `UploadSignatureRequest.resourceType` | `"image"` | Always `"image"` for UC-01 avatar & identity document uploads. |
| `UploadSignatureRequest.purpose` | `"general"` | Always `"general"` for UC-01 avatar & identity document uploads. |
| `UploadSignatureResponse.cloudName` | `string` | Cloudinary cloud name returned by `POST /upload/signature`. |
| `UploadSignatureResponse.apiKey` | `string` | Cloudinary API key for signed multipart upload. |
| `UploadSignatureResponse.timestamp` | `number` | Unix signature timestamp. |
| `UploadSignatureResponse.signature` | `string` | HMAC signature for direct Cloudinary upload. |
| `UploadSignatureResponse.folder` | `string` | Target Cloudinary folder path. |
| `UploadSignatureResponse.resourceType` | `string` | Signed resource type (`"image"`). |
| `UploadSignatureResponse.uploadUrl` | `string` | Signed Cloudinary upload endpoint URL. |
| `UploadSignatureResponse.maxFileSize` | `number` | Backend-signed max byte cap (e.g., `10485760`); client still enforces `5 MB` cap before calling `/upload/signature`. |
| `UploadSignatureResponse.allowedMimeTypes` | `string[]` | Backend allowlist (e.g., `["image/jpeg", "image/png", "image/webp"]`). |
| `UploadFile.mimeType` | `File["type"]` | Pre-checked BEFORE `/upload/signature`: must match `["image/jpeg", "image/png", "image/webp"]` (and backend `allowedMimeTypes` when present). |
| `UploadFile.size` | `File["size"]` | Pre-checked BEFORE `/upload/signature`: `file.size > 0` and `file.size <= Math.min(5 * 1024 * 1024, maxFileSize ?? 5 * 1024 * 1024)`. |
