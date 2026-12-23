import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as catalog from "@shared/api/locationCatalog.api";
import type { GetLocationsResponse } from "@shared/types/location";
import { useNearbyLocations } from "./useNearbyLocations";

/** A server holding `total` places, 100 per page. */
const serve = (total: number) =>
  vi
    .spyOn(catalog, "getLocationsNearCoordinates")
    .mockImplementation(async ({ page = 1 }) => ({
      data: Array.from({ length: Math.min(100, total - (page - 1) * 100) }, (_, i) => ({
        id: (page - 1) * 100 + i + 1,
      })) as GetLocationsResponse["data"],
      meta: { page, limit: 100, total, totalPages: Math.ceil(total / 100) },
    }) as GetLocationsResponse);

const load = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(
    () => useNearbyLocations({ lat: 21, lng: 105, radiusKm: 10 }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  return result.current.data!;
};

describe("useNearbyLocations", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks once when everything fits on one page", async () => {
    const spy = serve(100);
    expect((await load()).data).toHaveLength(100);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("loads the places after the first 100", async () => {
    const spy = serve(230);
    const { data, meta } = await load();
    expect(data.map(({ id }) => id)).toEqual(Array.from({ length: 230 }, (_, i) => i + 1));
    expect(meta.total).toBe(230);
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("stops at 500 places and still tells the real total", async () => {
    const spy = serve(1200);
    const { data, meta } = await load();
    expect(data).toHaveLength(500);
    expect(meta.total).toBe(1200);
    expect(spy).toHaveBeenCalledTimes(5);
  });

  it("keeps the places it got when a later page fails", async () => {
    const spy = serve(230);
    const answer = spy.getMockImplementation()!;
    spy.mockImplementation(async (params) => {
      if (params.page === 2) throw new Error("Network Error");
      return answer(params);
    });
    expect((await load()).data).toHaveLength(130);
  });
});
