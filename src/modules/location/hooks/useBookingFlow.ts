import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { App as AntdApp } from "antd";
import { ROUTER_PATH } from "@app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { useLocationDetail } from "./useLocationDetail";
import { useLocationBooking } from "./useLocationBooking";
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
  const { user } = useAuth();

  const {
    locationId,
    startDate,
    endDate,
    rooms,
    totalAmount,
    deposit,
    currency,
  } = useBookingStore();

  const isBookingValid =
    locationId === Number(id) && startDate && endDate && rooms > 0;

  const { location, errorMessage, isError, isLoading, refetch } =
    useLocationDetail(id, {
      includeSimilar: false,
    });
  const { createBooking } = useLocationBooking();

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
    if (!isBookingValid || !location || !user || !startDate || !endDate) return;

    try {
      setIsUpdating(true);
      const checkoutData = await createBooking({
        locationId: location.id,
        startDate,
        endDate,
        roomNumber: rooms,
        contactName: getUserFullName(user) || "",
        contactPhone: getUserPhoneNumber(user) || "",
        contactEmail: user?.email || "",
        note: values.note?.trim() || undefined,
        totalAmount,
        currency,
      });
      console.log(checkoutData);

      if (checkoutData?.qrCode) {
        navigate(toAbsolutePath(ROUTER_PATH.PAYMENT_QR_CODE), {
          state: {
            qrCode: checkoutData.qrCode,
            bookingId: checkoutData.bookingId,
            paymentId: checkoutData.paymentId,
            amount: checkoutData.amount,
            currency,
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
    } catch {
      message.error("Có lỗi xảy ra khi tạo đơn đặt phòng. Vui lòng thử lại.");
    } finally {
      setIsUpdating(false);
    }
  };

  const bookingParams = isBookingValid
    ? { startDate, endDate, roomNumber: rooms, totalAmount, currency }
    : undefined;

  return {
    location,
    user,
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
