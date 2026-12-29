import { describe, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services/axiosClient";
import { getAllLocationType } from "./locationCatalog.api";

describe("getAllLocationType", () => {
  it("leaves out types that were turned off, and keeps those without the flag", async () => {
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: [
        { id: 1, name: "Villa", code: "VILLA", typeUnit: "", isActive: true },
        { id: 2, name: "Hostel", code: "HOSTEL", typeUnit: "", isActive: false },
        { id: 3, name: "Homestay", code: "HOMESTAY", typeUnit: "" },
      ],
    });
    expect((await getAllLocationType()).map((type) => type.id)).toEqual([0, 1, 3]);
  });
});
