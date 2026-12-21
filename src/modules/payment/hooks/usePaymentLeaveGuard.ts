import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

interface UsePaymentLeaveGuardProps {
  enabled: boolean;
  bookingCode?: string;
  locationId?: string | number;
}

export const usePaymentLeaveGuard = ({
  enabled,
}: UsePaymentLeaveGuardProps) => {
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  // 1. Browser Back / Forward guard using popstate (preserves hold on leave)
  useEffect(() => {
    if (!enabled) return;

    window.history.pushState({ isPaymentGuard: true }, "", window.location.href);

    const handlePopState = () => {
      window.history.pushState({ isPaymentGuard: true }, "", window.location.href);
      setPendingTarget("BACK");
      setIsModalOpen(true);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [enabled]);

  // 2. Document link click interception for in-app navigation
  useEffect(() => {
    if (!enabled) return;

    const handleDocumentClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest("a");
      if (!target) return;

      const targetAttr = target.getAttribute("target");
      if (targetAttr === "_blank") return;

      const href = target.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;

      try {
        const url = new URL(href, window.location.origin);
        if (
          url.origin === window.location.origin &&
          (url.pathname !== window.location.pathname ||
            url.search !== window.location.search)
        ) {
          event.preventDefault();
          event.stopPropagation();
          const targetPath = `${url.pathname}${url.search}${url.hash}`;
          setPendingTarget(targetPath);
          setIsModalOpen(true);
        }
      } catch {
        // Ignored
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [enabled]);

  // Leave page while keeping booking hold alive until holdExpiresAt
  const handleConfirmLeave = useCallback(() => {
    const target = pendingTarget;
    setIsModalOpen(false);
    setPendingTarget(null);

    if (target === "BACK" || !target) {
      navigate(toAbsolutePath(ROUTER_PATH.USER_BOOKINGS));
    } else {
      navigate(target);
    }
  }, [navigate, pendingTarget]);

  const handleCancelLeave = useCallback(() => {
    setIsModalOpen(false);
    setPendingTarget(null);
  }, []);

  return {
    isModalOpen,
    isCancellingLeave: false,
    handleConfirmLeave,
    handleCancelLeave,
  };
};
