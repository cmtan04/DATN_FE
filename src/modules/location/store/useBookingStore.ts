import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface BookingState {
  locationId: string | number | null;
  bookingCode: string | null;
  startDate: string | null;
  endDate: string | null;
  rooms: number;
  availableRooms: number;
  isSearched: boolean;
  totalAmount: number;
  deposit: number;
  currency: string;
}

interface BookingActions {
  setLocationId: (id: string | number) => void;
  setBookingCode: (bookingCode: string | null) => void;
  setDates: (startDate: string | null, endDate: string | null) => void;
  setRooms: (rooms: number) => void;
  setAvailableRooms: (count: number) => void;
  setIsSearched: (isSearched: boolean) => void;
  setBookingParams: (params: Partial<BookingState>) => void;
  resetBooking: () => void;
}

const initialState: BookingState = {
  locationId: null,
  bookingCode: null,
  startDate: null,
  endDate: null,
  rooms: 1,
  availableRooms: 0,
  isSearched: false,
  totalAmount: 0,
  deposit: 0,
  currency: "VND",
};

export const useBookingStore = create<BookingState & BookingActions>()(
  persist(
    (set) => ({
      ...initialState,
      setLocationId: (id) => set({ locationId: id }),
      setBookingCode: (bookingCode) => set({ bookingCode }),
      setDates: (startDate, endDate) =>
        set({ startDate, endDate, isSearched: false, availableRooms: 0 }),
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
