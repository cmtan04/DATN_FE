# Implementation Plan: Đặt phòng và thanh toán VietQR trên Portal

**Branch**: `004-uc04-portal-booking-payment` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

**Input**: Đặc tả UC-04.1–UC-04.5 và contract backend tại `eed72d0`.

## Summary

Hoàn tất luồng đặt phòng, VietQR, hủy/hoàn tiền và lịch sử trên các màn Portal hiện có. Giữ dữ liệu đơn và giao dịch ở backend; sử dụng hạn giữ chỗ tuyệt đối để đồng hồ và khả năng tiếp tục thanh toán nhất quán.

## Technical Context

**Language/Version**: TypeScript 6, React 19, Vite 8.  
**Primary Dependencies**: React Router, TanStack Query, Zustand, Ant Design, Axios, Day.js, qrcode.react, EventSource có sẵn.  
**Storage**: Backend giữ giá/cọc, thời hạn và trạng thái. Router giữ mã đặt phòng để khôi phục. Không lưu thông tin tài khoản hoàn tiền hoặc token trong trạng thái lưu trữ riêng của feature.  
**Testing**: Vitest, lint, typecheck, build, Playwright Chromium mocked và live NestJS/MySQL 3306.  
**Target Platform**: Portal web, gồm hiển thị responsive của màn hiện có.  
**Project Type**: Desktop web client.  
**Performance Goals**: Đồng hồ cập nhật theo hạn thực; đọc lại đơn mỗi 5 giây trong thời hạn giữ chỗ để phát hiện hủy ngoài luồng SSE, dừng khi giao dịch hoặc phiên kết thúc.  
**Constraints**: Contract cố định `eed72d0`, ưu tiên tái sử dụng; không thêm dependency, không đề xuất màn mới hay redesign.  
**Scale/Scope**: UC-04.1–UC-04.5 trong `fe-datn`. Nghiệm thu FE trước mobile. CMS có lượt kiểm thử thông báo riêng.

## Constitution Check

- I. Routing điều phối chuyển trang bằng mã đơn. Logic đặt đơn, checkout và lịch sử ở các module hiện tại. Checkout và lịch sử chia sẻ truy vấn sở hữu và hợp đồng hủy qua lớp API dùng chung. Location chỉ điều hướng bằng mã đơn; payment gọi checkout. Các module không import API của nhau.
- II. Giữ Axios hiện hành và phiên `client`. SSE dùng token của phiên hiện hành theo contract, dọn khi mất phiên. Dữ liệu nhận qua URL chỉ dùng để tìm chính xác đơn đã được backend xác thực sở hữu.
- III. Dùng hạn 10 phút do backend cấp, đúng hình thức thuê, kết quả thanh toán trực tiếp, hoàn tiền theo điều kiện. Vé QR theo quyết định UC-05 có sẵn trong contract.
- IV. TanStack Query nắm dữ liệu máy chủ trong suốt vòng đời query. Giữ dữ liệu giao diện tạm của luồng đặt phòng, không dùng Zustand làm dữ liệu lịch sử hoặc bộ đếm.
- V. Tái sử dụng component, API client, layout và fixture E2E có sẵn. Cổng PASS gồm lint, build, typecheck, unit, mocked/live E2E và review độc lập.

Pre-design và post-design đều đạt. Các điểm phạm vi theo Q-01–Q-03 của backend được giữ ở decision log.

## Project Structure

### Documentation (this feature)

```text
specs/004-uc04-portal-booking-payment/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/portal-uc04.md
├── quickstart.md
├── checklists/
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/router/
├── modules/location/
│   ├── components/LocationBookingSummary/
│   ├── hooks/useBookingFlow.ts
│   ├── hooks/useLocationBooking.ts
│   ├── pages/LocationBooking/
│   └── store/useBookingStore.ts
├── modules/payment/
│   ├── api/
│   ├── hooks/
│   ├── pages/PaymentQRCode/
│   ├── pages/PaymentCheckoutResult/
│   └── types.ts
├── modules/user/
│   ├── api/
│   ├── components/BookingCancelModal/
│   ├── components/BookingCard/
│   ├── components/BookingDetailModal/
│   ├── components/BookingsToolbar/
│   ├── hooks/useUserBookings.ts
│   └── pages/UserBookingsPage/
└── shared/
e2e/
├── uc04-portal-booking-payment.spec.ts
└── uc04-portal-booking-payment-live.spec.ts
```

**Structure Decision**: Tái sử dụng màn xác nhận đặt phòng, VietQR và lịch sử đang hoạt động. API hủy dùng một đường gọi nhất quán và trả kết quả có kiểu. Luồng live dùng schema riêng và backend được ghim ở `eed72d0`.
