import { useEffect, useRef, useCallback } from "react";
import { getAccessToken } from "@shared/services/auth.storage";
import { PaymentEndpoint } from "../api/payment.endpoints";
import type { PaymentStreamEvent } from "../types";

interface UsePaymentStreamParams {
  enabled: boolean;
  paymentId?: number;
  onStatusChange?: (event: PaymentStreamEvent) => void;
}

export const usePaymentStream = ({
  enabled,
  paymentId,
  onStatusChange,
}: UsePaymentStreamParams) => {
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  const connect = useCallback(() => {
    const token = getAccessToken();

    if (!enabled || !paymentId || !token) {
      return undefined;
    }

    const url = PaymentEndpoint.STREAM(paymentId, token);
    const eventSource = new EventSource(url);

    eventSource.onmessage = (event: MessageEvent<string>) => {
      const parsed = parsePaymentEvent(event.data);

      if (parsed) {
        onStatusChangeRef.current?.(parsed);
      }
    };

    return eventSource;
  }, [enabled, paymentId]);

  useEffect(() => {
    const eventSource = connect();

    return () => {
      eventSource?.close();
    };
  }, [connect]);
};

const parsePaymentEvent = (rawData: string): PaymentStreamEvent | null => {
  try {
    const value = JSON.parse(rawData) as unknown;

    return isPaymentStreamEvent(value) ? value : null;
  } catch {
    return null;
  }
};

const isPaymentStreamEvent = (
  value: unknown,
): value is PaymentStreamEvent => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const event = value as Partial<PaymentStreamEvent>;

  return (
    typeof event.paymentId === "number" &&
    typeof event.bookingId === "number" &&
    event.paymentStatus !== undefined &&
    event.bookingStatus !== undefined
  );
};
