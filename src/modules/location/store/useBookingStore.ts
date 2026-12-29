import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { BookingType } from "../types";

interface BookingState {
  locationId: string | number | null;
  bookingCode: string | null;
  bookingType: BookingType;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  rooms: number;
  availableRooms: number;
  isSearched: boolean;
  unitPrice: number;
  durationUnits: number;
  totalAmount: number;
  deposit: number;
  holdExpiresAt: string | null;
  note: string;
  currency: string;
}

interface BookingActions {
  setLocationId: (id: string | number) => void;
  setBookingCode: (bookingCode: string | null) => void;
  setBookingType: (bookingType: BookingType) => void;
  setDates: (startDate: string | null, endDate: string | null) => void;
  setHourlyRange: (startTime: string | null, endTime: string | null) => void;
  setRooms: (rooms: number) => void;
  setAvailableRooms: (count: number) => void;
  setIsSearched: (isSearched: boolean) => void;
  setBookingParams: (params: Partial<BookingState>) => void;
  resetBooking: () => void;
}

const initialState: BookingState = {
  locationId: null,
  bookingCode: null,
  bookingType: "NIGHTLY",
  startDate: null,
  endDate: null,
  startTime: null,
  endTime: null,
  rooms: 1,
  availableRooms: 0,
  isSearched: false,
  unitPrice: 0,
  durationUnits: 0,
  totalAmount: 0,
  deposit: 0,
  holdExpiresAt: null,
  note: "",
  currency: "VND",
};

export const useBookingStore = create<BookingState & BookingActions>()(
  persist(
    (set) => ({
      ...initialState,
      setLocationId: (id) => set({ locationId: id }),
      setBookingCode: (bookingCode) => set({ bookingCode }),
      setBookingType: (bookingType) =>
        set({
          bookingType,
          bookingCode: null,
          isSearched: false,
          availableRooms: 0,
          unitPrice: 0,
          durationUnits: 0,
          totalAmount: 0,
          deposit: 0,
          holdExpiresAt: null,
        }),
      setDates: (startDate, endDate) =>
        set((state) => {
          if (state.startDate === startDate && state.endDate === endDate) {
            return state;
          }
          return {
            startDate,
            endDate,
            bookingCode: null,
            isSearched: false,
            availableRooms: 0,
            unitPrice: 0,
            durationUnits: 0,
            totalAmount: 0,
            deposit: 0,
            holdExpiresAt: null,
          };
        }),
      setHourlyRange: (startTime, endTime) =>
        set((state) => {
          if (state.startTime === startTime && state.endTime === endTime) {
            return state;
          }
          return {
            startTime,
            endTime,
            bookingCode: null,
            isSearched: false,
            availableRooms: 0,
            unitPrice: 0,
            durationUnits: 0,
            totalAmount: 0,
            deposit: 0,
            holdExpiresAt: null,
          };
        }),
      setRooms: (rooms) => set({ rooms }),
      setAvailableRooms: (availableRooms) => set({ availableRooms }),
      setIsSearched: (isSearched) => set({ isSearched }),
      setBookingParams: (params) => set((state) => ({ ...state, ...params })),
      resetBooking: () => set(initialState),
    }),
    {
      name: `booking-storage`,
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
