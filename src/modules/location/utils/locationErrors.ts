import { isAxiosError } from "axios";

export const getLocationMutationErrorMessage = (error: unknown) => {
  if (isAxiosError(error)) {
    const responseData = error.response?.data as
      | { message?: string }
      | undefined;
    return (
      responseData?.message ?? "Không thể cập nhật. Vui lòng thử lại."
    );
  }

  return "Không thể cập nhật. Vui lòng thử lại.";
};
