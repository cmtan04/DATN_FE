import { useMutation } from "@tanstack/react-query";
import { createBooking } from "../api/location.api";
import type { CreateBookingRequest } from "../types";

export const useLocationBooking = () => {

  const createBookingMutation = useMutation({
    mutationFn: (params: CreateBookingRequest) => {
      return createBooking({
        ...params,
        locationId: Number(params.locationId),
      });
    },
  });

  const cancelBookingMutation = useMutation({
    mutationFn: async (bookingId: string | number) => {
      const { userApi } = await import("@modules/user/api/user.api");
      return userApi.cancelBooking(bookingId);
    },
    onSuccess: () => {
      // Handle successful booking cancellation, e.g., show a success message or refresh booking list
      alert("Booking cancelled successfully!");
    },
    onError: () => {
      // Handle errors, e.g., show an error message
      alert("Failed to cancel booking. Please try again.");
    },
  });
  return {
    createBooking: createBookingMutation.mutateAsync,
    cancelBooking: cancelBookingMutation.mutateAsync,
  };
};
