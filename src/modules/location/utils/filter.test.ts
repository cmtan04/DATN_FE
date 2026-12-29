import { describe, expect, it } from "vitest";
import { buildURLFromFilter, parseFilterFromURL } from "./filter";

describe("location URL filter serialization (UC-03.1)", () => {
  it("parses region, unique positive serviceIds, and all search filter params", () => {
    const params = new URLSearchParams(
      "q=studio&region=central&locationTypeId=2&guestCount=4&minPrice=100000&maxPrice=500000&minArea=20&maxArea=80&serviceIds=1,3,1,0,-5,abc&sortBy=price&sortOrder=ASC&page=2&limit=12",
    );

    expect(parseFilterFromURL(params)).toEqual({
      searchValue: "studio",
      region: "central",
      locationTypeId: 2,
      guestCount: 4,
      minPrice: 100000,
      maxPrice: 500000,
      minArea: 20,
      maxArea: 80,
      serviceIds: [1, 3],
      sortBy: "price",
      sortOrder: "ASC",
      page: 2,
      limit: 12,
    });
  });

  it("ignores invalid region values and builds clean URLSearchParams omitting default pagination", () => {
    const invalidParams = new URLSearchParams("region=west&serviceIds=0,-1");
    const parsedInvalid = parseFilterFromURL(invalidParams);
    expect(parsedInvalid.region).toBeUndefined();
    expect(parsedInvalid.serviceIds).toBeUndefined();

    const built = buildURLFromFilter({
      searchValue: "hà nội",
      region: "north",
      locationTypeId: 1,
      guestCount: 2,
      minPrice: 0,
      maxPrice: 2000000,
      minArea: 15,
      maxArea: 100,
      serviceIds: [2, 5, 2],
      sortBy: "averageRating",
      sortOrder: "DESC",
      page: 1,
      limit: 6,
    });

    expect(built.get("q")).toBe("hà nội");
    expect(built.get("region")).toBe("north");
    expect(built.get("serviceIds")).toBe("2,5");
    expect(built.get("page")).toBeNull();
    expect(built.get("limit")).toBeNull();
  });
});
