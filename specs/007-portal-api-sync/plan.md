# Implementation Plan: Nối web khách hàng với các API mới của backend

**Branch**: `007-portal-api-sync` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-portal-api-sync/spec.md`

## Summary

Nối `fe-datn` với các API backend thêm ở spec 011–015: tài khoản nhận tiền hoàn, hỏi đáp công khai, liên hệ trên vé, phản hồi khách không đến, số lượt đánh giá, loại hình đã tắt. Mở rộng service và component sẵn có; thêm 4 component và không thêm thư viện.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, `@tanstack/react-query` 5, Axios, dayjs (đều đã có)

**Storage**: N/A. Không lưu số tài khoản ở trình duyệt (FR-008)

**Testing**: Vitest + Testing Library; Playwright mocked và live (`LIVE_E2E=1`)

**Target Platform**: Trình duyệt desktop

**Project Type**: Web SPA (Vite)

**Performance Goals**: Chỉ tải danh sách ngân hàng khi mở biểu mẫu cần nó

**Constraints**: Không sửa `package.json`, `vite.config.ts`, `.env*`. WCAG AA, `tabular-nums` cho số tiền, số tài khoản, hạn giờ

**Scale/Scope**: 3 màn (trang địa điểm, lịch sử đặt phòng, vé), 5 endpoint mới, 6 endpoint mở rộng

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Theo module | PASS. API hỏi đáp ở `modules/location`; tài khoản hoàn và không đến ở `modules/user`; hàm gọi dùng chung ở `shared/services/bookingHistory.ts` như hiện nay |
| II. Phạm vi phiên | PASS. Endpoint cần đăng nhập đều dùng audience `client`; chủ địa điểm không có ô hỏi |
| III. Đặt phòng và thanh toán | PASS. Giữ nguyên giữ chỗ, VietQR, SSE; mở rộng phần thu tài khoản hoàn tiền |
| IV. Tách trạng thái, an toàn kiểu | PASS. Dữ liệu máy chủ ở TanStack Query, không chép sang Zustand |
| V. Đơn giản, kiểm chứng | PASS. Không thêm thư viện; có unit, mocked E2E, live E2E |

Kiểm lại sau thiết kế: PASS, không có vi phạm.

## Phạm vi ảnh hưởng

Đồ thị code không phân giải được lời gọi qua alias `@shared` (trả 0 caller), nên danh sách dưới đây lấy bằng tìm kiếm văn bản.

| Phần sửa | Nơi dùng | Rủi ro |
|---|---|---|
| `cancelBookingTransaction` | `userApi.cancelBooking` → `useUserBookings`; `PaymentQRCode` hủy đơn chưa trả; `payment.api.ts` → `useLocationBooking` | Vùng hoàn tiền. Chỉ thêm trường tùy chọn `bankBin` |
| `BookingCancelModal` | `UserBookingsPage` | Vùng hoàn tiền. Đổi ô ngân hàng |
| `BOOKING_STATUS`, `BookingStatus`, `statusConfig` | Thẻ đơn, chi tiết đơn, bộ lọc | Thấp. Chỉ thêm giá trị `6` |
| `getAllLocationType` | `LocationFilterDrawer` | Thấp |
| `DigitalQrTicketModal` | Thẻ đơn, chi tiết đơn, `PaymentCheckoutResult` | Thấp. Thêm một dòng |
| `LocationOwner.phoneNumber` | `LocationOwnerCard`, fixture, test | Thấp. Bỏ trường |

Flow yêu cầu dừng khi chạm vùng `payment`. Duyệt GATE 2 là duyệt luôn hai dòng "Vùng hoàn tiền" ở trên; mọi thay đổi khác trong `modules/payment` phải hỏi lại.

## Thiết kế giao diện

Giữ bảng màu than và hồng, font, bo góc của `src/_variables.scss`. Không có màu hoặc font mới. Icon dùng `@ant-design/icons`.

**Trang địa điểm**
- Thẻ chủ phòng: bên phải là nút "Hỏi chủ phòng", bấm thì cuộn tới mục hỏi đáp. Dưới tên có dòng phụ: "Số điện thoại hiện trên vé khi đã đặt cọc và còn dưới 72 giờ tới giờ nhận phòng."
- Mục "Hỏi đáp" nằm giữa "Đánh giá" và "Vị trí", thêm vào mục lục. Trên cùng là ô nhập có đếm ký tự, dòng nhắc không ghi thông tin liên hệ, nút "Gửi câu hỏi". Dưới là danh sách, câu trả lời dùng lại kiểu khung phản hồi của mục đánh giá. Câu của mình chưa có trả lời gắn nhãn "Chờ chủ phòng trả lời".
- Chưa đăng nhập: thay ô nhập bằng nút "Đăng nhập để đặt câu hỏi", mở hộp đăng nhập sẵn có.

**Lịch sử đặt phòng**
- Thẻ đơn: một dải thông báo khi khách cần làm gì đó, gồm "Cần cập nhật tài khoản nhận tiền hoàn" kèm lý do, hoặc "Bạn bị báo không đến" kèm hạn. Nút tương ứng nằm ở cột nút.
- Chi tiết đơn: cùng dải thông báo; thêm dòng trạng thái hoàn tiền bằng tiếng Việt, lý do từ chối, kênh hỗ trợ, lý do hủy.
- Hộp "Cập nhật tài khoản nhận tiền": ngân hàng (chọn, tìm được), số tài khoản, tên chủ tài khoản.
- Hộp "Tôi đã đến": một ô giải trình có đếm ký tự và hạn phản hồi.

**Vé QR**: thêm dòng "Chủ phòng" (tên) và "Liên hệ" (số bấm gọi được, hoặc "Mở từ HH:mm DD/MM/YYYY").

## Project Structure

### Documentation (this feature)

```text
specs/007-portal-api-sync/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/portal-api-usage.md
├── checklists/
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── shared/
│   ├── api/locationCatalog.api.ts                       # sửa: bỏ loại hình đã tắt
│   ├── components/LocationCard/index.tsx                # sửa: reviewCount
│   ├── components/NavBar/NavNotifications/index.tsx     # sửa: nhãn
│   ├── services/bookingHistory.ts                       # sửa: kiểu, bankBin, 3 hàm gọi mới
│   ├── services/mock/{fixtures,portalMockAdapter}.ts    # sửa: endpoint mới
│   └── types/location.ts                                # sửa: kiểu
└── modules/
    ├── map/components/LocationResultPanel/index.tsx      # sửa: reviewCount
    ├── support/constants/faqData.tsx                    # sửa: mốc hoàn tiền
    ├── location/
    │   ├── api/{location.api,location.endpoints}.ts     # sửa: hỏi đáp
    │   ├── constants/queryKeys.ts                       # sửa
    │   ├── components/LocationDetail/
    │   │   ├── Header/index.tsx                         # sửa: reviewCount
    │   │   ├── LocationOwnerCard/index.tsx              # sửa: bỏ gọi, thêm hỏi
    │   │   └── LocationQuestionsSection/                # mới
    │   └── pages/LocationDetail/index.tsx               # sửa: mục hỏi đáp
    └── user/
        ├── api/user.api.ts                              # sửa
        ├── constants.ts, type.ts                        # sửa
        ├── utils/booking.utils.ts                       # sửa: liên kết hỗ trợ
        ├── hooks/useUserBookings.ts                     # sửa: 2 mutation
        ├── hooks/useBanks.ts                            # mới
        ├── pages/UserBookingsPage/index.tsx             # sửa
        └── components/
            ├── RefundAccountFields/                     # mới: 3 ô, dùng ở 2 biểu mẫu
            ├── RefundAccountModal/                      # mới
            ├── ArrivalClaimModal/                       # mới
            ├── BookingNotice/                           # mới: dải thông báo, dùng ở thẻ và chi tiết
            └── BookingCard, BookingDetailModal, BookingCancelModal,
                BookingsHeader, BookingsToolbar, DigitalQrTicketModal   # sửa
e2e/
├── uc07-portal-api-sync.spec.ts                         # mới: mocked
├── uc07-portal-api-sync-live.spec.ts                    # mới: live
└── helpers/uc07-live-backend.cjs                        # mới: schema tạm
```

**Structure Decision**: Giữ cấu trúc module hiện có. Chỉ tách component khi có hai nơi dùng hoặc là một hộp thoại riêng.

## Complexity Tracking

Không có vi phạm.
