import {
  Button,
  Checkbox,
  Divider,
  Drawer,
  Form,
  Grid,
  Input,
  InputNumber,
  Select,
  Slider,
  Space,
  Typography,
} from "antd";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  LOCATION_CATALOG_QUERY_KEYS,
  getAllLocationType,
  getAllServices,
  normalizeServiceIds,
} from "@shared/api/locationCatalog.api";
import type { LocationQueryFilter, LocationRegion } from "@shared/types/location";
import "./style.scss";

export interface LocationFilterDrawerProps {
  open: boolean;
  onClose: () => void;
  initialFilter: LocationQueryFilter;
  onApply: (filter: LocationQueryFilter) => void;
  showRegion?: boolean;
  showSearchFields?: boolean;
  collapseAdvancedFilters?: boolean;
  drawerOnly?: boolean;
}

const REGION_OPTIONS: Array<{ label: string; value: LocationRegion | "" }> = [
  { label: "Tất cả", value: "" },
  { label: "Miền Bắc", value: "north" },
  { label: "Miền Trung", value: "central" },
  { label: "Miền Nam", value: "south" },
];

const SORT_OPTIONS = [
  { label: "Đánh giá tốt nhất", value: "averageRating-DESC" },
  { label: "Giá: Thấp đến Cao", value: "price-ASC" },
  { label: "Giá: Cao đến Thấp", value: "price-DESC" },
  { label: "Diện tích: Nhỏ đến Lớn", value: "area-ASC" },
  { label: "Diện tích: Lớn đến Nhỏ", value: "area-DESC" },
  { label: "Mới nhất", value: "createdAt-DESC" },
];

/** Administrators rarely change these lists. */
const CATALOG_STALE_TIME = 5 * 60_000;

