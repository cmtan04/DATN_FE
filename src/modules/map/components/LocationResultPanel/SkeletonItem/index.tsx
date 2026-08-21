import { Skeleton } from "antd";

export const SkeletonItem = () => (
  <div className="location-result-panel__item location-result-panel__item--skeleton">
    <Skeleton.Avatar
      active
      shape="square"
      style={{ width: 88, height: 72, borderRadius: 6 }}
    />
    <span className="location-result-panel__item-body">
      <Skeleton.Input active size="small" style={{ width: 160, height: 16 }} />
      <Skeleton.Input active size="small" style={{ width: 200, height: 14 }} />
      <Skeleton.Input active size="small" style={{ width: 100, height: 14 }} />
    </span>
  </div>
);
