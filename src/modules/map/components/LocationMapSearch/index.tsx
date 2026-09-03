import { EnvironmentOutlined, SearchOutlined } from "@ant-design/icons";
import { Input, Spin } from "antd";
import { useEffect, useRef } from "react";
import type { MapAddressSearchState } from "../../hooks/useMapAddressPicker";
import { HighlightedText } from "./HighlightedText";
import "./style.scss";

interface LocationMapSearchProps {
  searchState: MapAddressSearchState;
}

export const LocationMapSearch = ({ searchState }: LocationMapSearchProps) => {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        if (searchState.isDropdownOpen) {
          searchState.onOpenChange(false);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [searchState]);

  return (
    <div className="location-map-search" ref={wrapperRef}>
      <Input
        placeholder="Tìm kiếm địa điểm..."
        prefix={
          searchState.isSearching ? (
            <Spin size="small" />
          ) : (
            <SearchOutlined />
          )
        }
        allowClear
        size="large"
        value={searchState.input}
        onChange={(event) => searchState.onInputChange(event.target.value)}
        onFocus={searchState.onFocus}
        onPressEnter={() => {
          void searchState.onSubmit();
        }}
      />
      {searchState.isDropdownOpen && (
        <div className="location-map-search__suggestions">
          {searchState.isSearching && (
            <div className="location-map-search__suggestion-state">
              <Spin size="small" />
              <span>Đang tìm địa điểm...</span>
            </div>
          )}
          {!searchState.isSearching &&
            searchState.results.map((result, index) => (
              <button
                key={
                  result.id ||
                  `${result.position.lat}-${result.position.lng}-${index}`
                }
                type="button"
                className="location-map-search__suggestion"
                onClick={() => searchState.onSelectResult(result)}
              >
                <EnvironmentOutlined className="location-map-search__suggestion-icon" />
                <span>
                  <HighlightedText
                    text={result.displayName}
                    keyword={searchState.input}
                  />
                </span>
              </button>
            ))}
          {!searchState.isSearching &&
            searchState.input.trim().length >= 2 &&
            searchState.results.length === 0 && (
              <div className="location-map-search__suggestion-state">
                Không tìm thấy kết quả phù hợp.
              </div>
            )}
        </div>
      )}
    </div>
  );
};
