import { SearchOutlined } from "@ant-design/icons";
import { Button, Input, Select } from "antd";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import "./styles.scss";

export function SearchBar() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get("q") || "";
  const urlGuests = searchParams.get("guestCount") || "1";

  const [draftQuery, setDraftQuery] = useState<{
    base: string;
    value: string;
  } | null>(null);
  const [draftGuests, setDraftGuests] = useState<{
    base: string;
    value: string;
  } | null>(null);

  const query =
    draftQuery && draftQuery.base === urlQuery ? draftQuery.value : urlQuery;
  const guests =
    draftGuests && draftGuests.base === urlGuests
      ? draftGuests.value
      : urlGuests;

  const handleSearch = (overrideQuery?: string) => {
    const nextQuery = (overrideQuery ?? query).trim();
    const params = new URLSearchParams(searchParams);
    if (nextQuery) params.set("q", nextQuery);
    else params.delete("q");
    params.set("guestCount", guests);
    params.delete("page");
    setDraftQuery(null);
    setDraftGuests(null);
    setSearchParams(params);
  };

  return (
    <div className="searchBar">
      <div className="inner">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Điểm đến..."
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setDraftQuery({ base: urlQuery, value: val });
            if (!val && searchParams.has("q")) {
              handleSearch("");
            }
          }}
          onPressEnter={() => handleSearch()}
          className="queryInput"
        />

        <Select
          value={guests}
          onChange={(val) => setDraftGuests({ base: urlGuests, value: val })}
          size="large"
          options={["1", "2", "3", "4", "5", "6"].map((value) => ({
            value,
            label: value === "6" ? "6+ khách" : `${value} khách`,
          }))}
        />

        <Button
          type="primary"
          icon={<SearchOutlined />}
          onClick={() => handleSearch()}
          className="searchButton"
        >
          Tìm kiếm
        </Button>
      </div>
    </div>
  );
}
