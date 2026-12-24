import { useCallback, useRef, type RefObject } from "react";
import { useBlocker, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { getAccessToken } from "@shared/services/auth.storage";

interface UsePaymentLeaveGuardProps {
  enabled: boolean;
  /** Set right before the page itself navigates away, when the payment is over. */
  isClosedRef: RefObject<boolean>;
}

/** Asks before any in-app navigation (link, button, Back) leaves an open payment. */
export const usePaymentLeaveGuard = ({
  enabled,
  isClosedRef,
}: UsePaymentLeaveGuardProps) => {
  const navigate = useNavigate();
  const isBackRef = useRef(false);
  const isLeavingRef = useRef(false);

  const blocker = useBlocker(({ currentLocation, nextLocation, historyAction }) => {
    const shouldBlock =
      enabled &&
      !isClosedRef.current &&
      !isLeavingRef.current &&
      // Signing out or an expired session must be able to leave.
      Boolean(getAccessToken()) &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search);
    if (shouldBlock) isBackRef.current = historyAction === "POP";
    return shouldBlock;
  });

  // Leave page while keeping booking hold alive until holdExpiresAt
  const handleConfirmLeave = useCallback(() => {
    if (blocker.state !== "blocked") return;
    if (!isBackRef.current) {
      blocker.proceed();
      return;
    }
    // Back would reopen the booking form of a room that is already held.
    isLeavingRef.current = true;
    blocker.reset();
    navigate(ROUTER_PATH.USER_BOOKINGS);
  }, [blocker, navigate]);

  const handleCancelLeave = useCallback(() => {
    if (blocker.state === "blocked") blocker.reset();
  }, [blocker]);

  return {
    isModalOpen: blocker.state === "blocked",
    handleConfirmLeave,
    handleCancelLeave,
  };
};
