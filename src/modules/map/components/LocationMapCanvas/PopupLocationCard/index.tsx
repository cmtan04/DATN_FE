import { useEffect, useRef } from "react";
import { LocationCard } from "@shared/components/LocationCard";
import type { LocationListItem } from "../../../../location/types";

export const PopupLocationCard = ({
  location,
  onOpenDetail,
}: {
  location: LocationListItem;
  onOpenDetail: (location: LocationListItem) => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(".location-card__favorite")) {
        return;
      }
      onOpenDetail(location);
    };

    el.addEventListener("click", handleClick);
    return () => el.removeEventListener("click", handleClick);
  }, [location, onOpenDetail]);

  return (
    <div ref={ref}>
      <LocationCard location={location} onClick={() => {}} />
    </div>
  );
};
