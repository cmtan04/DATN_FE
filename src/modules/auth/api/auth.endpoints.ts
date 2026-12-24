export const AUTH_ENDPOINT = {
  signIn: "/auth/sign-in",
  unlockRequests: "/auth/unlock-requests",
  signUp: "/auth/sign-up",
  verifyEmail: "/auth/verify-email",
  ownerRegister: "/auth/owner-register",
  getOtp: "/otp/send",
  verifyOtp: "/otp/verify",
  resetPassword: "/auth/reset-password",
  refreshToken: "/auth/refresh-token",
  logout: "/auth/logout",
} as const;
