export const PaymentEndpoint = {
  CHECKOUT: "/transactions/checkout",
  CANCEL_BOOKING: "/transactions/cancel-booking",
  STREAM: (paymentId: number, token: string) => {
    const url = new URL(`http://localhost:8080/transactions/stream`);
    url.searchParams.set("paymentId", paymentId.toString());
    url.searchParams.set("token", token);
    return url.toString();
  },
} as const;
