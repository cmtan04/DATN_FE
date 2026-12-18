# Phân tích độc lập — Portal UC-02.1–02.3 (`fe-datn`)

**Ngày**: 2026-12-18

**Kết quả**: Sẵn sàng trình **GATE 2**. `0` CRITICAL blocker, `0` HIGH blocker sau lượt rà soát & cập nhật `tasks.md` / `data-model.md`. Tuân thủ đầy đủ Constitution I–V và quy tắc bảo vệ tệp cấu hình.

## Các điểm đã xử lý từ lượt rà soát

| ID | Mức độ ban đầu | Vị trí | Kết quả xử lý |
|---|---|---|---|
| `E1` | HIGH | `tasks.md` (`T003`, `T008`, `T012`, `T017`), `data-model.md` | Đã bổ sung tham chiếu tường minh `Entity.field` tới `data-model.md`. |
| `C1` | MEDIUM | `tasks.md` (`T006`, `T007`, `T009`) | Đã bổ sung kiểm chứng không hiển thị lối tắt CMS (`/admin/owners`) trên Portal. |
| `C2` | MEDIUM | `tasks.md` (`T008`) | Đã làm rõ dọn cache phiên cũ qua `userId`-scoped key + `queryClient.clear()` khi logout/đổi tài khoản. |
| `F1` | MEDIUM | `data-model.md`, `tasks.md` (`T017`) | Đã thống nhất `typeof item.type === "string"` và fallback `"Chung"` cho loại rỗng/lạ. |
| `F2` | LOW | `tasks.md` (`T017`) | Đã ghi nhận kiểm tra wiring `src/app/providers/NotificationStream.tsx`. |

## Độ phủ yêu cầu & tiêu chí

| Mục | Tác vụ |
|---|---|
| `FR-001` | `T003`, `T005`, `T006`, `T007`, `T008`, `T009`, `T016` |
| `FR-002` | `T003`, `T006`, `T007`, `T009`, `T016` |
| `FR-003` | `T010`, `T011`, `T012`, `T013`, `T016` |
| `FR-004` | `T010`, `T011`, `T012`, `T013`, `T016` |
| `FR-005` | `T014`, `T015`, `T016`, `T017` |
| `FR-006` | `T014`, `T015`, `T016`, `T017` |
| `FR-007` | `T004`, `T008`, `T010`, `T012`, `T014`, `T015`, `T016`, `T017` |
| `SC-001` | `T005`, `T006`, `T007`, `T016` |
| `SC-002` | `T010`, `T011`, `T016` |
| `SC-003` | `T014`, `T015`, `T016` |
| `SC-004` | `T014`, `T015`, `T016` |

- Độ phủ: `11/11` (`100%`) yêu cầu và tiêu chí thành công trên `19` tác vụ (`T001`–`T019`).
- [requirements.md](checklists/requirements.md): `14/14` đạt.
- [notification-requirements.md](checklists/notification-requirements.md): `9/9` đạt.
