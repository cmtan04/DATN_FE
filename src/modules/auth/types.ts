import type { User } from "@/shared/types/user.types";

export type AuthAudience = "client" | "cms";
export type OtpPurpose = "REG" | "RESET" | "OWN";

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
  audience?: AuthAudience;
}

export interface UnlockRequest {
  id: number;
  message: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectReason: string | null;
  createdAt: string;
  decidedAt: string | null;
}

/** Why a sign-in was refused, with the newest request since the lock. */
export interface AccountLock {
  reason: string | null;
  lockedAt: string | null;
  unlockRequest: UnlockRequest | null;
}

export interface AskUnlockInput {
  email: string;
  password: string;
  message: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface VerifyEmailRequest {
  email: string;
  otp: string;
}

export interface LogoutRequest {
  refreshToken?: string;
}

export interface AuthMessageResponse {
  success?: boolean;
  status?: boolean;
  message?: string;
  resetToken?: string;
}

export interface GetOtpRequest {
  email: string;
  purpose?: OtpPurpose;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  purpose?: OtpPurpose;
}

export interface ResetPasswordRequest {
  resetToken: string;
  password: string;
}

export interface ForgotPasswordOtpFormValues {
  otp: string;
}

export interface ForgotPasswordResetFormValues {
  newPassword: string;
  confirmPassword: string;
}

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: User;
  message?: string;
}

export interface SignUpFormValues extends RegisterRequest {
  confirmPassword: string;
  termsAccepted: boolean;
}

export interface OwnerRegisterRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string;
  description?: string;
  otp?: string;
  verificationToken?: string;
}

export interface OwnerRegisterResponse {
  message: string;
  applicationId: number;
  ownerRequestStatus: number;
}

export interface AuthRedirectLocation {
  pathname?: string;
  search?: string;
  hash?: string;
}

export type LoginRequiredSource = "intercept" | "protected-route";

export interface SignInLocationState {
  from?: AuthRedirectLocation;
  email?: string;
}
