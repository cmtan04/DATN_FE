export const MOCK_SSE_EVENT = "stayhub:mock-sse";

export const isMockModeEnabled = (): boolean => {
  return (
    import.meta.env.VITE_USE_MOCK === "true" && import.meta.env.MODE !== "test"
  );
};

export interface MockSsePayload {
  channel: "notification" | "payment";
  data: unknown;
}

export const emitMockSseEvent = (payload: MockSsePayload) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<MockSsePayload>(MOCK_SSE_EVENT, { detail: payload }));
};
