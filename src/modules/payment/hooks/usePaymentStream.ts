import { useEffect, useRef, useCallback } from "react";
import { getAccessToken } from "@shared/services/auth.storage";
import {
  MOCK_SSE_EVENT,
  isMockModeEnabled,
  type MockSsePayload,
} from "@shared/services/mock/mockConfig";
import { PaymentEndpoint } from "../api/payment.endpoints";
import type { PaymentStreamEvent } from "../types";

interface UsePaymentStreamParams {
  enabled: boolean;
  paymentId?: number;
  onStatusChange?: (event: PaymentStreamEvent) => void;
  onOpen?: () => void;
  onError?: () => void;
}

export const usePaymentStream = ({
  enabled,
  paymentId,
  onStatusChange,
  onOpen,
  onError,
}: UsePaymentStreamParams) => {
  const onStatusChangeRef = useRef(onStatusChange);
  const onOpenRef = useRef(onOpen);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const connect = useCallback(() => {
    const token = getAccessToken();

    if (!enabled || !paymentId || !token) {
      return undefined;
    }

    const url = PaymentEndpoint.STREAM(paymentId, token);
    const eventSource = new EventSource(url);

    eventSource.onopen = () => {
      onOpenRef.current?.();
    };

    eventSource.onerror = () => {
      if (eventSource.readyState === EventSource.CLOSED) {
        onErrorRef.current?.();
      }
    };

    eventSource.onmessage = (event: MessageEvent<string>) => {
      const parsed = parsePaymentEvent(event.data);

      if (parsed && parsed.paymentId === paymentId) {
        onStatusChangeRef.current?.(parsed);
      }
    };

    return eventSource;
  }, [enabled, paymentId]);

  useEffect(() => {
    if (isMockModeEnabled()) {
      if (!enabled) return undefined;
      const handleMockEvent = (evt: Event) => {
        const payload = (evt as CustomEvent<MockSsePayload>).detail;
        if (payload?.channel !== "payment") return;
        const parsed = parsePaymentEvent(JSON.stringify(payload.data));
        if (parsed && (!paymentId || parsed.paymentId === paymentId)) {
          onStatusChangeRef.current?.(parsed);
        }
      };
      window.addEventListener(MOCK_SSE_EVENT, handleMockEvent);
      return () => {
        window.removeEventListener(MOCK_SSE_EVENT, handleMockEvent);
      };
    }

    const eventSource = connect();

    return () => {
      eventSource?.close();
    };
  }, [connect, enabled, paymentId]);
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
