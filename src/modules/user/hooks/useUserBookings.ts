import { useQuery } from "@tanstack/react-query";
import { userApi } from "../api/user.api";

export const useUserBookings = (params: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}) => {
  return useQuery({
    queryKey: ["user-bookings", params],
    queryFn: () => userApi.getUserBookings(params),
  });
};
