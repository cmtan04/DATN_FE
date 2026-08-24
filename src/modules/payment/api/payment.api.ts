import { axiosClient } from "@shared/services/axiosClient";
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
): Promise<CancelBookingResponse> => {
  const response = await axiosClient.post<CancelBookingResponse>(
    PaymentEndpoint.CANCEL_BOOKING,
    payload,
  );

  return response.data;
};

