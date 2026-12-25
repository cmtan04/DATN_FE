# Research: 010-scroll-to-answer

## R1. Nguyên nhân

- `LocationDetail` chờ `queryClient.isFetching()` bằng 0 trên **mọi** truy vấn rồi mới cuộn.
- Commit `51095dd` thêm `GET /booking/available-rooms/preview`. Kiểm thử không giả lập API này, nên nó lỗi và TanStack Query thử lại 3 lần (chờ 1, 2, 4 giây). Đo được: trang mở ở 3,9 giây, cuộn ở 11,8 giây; kiểm thử chỉ chờ 5 giây.
- Kiểm thử thiếu giả lập, nhưng người dùng thật cũng gặp đúng như vậy khi API đó lỗi.

## R2. Chỉ chờ phần nằm trên mục cần tới

- **Decision**: Đếm các truy vấn đánh giá của địa điểm đang tải mà chưa lỗi lần nào; với `#map` đếm thêm truy vấn hỏi đáp.
- **Rationale**: Đánh giá là phần duy nhất nằm trên mục Hỏi đáp và đổi chiều cao nhiều. Đo được: lịch lỗi hay đang tải không làm mục Hỏi đáp dịch chuyển.
- **Alternatives considered**: Chỉ thêm giả lập vào kiểm thử (che lỗi thật); cuộn ngay rồi cuộn lại (trang giật).
