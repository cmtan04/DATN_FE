import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { App as AntdApp } from "antd";
import { ROUTER_PATH } from "@app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { useLocationDetail } from "./useLocationDetail";
import { createCheckout } from "@/modules/payment/api/payment.api";
import { useBookingStore } from "../store/useBookingStore";

type LocationBookingFormValues = {
  note?: string;
};

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

const getUserFullName = (
  user: ReturnType<typeof useAuth>["user"],
): string | undefined => user?.profile?.fullName;

const getUserPhoneNumber = (
  user: ReturnType<typeof useAuth>["user"],
): string | undefined => user?.profile?.phoneNumber;

export const useBookingFlow = (id: string | undefined) => {
  const { message } = AntdApp.useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const {
    locationId,
    bookingCode: storeBookingCode,
    startDate,
    endDate,
    rooms,
    totalAmount,
    deposit,
    currency,
  } = useBookingStore();

  const activeBookingCode =
    searchParams.get("bookingCode") || storeBookingCode;

  const isBookingValid =
    locationId === Number(id) &&
    startDate &&
    endDate &&
    rooms > 0 &&
    Boolean(activeBookingCode);

  const { location, errorMessage, isError, isLoading, refetch } =
    useLocationDetail(id, {
      includeSimilar: false,
    });

  const [isUpdating, setIsUpdating] = useState(false);

  const detailPath = toAbsolutePath(
    id ? ROUTER_PATH.LOCATION_DETAIL.replace(":id", id) : ROUTER_PATH.LOCATIONS,
  );
  const locationsPath = toAbsolutePath(ROUTER_PATH.LOCATIONS);

  useEffect(() => {
    if (!isBookingValid && !isLoading) {
      navigate(detailPath, { replace: true });
    }
  }, [isBookingValid, navigate, detailPath, isLoading]);

  const handleCancelBooking = () => {
    navigate(detailPath);
  };

  const handleConfirmAndPay = async (values: LocationBookingFormValues) => {
    if (!isBookingValid || !location || !user || !activeBookingCode) return;

    try {
      setIsUpdating(true);
      const checkoutData = await createCheckout({
        bookingCode: activeBookingCode,
        note: values.note?.trim() || undefined,
      });

      if (checkoutData?.qrCode) {
        navigate(toAbsolutePath(ROUTER_PATH.PAYMENT_QR_CODE), {
          state: {
            qrCode: checkoutData.qrCode,
            orderCode: checkoutData.orderCode,
            bookingCode: activeBookingCode,
            amount: checkoutData.ammount,
            currency: "VND",
            locationId: location.id,
            accountName: checkoutData.accountName,
            accountNumber: checkoutData.accountNumber,
            bankName: checkoutData.bankName,
            description: checkoutData.description,
          },
        });
      } else {
        message.error("Không thể tạo mã QR thanh toán.");
      }
    } catch (error: any) {
      console.error("Lỗi checkout:", error);
      const errMsg =
        error?.response?.data?.message ||
        "Có lỗi xảy ra khi tạo thanh toán cọc. Vui lòng thử lại.";
      message.error(errMsg);
    } finally {
      setIsUpdating(false);
    }
  };

  const bookingParams = isBookingValid
    ? {
        bookingCode: activeBookingCode,
        startDate,
        endDate,
        roomNumber: rooms,
        totalAmount,
        deposit,
        currency,
      }
    : undefined;

  return {
    location,
    user,
    bookingCode: activeBookingCode,
    bookingParams,
    isUpdating,
    isLoading,
    isError,
    errorMessage,
    refetch,
    handleCancelBooking,
    handleConfirmAndPay,
    locationsPath,
    getUserFullName,
    getUserPhoneNumber,
  };
};
