export const PaymentEndpoint = {
  CHECKOUT: "/transactions/checkout",
  CANCEL_BOOKING: "/transactions/cancel-booking",
  STREAM: (paymentId: number, token: string) => {
    const url = new URL(
      `${import.meta.env.VITE_API_BASE_URL}/transactions/stream`,
    );
    url.searchParams.set("paymentId", paymentId.toString());
    url.searchParams.set("token", token);
    url.searchParams.set("audience", "client");
    return url.toString();
  },
} as const;
