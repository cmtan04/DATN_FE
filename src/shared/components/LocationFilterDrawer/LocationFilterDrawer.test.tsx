import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Grid } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as catalogApi from "@shared/api/locationCatalog.api";
import { LocationFilterDrawer } from "./index";

describe("LocationFilterDrawer (@shared UC-03.1)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(catalogApi, "getAllLocationType").mockResolvedValue([
      { id: 0, name: "Tất cả", code: "ALL", typeUnit: "" },
      { id: 2, name: "Studio", code: "STUDIO", typeUnit: "ROOM" },
    ]);
    vi.spyOn(catalogApi, "getAllServices").mockResolvedValue([
      { id: 1, name: "Wi-Fi tốc độ cao", isActive: true },
      { id: 2, name: "Máy lạnh", isActive: true },
    ]);
  });

  const renderDrawer = (props: Partial<React.ComponentProps<typeof LocationFilterDrawer>> = {}) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <LocationFilterDrawer
          open
          onClose={vi.fn()}
          initialFilter={{}}
          onApply={vi.fn()}
          {...props}
        />
      </QueryClientProvider>,
    );
  };

  it("renders Khu vực and active Tiện ích on desktop when showRegion=true and forwards region + serviceIds", async () => {
    vi.spyOn(Grid, "useBreakpoint").mockReturnValue({ lg: true } as ReturnType<
      typeof Grid.useBreakpoint
    >);
    const onApply = vi.fn();

    renderDrawer({ showRegion: true, showSearchFields: false, onApply });

    expect(await screen.findByText("Khu vực")).toBeInTheDocument();
    expect(screen.getByText("Tiện ích")).toBeInTheDocument();
    expect(await screen.findByText("Wi-Fi tốc độ cao")).toBeInTheDocument();
    expect(screen.getByText("Máy lạnh")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("checkbox", { name: "Wi-Fi tốc độ cao" }));

    await waitFor(() => {
      expect(onApply).toHaveBeenCalledWith(
        expect.objectContaining({
          serviceIds: [1],
        }),
      );
    });
  });

  it("hides Khu vực and renders Từ khóa + Số khách when showRegion=false and showSearchFields=true", async () => {
    vi.spyOn(Grid, "useBreakpoint").mockReturnValue({ lg: true } as ReturnType<
      typeof Grid.useBreakpoint
    >);

    renderDrawer({ showRegion: false, showSearchFields: true });

    expect(screen.queryByText("Khu vực")).not.toBeInTheDocument();
    expect(await screen.findByLabelText("Từ khóa")).toBeInTheDocument();
    expect(screen.getByLabelText("Số khách tối thiểu")).toBeInTheDocument();
  });

  it("opens Drawer on < lg screens, applies filter, and calls onClose", async () => {
    vi.spyOn(Grid, "useBreakpoint").mockReturnValue({ lg: false } as ReturnType<
      typeof Grid.useBreakpoint
    >);
    const onApply = vi.fn();
    const onClose = vi.fn();

    renderDrawer({ open: true, onApply, onClose, showRegion: true });

    expect(await screen.findByText("Bộ lọc & Sắp xếp")).toBeInTheDocument();
    expect(await screen.findByText("Wi-Fi tốc độ cao")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("checkbox", { name: "Máy lạnh" }));
    await user.click(screen.getByRole("button", { name: /Áp dụng/i }));

    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceIds: [2],
      }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
