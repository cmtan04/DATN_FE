# Implementation Plan: Bấm thông báo là tới ngay câu trả lời

**Branch**: `010-scroll-to-answer` | **Date**: 2026-12-25 | **Spec**: [spec.md](spec.md)

## Summary

Trang địa điểm chỉ chờ các truy vấn nằm trên mục cần tới trước khi cuộn, thay vì chờ mọi truy vấn. Nguyên nhân và lựa chọn ở [research.md](research.md).

## Technical Context

TypeScript 6, React 19, TanStack Query 5. Kiểm thử: Vitest, Playwright. Không thêm dependency, không sửa cấu hình.

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module | Đạt. Sửa trong `src/modules/location` |
| II. Phiên client | Đạt. Không chạm tới |
| III. Đặt phòng, thanh toán | Đạt. Không chạm tới |
| IV. Trạng thái | Đạt. Dùng trạng thái có sẵn của TanStack Query |
| V. Đơn giản, kiểm chứng | Đạt. Chạy lint, build, Playwright |

## Blast radius

Một `useEffect` trong `LocationDetailView`, chỉ trang địa điểm dùng.

## Project Structure

```text
src/modules/location/pages/LocationDetail/index.tsx
src/modules/location/pages/LocationDetail/LocationDetail.test.tsx
e2e/uc02-notifications.spec.ts
```

Không có dữ liệu hay API mới, nên không có `data-model.md` và `contracts/`.
