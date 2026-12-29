import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { useLocationDetail } from "./useLocationDetail";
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const {
    locationId,
    bookingCode: storeBookingCode,
    bookingType,
    startDate,
    endDate,
    startTime,
    endTime,
    rooms,
    totalAmount,
    deposit,
    holdExpiresAt,
    note: storeNote,
    currency,
    setBookingParams,
  } = useBookingStore();

  const activeBookingCode =
    searchParams.get("bookingCode") || storeBookingCode;

  const hasValidRange =
    bookingType === "HOURLY"
      ? Boolean(startTime && endTime)
      : Boolean(startDate && endDate);

  const isBookingValid =
    locationId === Number(id) &&
    hasValidRange &&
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
      if (activeBookingCode) {
        navigate(
          `${toAbsolutePath(ROUTER_PATH.PAYMENT_QR_CODE)}?bookingCode=${encodeURIComponent(activeBookingCode)}`,
          { replace: true },
        );
      } else {
        navigate(detailPath, { replace: true });
      }
    }
  }, [isBookingValid, navigate, detailPath, isLoading, activeBookingCode]);

  const handleCancelBooking = () => {
    navigate(detailPath);
  };

  const handleConfirmAndPay = async (values: LocationBookingFormValues) => {
    if (!isBookingValid || !location || !user || !activeBookingCode) return;

    const trimmedNote = values.note?.trim() || "";
    setIsUpdating(true);
    setBookingParams({ note: trimmedNote });
    navigate(
      `${toAbsolutePath(ROUTER_PATH.PAYMENT_QR_CODE)}?bookingCode=${encodeURIComponent(activeBookingCode)}`,
      {
        state: {
          bookingCode: activeBookingCode,
          note: trimmedNote || undefined,
          locationId: location.id,
        },
      },
    );
    setIsUpdating(false);
  };

  const bookingParams = isBookingValid
    ? {
        bookingCode: activeBookingCode,
        bookingType,
        startDate: startDate ?? startTime ?? "",
        endDate: endDate ?? endTime ?? "",
        startTime,
        endTime,
        roomNumber: rooms,
        totalAmount,
        deposit,
        holdExpiresAt,
        note: storeNote,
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
