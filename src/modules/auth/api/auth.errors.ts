import axios from "axios";

export const getAuthErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    if (
      error.code === "ECONNABORTED" ||
      error.message?.toLowerCase().includes("timeout")
    ) {
      return "Yêu cầu phản hồi quá thời gian quy định. Vui lòng kiểm tra lại hòm thư email hoặc thử lại sau.";
    }

    if (error.code === "ERR_NETWORK" || !error.response) {
      return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng của bạn.";
    }

    const responseData = error.response.data;

    if (responseData && typeof responseData === "object") {
      if ("message" in responseData) {
        if (typeof responseData.message === "string") {
          return responseData.message;
        }
        if (
          Array.isArray(responseData.message) &&
          responseData.message.length > 0 &&
          typeof responseData.message[0] === "string"
        ) {
          return responseData.message[0];
        }
      }
    }
  }

  return "Không thể hoàn tất yêu cầu. Vui lòng thử lại.";
};
