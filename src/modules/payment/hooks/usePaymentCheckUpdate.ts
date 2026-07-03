import { useQuery } from "@tanstack/react-query";
import { checkPaymentUpdate } from "../api/payment.api";
import { PAYMENT_QUERY_KEYS } from "../constants/queryKeys";

export const usePaymentCheckUpdate = (token?: string, cancel?: boolean) =>
  useQuery({
    queryKey: [...PAYMENT_QUERY_KEYS.checkUpdate(token ?? ""), cancel],
    queryFn: () => checkPaymentUpdate(token as string, cancel),
    enabled: Boolean(token),
    retry: false,
  });
