import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { message } from "antd";
import { userApi } from "../api/user.api";
import { BookingStatus, type UserBookingItem } from "../type";

interface UseUserBookingsOptions {
  limit?: number;
}

export interface CancelBookingFormValues {
  reason: string;
  customReason?: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export const useUserBookings = (options?: UseUserBookingsOptions) => {
  const limit = options?.limit ?? 6;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [msgApi, contextHolder] = message.useMessage();

  // ── URL Search Params ────────────────────────────────────────────────────────
  const page = parseInt(searchParams.get("page") || "1", 10);
  const rawStatus = searchParams.get("status");
  const statusParam: "all" | BookingStatus =
    rawStatus !== null && rawStatus !== "all" && !isNaN(Number(rawStatus))
      ? (Number(rawStatus) as BookingStatus)
      : "all";
  const searchParam = searchParams.get("search") || "";

  // ── Local State ─────────────────────────────────────────────────────────────
  const [searchQ, setSearchQ] = useState(searchParam);
  const [prevSearchParam, setPrevSearchParam] = useState(searchParam);
  const [detailBooking, setDetailBooking] = useState<UserBookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<UserBookingItem | null>(null);

  // Sync search input state if URL param changes externally
  if (searchParam !== prevSearchParam) {
    setPrevSearchParam(searchParam);
    setSearchQ(searchParam);
  }

  // Debounce search query syncing to URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQ !== searchParam) {
        setSearchParams((prev) => {
          if (searchQ.trim()) {
            prev.set("search", searchQ.trim());
          } else {
            prev.delete("search");
          }
          prev.set("page", "1");
          return prev;
        });
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQ, searchParam, setSearchParams]);

  // ── Data Query ──────────────────────────────────────────────────────────────
  const queryParams = {
    page,
    limit,
    status: statusParam === "all" ? undefined : statusParam,
    search: searchParam || undefined,
  };

  const {
    data: serverData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["user-bookings", queryParams],
    queryFn: () => userApi.getUserBookings(queryParams),
  });

  const bookings = (serverData?.data ?? []) as UserBookingItem[];
  const totalBookings = serverData?.meta?.total ?? 0;
  const summary = serverData?.summary;

  // ── Cancel Mutation ─────────────────────────────────────────────────────────
  const cancelMutation = useMutation({
    mutationFn: async ({
      bookingCode,
      formValues,
    }: {
      bookingCode: string;
      formValues: CancelBookingFormValues;
    }) => {
      const finalReason =
        formValues.reason === "other"
          ? formValues.customReason || "Khách hàng yêu cầu hủy"
          : formValues.reason;

      return userApi.cancelBooking(bookingCode, {
        bankName: formValues.bankName.trim(),
        accountNumber: formValues.accountNumber.trim(),
        accountHolder: formValues.accountHolder.trim().toUpperCase(),
        reason: finalReason,
      });
    },
    onSuccess: () => {
      msgApi.success(
        "Đã gửi yêu cầu hủy đặt phòng thành công. Tiền cọc sẽ được hoàn trong 3–5 ngày làm việc.",
      );
      setCancelTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["user-bookings"] });
      void refetch();
    },
    onError: (err: unknown) => {
      const errMsg = err instanceof Error ? err.message : String(err);
      msgApi.error("Không thể hủy đặt phòng: " + errMsg);
    },
  });

  // ── Action Handlers ─────────────────────────────────────────────────────────
  const handleFilterChange = useCallback(
    (key: "all" | BookingStatus) => {
      setSearchParams((prev) => {
        if (key !== "all") {
          prev.set("status", String(key));
        } else {
          prev.delete("status");
        }
        prev.set("page", "1");
        return prev;
      });
    },
    [setSearchParams],
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      setSearchParams((prev) => {
        prev.set("page", newPage.toString());
        return prev;
      });
    },
    [setSearchParams],
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearchQ(value);
  }, []);

  const handleRebook = useCallback(
    (locationId: number) => {
      navigate(`/locations/${locationId}`);
    },
    [navigate],
  );

  const openDetail = useCallback((booking: UserBookingItem) => {
    setDetailBooking(booking);
  }, []);

  const closeDetail = useCallback(() => {
    setDetailBooking(null);
  }, []);

  const openCancel = useCallback((booking: UserBookingItem) => {
    setCancelTarget(booking);
  }, []);

  const closeCancel = useCallback(() => {
    setCancelTarget(null);
  }, []);

  const handleConfirmCancel = useCallback(
    (formValues: CancelBookingFormValues) => {
      if (!cancelTarget) return;
      cancelMutation.mutate({
        bookingCode: cancelTarget.bookingCode,
        formValues,
      });
    },
    [cancelMutation, cancelTarget],
  );

  return {
    // State
    page,
    limit,
    statusParam,
    searchQ,
    bookings,
    totalBookings,
    summary,
    isLoading,
    isFetching,
    isCancelling: cancelMutation.isPending,
    detailBooking,
    cancelTarget,
    contextHolder,

    // Actions
    handleFilterChange,
    handlePageChange,
    handleSearchChange,
    handleRebook,
    openDetail,
    closeDetail,
    openCancel,
    closeCancel,
    handleConfirmCancel,
    refetch,
  };
};
