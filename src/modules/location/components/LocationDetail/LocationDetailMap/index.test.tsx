import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { LocationDetail } from "../../../types";
import { LocationDetailMap } from "./index";

vi.mock("react-leaflet", () => ({
  MapContainer: () => null,
  Marker: () => null,
  TileLayer: () => null,
  ZoomControl: () => null,
  useMap: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it.each([
  [
    { fullAddress: "Đà Lạt", lat: 11.94, lng: 108.45 },
    `${encodeURIComponent("Nhà A/B & C")}/@11.94,108.45,17z`,
  ],
  [
    { fullAddress: "12 Trần Phú, Đà Lạt" },
    encodeURIComponent("12 Trần Phú, Đà Lạt"),
  ],
])("opens the place by name in Google Maps", (address, path) => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  render(
    <LocationDetailMap
      location={{ name: "Nhà A/B & C", address } as unknown as LocationDetail}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Google Maps/ }));

  expect(open).toHaveBeenCalledWith(
    `https://www.google.com/maps/search/${path}`,
    "_blank",
    "noopener,noreferrer",
  );
});
