import { useMutation } from "@tanstack/react-query";
import { createBooking } from "../api/location.api";
import { cancelBooking } from "@/modules/payment/api/payment.api";
import type { CreateBookingRequest, CreateBookingResponse } from "../types";
import type { CancelBookingRequest, CancelBookingResponse } from "@/modules/payment/types";

export const useLocationBooking = () => {
  const createBookingMutation = useMutation<
    CreateBookingResponse,
    Error,
    CreateBookingRequest
  >({
    mutationFn: (params: CreateBookingRequest) => {
      return createBooking({
        ...params,
        locationId: Number(params.locationId),
      });
    },
  });

  const cancelBookingMutation = useMutation<
    CancelBookingResponse,
    Error,
    CancelBookingRequest
  >({
    mutationFn: (params: CancelBookingRequest) => {
      return cancelBooking(params);
    },
  });

  return {
    createBooking: createBookingMutation.mutateAsync,
    isCreatingBooking: createBookingMutation.isPending,
    cancelBooking: cancelBookingMutation.mutateAsync,
    isCancellingBooking: cancelBookingMutation.isPending,
  };
};
