import { useEffect, useState, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as AntdApp } from "antd";
import { userApi } from "@modules/user/api/user.api";

interface UsePaymentLeaveGuardProps {
  enabled: boolean;
  bookingId?: string;
}

export const usePaymentLeaveGuard = ({
  enabled,
  bookingId,
}: UsePaymentLeaveGuardProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = AntdApp.useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  const isSettingUpRef = useRef(false);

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

  // 2. React Router Browser Back / Forward guard
  useEffect(() => {
    if (!enabled) return;

    const state = location.state as Record<string, unknown> | null;

    if (state?._isTrap && !isSettingUpRef.current) {
      // User fell into the trap (clicked Back)
      setIsModalOpen(true);
      setPendingTarget("BACK");

      // Push them forward again so they stay trapped
      navigate(".", {
        state: { ...state, _isTrap: false, _guardActive: true },
      });
      return;
    }

    if (!state?._guardActive && !state?._isTrap && !isSettingUpRef.current) {
      isSettingUpRef.current = true;
      
      // 1. Replace current state to be the trap
      navigate(".", {
        replace: true,
        state: { ...state, _isTrap: true, _guardActive: false },
      });
      
      // 2. Push a new state to be the active one
      setTimeout(() => {
        navigate(".", {
          state: { ...state, _isTrap: false, _guardActive: true },
        });
        isSettingUpRef.current = false;
      }, 50);
    }
  }, [enabled, location, navigate]);

  // 3. Document link click interception for in-app navigation
  useEffect(() => {
    if (!enabled) return;

    const handleDocumentClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest("a");
      if (target) {
        const href = target.getAttribute("href");
        // Only intercept internal links (not anchors or external JS links)
        if (
          href &&
          !href.startsWith("#") &&
          !href.startsWith("javascript:") &&
          href !== window.location.pathname
        ) {
          event.preventDefault();
          event.stopPropagation();
          setPendingTarget(href);
          setIsModalOpen(true);
        }
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [enabled]);

  // Confirm leave & cancel deposit payment
  const handleConfirmLeave = useCallback(async () => {
    if (!bookingId) {
      setIsModalOpen(false);
      return;
    }

    setIsCancelling(true);

    try {
      await userApi.cancelBooking(bookingId);
      message.success("Đã hủy thanh toán cọc thành công.");
      setIsModalOpen(false);

      const target = pendingTarget;
      setPendingTarget(null);

      if (target === "BACK") {
        // Go back in history
        navigate(-2);
      } else if (target) {
        navigate(target);
      } else {
        navigate("/");
      }
    } catch {
      message.error("Không thể hủy thanh toán cọc. Vui lòng thử lại.");
    } finally {
      setIsCancelling(false);
    }
  }, [bookingId, message, navigate, pendingTarget]);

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
