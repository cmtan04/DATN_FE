import { useQuery } from "@tanstack/react-query";
import { fetchBanks } from "@shared/services/bookingHistory";

/** Loaded only while a refund account form is open; the list rarely changes. */
export const useBanks = (enabled: boolean) =>
  useQuery({
    queryKey: ["banks"],
    queryFn: fetchBanks,
    enabled,
    staleTime: Infinity,
    retry: 1,
  });
