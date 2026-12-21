import { axiosClient } from "@shared/services/axiosClient";
import { cancelBookingTransaction } from "@shared/services/bookingHistory";
import type {
  CheckoutPaymentRequest,
  CheckoutPaymentResponse,
  CancelBookingRequest,
  CancelBookingResponse,
} from "../types";
import { PaymentEndpoint } from "./payment.endpoints";

export const createCheckout = async (
  payload: CheckoutPaymentRequest,
): Promise<CheckoutPaymentResponse> => {
  const response = await axiosClient.post<CheckoutPaymentResponse>(
    PaymentEndpoint.CHECKOUT,
    payload,
  );

  return response.data;
};

export const cancelBooking = async (
  payload: CancelBookingRequest,
): Promise<CancelBookingResponse> => cancelBookingTransaction(payload);

