import axios from "axios";

const GENERIC_HTTP_MESSAGES = new Set([
  "network error",
  "bad request",
  "unauthorized",
  "forbidden",
  "not found",
  "conflict",
  "internal server error",
]);

const isGenericErrorString = (value: string): boolean => {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  return (
    /^request failed with status code \d+$/i.test(normalized) ||
    GENERIC_HTTP_MESSAGES.has(normalized)
  );
};

export const extractApiErrorMessage = (
  error: unknown,
  fallback = "Không thể hoàn tất yêu cầu. Vui lòng thử lại.",
): string => {
  if (axios.isAxiosError(error)) {
    if (
      error.code === "ECONNABORTED" ||
      error.message?.toLowerCase().includes("timeout")
    ) {
      return "Yêu cầu phản hồi quá thời gian quy định. Vui lòng thử lại sau.";
    }

    if (error.code === "ERR_NETWORK" || !error.response) {
      return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng của bạn.";
    }

    const responseData = error.response.data;

    if (responseData && typeof responseData === "object") {
      if ("message" in responseData) {
        const rawMessage = responseData.message;
        if (typeof rawMessage === "string" && rawMessage.trim()) {
          return rawMessage.trim();
        }
        if (Array.isArray(rawMessage)) {
          const validMessages = rawMessage
            .filter(
              (item): item is string =>
                typeof item === "string" && item.trim().length > 0,
            )
            .map((item) => item.trim());
          if (validMessages.length > 0) {
            return validMessages.join(", ");
          }
        }
      }

      if (
        "error" in responseData &&
        typeof responseData.error === "string" &&
        !isGenericErrorString(responseData.error)
      ) {
        return responseData.error.trim();
      }
    }

    if (error.message && !isGenericErrorString(error.message)) {
      return error.message.trim();
    }

    return fallback;
  }

  if (error instanceof Error && error.message && !isGenericErrorString(error.message)) {
    return error.message.trim();
  }

  return fallback;
};
