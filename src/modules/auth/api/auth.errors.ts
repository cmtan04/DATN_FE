import axios from "axios";
import { extractApiErrorMessage } from "@/shared/utils/api-error";
import type { AccountLock } from "../types";

export const getAuthErrorMessage = (error: unknown) =>
  extractApiErrorMessage(error, "Không thể hoàn tất yêu cầu. Vui lòng thử lại.");

/** The lock that refused a sign-in, if that was the reason. */
export const getAccountLock = (error: unknown): AccountLock | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  const data = error.response?.data as
    | { code?: string; lock?: AccountLock }
    | undefined;
  return data?.code === "AUTH_ACCOUNT_BLOCKED" ? data.lock : undefined;
};

/** No answer or a crash: the server may still have done what was asked. */
export const isOutcomeUnknown = (error: unknown) => {
  if (!axios.isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === undefined || status >= 500;
};

/** The account was not judged, so what was known of it still holds. */
export const isUnanswered = (error: unknown) =>
  isOutcomeUnknown(error) ||
  (axios.isAxiosError(error) && error.response?.status === 429);
