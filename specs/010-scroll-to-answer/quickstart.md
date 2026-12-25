# Quickstart: 010-scroll-to-answer

```powershell
npm run lint; npm test; npm run build; npx playwright test uc02-notifications.spec
```

| # | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Lịch phòng trống lỗi, bấm "Xem câu trả lời" hai lần | Mỗi lần đều dừng ở mục Hỏi đáp |
| 2 | Đánh giá đang tải | Chưa cuộn; tải xong thì cuộn một lần |
| 3 | Đánh giá lỗi | Cuộn sau lần lỗi đầu |
