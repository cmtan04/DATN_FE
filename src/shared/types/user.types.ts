export const USER_ROLE = {
  ADMIN: 0,
  OWNER: 1,
  USER: 2,
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const OWNER_REQUEST_STATUS = {
  NONE: 0,
  PENDING: 1,
  APPROVED: 2,
  REJECTED: 3,
} as const;

export type OwnerRequestStatus =
  (typeof OWNER_REQUEST_STATUS)[keyof typeof OWNER_REQUEST_STATUS];

export interface UserProfile {
  fullName: string;
  phoneNumber: string;
  avatarUrl?: string;
}

export interface User {
  id: number;
  email: string;
  userRole?: number;
  ownerRequestStatus?: number;
  status?: string;
  profile?: UserProfile | null;
}
