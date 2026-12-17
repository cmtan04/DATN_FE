import { extractApiErrorMessage } from "@/shared/utils/api-error";

export const getAuthErrorMessage = (error: unknown) =>
  extractApiErrorMessage(error, "Không thể hoàn tất yêu cầu. Vui lòng thử lại.");
