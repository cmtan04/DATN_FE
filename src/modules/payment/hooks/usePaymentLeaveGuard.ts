import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { App as AntdApp } from "antd";
import { ROUTER_PATH } from "@app/router/routes";
import { cancelBooking } from "@/modules/payment/api/payment.api";

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

interface UsePaymentLeaveGuardProps {
  enabled: boolean;
  bookingCode?: string;
  locationId?: string | number;
}

export const usePaymentLeaveGuard = ({
  enabled,
  bookingCode,
  locationId,
}: UsePaymentLeaveGuardProps) => {
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  // 1. Browser reload / tab close (beforeunload)
  useEffect(() => {
    if (!enabled) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
      return "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [enabled]);

  // 2. Browser Back / Forward guard using popstate
  useEffect(() => {
    if (!enabled) return;

    // Push a dummy history state entry to trap the back button
    window.history.pushState({ isPaymentGuard: true }, "", window.location.href);

    const handlePopState = () => {
      // Re-push current state immediately to keep user on the page
      window.history.pushState({ isPaymentGuard: true }, "", window.location.href);
      setPendingTarget("BACK");
      setIsModalOpen(true);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [enabled]);

  // 3. Document link click interception for in-app navigation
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

  // Confirm leave & cancel deposit payment
  const handleConfirmLeave = useCallback(async () => {
    if (!bookingCode) {
      setIsModalOpen(false);
      return;
    }

    setIsCancelling(true);

    try {
      await cancelBooking({
        bookingCode,
        reason: "Khách hàng rời khỏi trang thanh toán",
      });
      message.success("Đã hủy thanh toán cọc thành công.");
      setIsModalOpen(false);

      const target = pendingTarget;
      setPendingTarget(null);

      if (target === "BACK") {
        navigate(toAbsolutePath(ROUTER_PATH.PAYMENT_CANCELLED), {
          replace: true,
          state: { locationId },
        });
      } else if (target) {
        navigate(target);
      } else {
        navigate(toAbsolutePath(ROUTER_PATH.PAYMENT_CANCELLED), {
          replace: true,
          state: { locationId },
        });
      }
    } catch {
      message.error("Không thể hủy thanh toán cọc. Vui lòng thử lại.");
    } finally {
      setIsCancelling(false);
    }
  }, [bookingCode, locationId, message, navigate, pendingTarget]);

  // Cancel leave modal & stay on payment page
  const handleCancelLeave = useCallback(() => {
    setIsModalOpen(false);
    setPendingTarget(null);
  }, []);

  return {
    isModalOpen,
    isCancellingLeave: isCancelling,
    handleConfirmLeave,
    handleCancelLeave,
  };
};
