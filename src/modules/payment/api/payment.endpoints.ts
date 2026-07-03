export const PaymentEndpoint = {
  CHECKOUT: "/payments/checkout",
  CHECK_UPDATE: (token: string, cancel?: boolean) =>
    `/payments/check-update/${token}${cancel ? "?cancel=true" : ""}`,
} as const;