export const LocationFilterDrawer = ({
  open,
  onClose,
  initialFilter,
  onApply,
  showRegion = true,
  showSearchFields = false,
  collapseAdvancedFilters = false,
  drawerOnly = false,
}: LocationFilterDrawerProps) => {
  const [form] = Form.useForm();
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg) && !drawerOnly;

  const { data: locationTypes } = useQuery({
    queryKey: LOCATION_CATALOG_QUERY_KEYS.types,
    queryFn: getAllLocationType,
    staleTime: CATALOG_STALE_TIME,
  });

  const { data: services } = useQuery({
    queryKey: LOCATION_CATALOG_QUERY_KEYS.services,
    queryFn: getAllServices,
    staleTime: CATALOG_STALE_TIME,
  });

  useEffect(() => {
    if (!isDesktop && !open) return;

    const sortValue = initialFilter.sortBy
      ? `${initialFilter.sortBy}-${initialFilter.sortOrder || "DESC"}`
      : "averageRating-DESC";

    form.setFieldsValue({
      keyword: initialFilter.searchValue ?? initialFilter.keyword ?? "",
      guestCount: initialFilter.guestCount,
      region: initialFilter.region ?? "",
      locationTypeId: initialFilter.locationTypeId ?? 0,
      serviceIds: initialFilter.serviceIds ?? [],
      priceRange: [
        initialFilter.minPrice ?? 0,
        initialFilter.maxPrice ?? 20000000,
      ],
      areaRange: [initialFilter.minArea ?? 0, initialFilter.maxArea ?? 200],
      sort: sortValue,
    });
  }, [form, initialFilter, isDesktop, open]);

  const getFilterFromForm = (): LocationQueryFilter => {
    const values = form.getFieldsValue();
    let sortBy: string | undefined;
    let sortOrder: "ASC" | "DESC" | undefined;

    if (values.sort) {
      const [field, order] = String(values.sort).split("-");
      sortBy = field;
      sortOrder = order as "ASC" | "DESC";
    }

    const regionValue = values.region ? (values.region as LocationRegion) : undefined;
    const guestVal =
      typeof values.guestCount === "number" && values.guestCount > 0
        ? values.guestCount
        : undefined;

    return {
      searchValue: values.keyword?.trim() || undefined,
      guestCount: guestVal,
      region: showRegion ? regionValue : undefined,
      locationTypeId:
        values.locationTypeId === 0 ? undefined : values.locationTypeId,
      serviceIds: normalizeServiceIds(values.serviceIds),
      minPrice: values.priceRange?.[0] > 0 ? values.priceRange[0] : undefined,
      maxPrice:
        values.priceRange?.[1] < 20000000 ? values.priceRange[1] : undefined,
      minArea: values.areaRange?.[0] > 0 ? values.areaRange[0] : undefined,
      maxArea: values.areaRange?.[1] < 200 ? values.areaRange[1] : undefined,
      sortBy,
      sortOrder,
    };
  };

  const handleValuesChange = (changedValues: Record<string, unknown>) => {
    if (!isDesktop) return;
    if ("priceRange" in changedValues || "areaRange" in changedValues) return;
    onApply(getFilterFromForm());
  };

  const handleRangeChangeComplete = () => {
    if (!isDesktop) return;
    onApply(getFilterFromForm());
  };

  const handleApply = () => {
    onApply(getFilterFromForm());
    onClose();
  };

  const handleReset = () => {
    form.setFieldsValue({
      keyword: "",
      guestCount: undefined,
      region: "",
      locationTypeId: 0,
      serviceIds: [],
      priceRange: [0, 20000000],
      areaRange: [0, 200],
      sort: "averageRating-DESC",
    });
    if (isDesktop) {
      onApply({
        sortBy: "averageRating",
        sortOrder: "DESC",
      });
    }
  };

  const priceRange = Form.useWatch("priceRange", form) ?? [0, 20000000];
  const areaRange = Form.useWatch("areaRange", form) ?? [0, 200];
  const serviceOptions =
    services?.map((service) => ({
      label: service.name,
      value: service.id,
    })) ?? [];

  const advancedFilters = (
    <>
      {showRegion && (
        <>
          <div className="location-filter__section">
            <Typography.Title level={5}>Khu vực</Typography.Title>
            <Form.Item name="region" noStyle>
              <Select
                aria-label="Khu vực"
                placeholder="Chọn khu vực"
                options={REGION_OPTIONS}
              />
            </Form.Item>
          </div>
          <Divider />
        </>
      )}

      <div className="location-filter__section">
        <Typography.Title level={5}>Tiện ích</Typography.Title>
        {serviceOptions.length > 0 ? (
          <Form.Item name="serviceIds" noStyle>
            <Checkbox.Group
              className="location-filter__checkboxes"
              options={serviceOptions}
            />
          </Form.Item>
        ) : (
          <Typography.Text type="secondary">
            Chưa có danh mục tiện ích khả dụng.
          </Typography.Text>
        )}
      </div>
    </>
  );

  const formContent = (
    <Form layout="vertical" form={form} onValuesChange={handleValuesChange}>
      {showSearchFields && (
        <>
          <Form.Item label="Từ khóa" name="keyword">
            <Input allowClear placeholder="Tên địa điểm, khu vực..." />
          </Form.Item>
          <Form.Item label="Số khách tối thiểu" name="guestCount">
            <InputNumber min={1} max={100} placeholder="Ví dụ: 2" />
          </Form.Item>
          <Divider />
        </>
      )}

      <div className="location-filter__section">
        <Typography.Title level={5}>Sắp xếp theo</Typography.Title>
        <Form.Item name="sort" noStyle>
          <Select placeholder="Chọn kiểu sắp xếp" options={SORT_OPTIONS} />
        </Form.Item>
      </div>

      <Divider />

      <div className="location-filter__section">
        <Typography.Title level={5}>Loại hình chỗ ở</Typography.Title>
        <Form.Item name="locationTypeId" noStyle>
          <Select
            placeholder="Chọn loại hình"
            options={locationTypes?.map((type) => ({
              label: type.name,
              value: type.id,
            }))}
          />
        </Form.Item>
      </div>

      <Divider />

      <Form.Item label="Khoảng giá (VND)" name="priceRange">
        <Slider
          range
          min={0}
          max={20000000}
          step={500000}
          marks={{ 0: "0", 20000000: "20tr+" }}
          tooltip={{ formatter: (value) => `${value?.toLocaleString()}đ` }}
          onChangeComplete={handleRangeChangeComplete}
        />
      </Form.Item>
      <div className="location-filter__range-label">
        {priceRange[0].toLocaleString()}đ -{" "}
        {priceRange[1] >= 20000000
          ? "Trên 20.000.000đ"
          : `${priceRange[1].toLocaleString()}đ`}
      </div>

      <Divider />

      <Form.Item label="Diện tích sử dụng (m²)" name="areaRange">
        <Slider
          range
          min={0}
          max={200}
          step={5}
          marks={{ 0: "0", 200: "200+" }}
          tooltip={{ formatter: (value) => `${value} m²` }}
          onChangeComplete={handleRangeChangeComplete}
        />
      </Form.Item>
      <div className="location-filter__range-label">
        {areaRange[0]} m² -{" "}
        {areaRange[1] >= 200 ? "Trên 200 m²" : `${areaRange[1]} m²`}
      </div>
      <Divider />
      {collapseAdvancedFilters ? (
        <details className="location-filter__advanced">
          <summary>Bộ lọc nâng cao</summary>
          {advancedFilters}
        </details>
      ) : (
        advancedFilters
      )}
    </Form>
  );

  if (isDesktop) {
    return (
      <aside className="location-filter">
        <div className="location-filter__head">
          <h3>Bộ lọc tìm kiếm</h3>
          <Button type="link" onClick={handleReset}>
            Đặt lại
          </Button>
        </div>
        {formContent}
      </aside>
    );
  }

  return (
    <Drawer
      title="Bộ lọc & Sắp xếp"
      placement="right"
      onClose={onClose}
      open={open}
      size={400}
      extra={
        <Space>
          <Button onClick={handleReset}>Xóa bộ lọc</Button>
          <Button type="primary" onClick={handleApply}>
            Áp dụng
          </Button>
        </Space>
      }
    >
      {formContent}
    </Drawer>
  );
};
