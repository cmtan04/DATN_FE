import { expect, it } from "vitest";
import { isPricedByHour } from "@shared/utils/price";
import { getRentalModes } from "./rentalModes";

it("offers only the modes a place has a price for", () => {
  const modes = (
    price: number,
    hourlyPrice: number | null,
    nightlyPrice: number | null,
  ) => {
    const { hourly, nightly, resolve } = getRentalModes({
      price,
      hourlyPrice,
      nightlyPrice,
    });
    return [hourly, nightly, resolve("NIGHTLY"), resolve("HOURLY")];
  };
  expect(modes(9, 2, 9)).toEqual([true, true, "NIGHTLY", "HOURLY"]);
  expect(modes(2, 2, null)).toEqual([true, false, "HOURLY", "HOURLY"]);
  expect(modes(9, null, 9)).toEqual([false, true, "NIGHTLY", "NIGHTLY"]);
  // Places from before the two price columns.
  expect(modes(9, null, null)).toEqual([false, true, "NIGHTLY", "NIGHTLY"]);
});

it("tells the unit of the list price", () => {
  expect(isPricedByHour("VND/giờ")).toBe(true);
  expect(isPricedByHour("VND/đêm")).toBe(false);
  expect(isPricedByHour(undefined)).toBe(false);
});
