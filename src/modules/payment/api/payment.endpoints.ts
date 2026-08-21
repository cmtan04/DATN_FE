export const PaymentEndpoint = {
  CHECKOUT: "/payments/checkout",
  CHECK_UPDATE: (token: string, cancel?: boolean) =>
    `/payments/check-update/${token}${cancel ? "?cancel=true" : ""}`,
  STREAM: (paymentId: number, token: string) => {
    const baseURL = import.meta.env.VITE_API_BASE_URL || "";
    const normalizedBaseURL = baseURL.replace(/\/$/, "");
    const url = new URL(
      `${normalizedBaseURL}/payments/stream/${paymentId}`,
      window.location.origin,
    );
    url.searchParams.set("token", token);
    return url.toString();
  },
} as const;
