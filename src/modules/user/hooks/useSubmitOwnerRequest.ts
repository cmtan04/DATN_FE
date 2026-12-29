import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi } from "../api/user.api";
import type { OwnerRequestPayload } from "../type";
import { currentUserQueryKey } from "./useUpdateCurrentUser";

export const useSubmitOwnerRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OwnerRequestPayload) =>
      userApi.submitOwnerRequest(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(currentUserQueryKey, user);
    },
  });
};
