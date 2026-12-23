import type { BookingType, LocationDetail } from "../types";

/** A place rented by the hour only keeps its hourly price in `price`. */
export const getRentalModes = ({
  price,
  hourlyPrice,
  nightlyPrice,
}: Pick<LocationDetail, "price" | "hourlyPrice" | "nightlyPrice">) => {
  const hourly = Number(hourlyPrice) > 0;
  const nightlyRate = Number(nightlyPrice ?? (hourly ? 0 : price));
  const nightly = nightlyRate > 0;
  return {
    hourly,
    nightly,
    nightlyRate,
    /** The wanted mode, or the other one when the place does not offer it. */
    resolve: (wanted: BookingType): BookingType =>
      hourly && (wanted === "HOURLY" || !nightly) ? "HOURLY" : "NIGHTLY",
  };
};
