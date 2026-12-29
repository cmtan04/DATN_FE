import { USER_ROLE, type User } from "@/shared/types/user.types";

export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;
export const PHONE_REGEX = /^(\+84|0)[0-9]{8,10}$/;
export const OTP_REGEX = /^\d{6}$/;

export const IMAGE_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024;

export const trimNormalize = (value: unknown) =>
  typeof value === "string" ? value.trim() : value;

export const isValidHttpUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const isValidMediaOrRelativeUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) {
    return false;
  }

  if (trimmed.startsWith("/")) {
    return trimmed.length > 1;
  }

  return isValidHttpUrl(trimmed);
};

export const isClientPortalUser = (user: User | null | undefined): user is User => {
  if (!user) {
    return false;
  }

  return (
    user.userRole === USER_ROLE.OWNER || user.userRole === USER_ROLE.USER
  );
};

export const ADMIN_PORTAL_BLOCKED_MESSAGE =
  "Tài khoản Quản trị viên không được phép đăng nhập trên cổng khách hàng. Vui lòng sử dụng cổng CMS quản trị.";
