# Feature Specification: Đặt phòng và thanh toán VietQR trên Portal

**Feature Branch**: `004-uc04-portal-booking-payment`

**Created**: 2026-12-18

**Status**: Draft

**Input**: UC-04.1–UC-04.5 cho `fe-datn`, theo contract backend tại commit `eed72d0`.

## Clarifications

### Session 2026-12-18

- Contract backend xác định checkout cho cả CREATED và PENDING_PAYMENT. Với đơn cũ thiếu hạn, Portal chờ checkout trả hạn thật trước khi hiển thị QR.
- Đối chiếu đơn sở hữu ngay sau khi đăng ký theo dõi và định kỳ trong thời gian giữ chỗ. Rời màn thanh toán giữ nguyên đơn. Hủy cần xác nhận chủ động.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tạo đơn theo giờ hoặc đêm (Priority: P1)

Khách có phiên hợp lệ chọn thời gian, số phòng và ghi chú tùy chọn. Khi đã đặt, khách thấy tổng giá, cọc và hạn giữ chỗ do hệ thống xác nhận.

**Why this priority**: Giữ phòng đúng thời gian và giá đã xác nhận là tiền đề của thanh toán.

**Independent Test**: Tạo một đơn theo giờ và một đơn theo đêm. Kiểm tra ghi chú, giá đã chốt và hạn giữ chỗ trên màn xác nhận trước thanh toán.

**Acceptance Scenarios**:

1. Với địa điểm còn phòng, khi khách gửi yêu cầu hợp lệ, Portal hiển thị mã đơn, tổng giá, cọc và thời điểm hết hạn do backend trả về.
2. Với thời gian không hợp lệ, địa điểm đã khóa, hết phòng hoặc tự đặt địa điểm của mình, Portal hiển thị lý do phù hợp và không chuyển sang thanh toán.

---

### User Story 2 - Thanh toán cọc bằng VietQR (Priority: P1)

Khách mở hoặc tiếp tục thanh toán đơn còn hạn, thấy đúng tiền cọc và thời gian còn lại, rồi nhận kết quả thanh toán.

**Why this priority**: Khách cần biết đúng khoản cọc và trạng thái trước khi chuyển tiền.

**Independent Test**: Mở VietQR từ đơn còn hạn, tải lại trang, mô phỏng cập nhật thành công/thất bại và hết hạn.

**Acceptance Scenarios**:

1. Checkout thành công hiển thị VietQR và cọc được xác nhận. Đồng hồ theo hạn tuyệt đối của đơn, kể cả khi tải lại hoặc mở lại từ lịch sử.
2. Cập nhật thành công chuyển sang kết quả thanh toán. Thất bại, hủy hoặc hết hạn ẩn mã QR và đưa khách về trạng thái rõ ràng. Portal đọc lại trạng thái sở hữu ngay khi bắt đầu theo dõi, định kỳ khi còn hiển thị QR, và tại hạn giữ chỗ. Điều này bao phủ kết quả xảy ra trước đăng ký và việc hủy từ tab khác khi luồng vẫn kết nối.
3. Khi checkout đang được xử lý hoặc gặp lỗi tạm thời, Portal hiển thị tình trạng và cho khách thử lại an toàn.

---

### User Story 3 - Hủy đơn và xem hoàn tiền (Priority: P2)

Khách hủy đơn mới tạo, đang chờ thanh toán hoặc đã xác nhận. Với khoản cọc đủ điều kiện hoàn, khách cung cấp thông tin ngân hàng và thấy kết quả do hệ thống xác nhận.

**Why this priority**: Hủy đơn phải giải phóng chỗ và thông báo rõ số tiền hoàn.

**Independent Test**: Hủy đơn chưa cọc và đơn đã cọc ở ba bậc 100%, 50%, 0%. Kiểm tra quyền hủy, yêu cầu ngân hàng và kết quả.

**Acceptance Scenarios**:

1. Hủy đơn mới tạo hoặc chờ thanh toán được thực hiện bằng xác nhận chủ động, không cần thông tin ngân hàng. Đơn đã hủy hoặc hoàn tất không có hành động hủy.
2. Với đơn đã cọc, hình thức thuê theo giờ dùng giờ nhận phòng thực tế và thuê theo đêm dùng 14:00 GMT+7. Yêu cầu thông tin ngân hàng khi mức hoàn dự kiến lớn hơn 0%. Mốc đúng 72 giờ và 24 giờ thuộc các bậc 100% và 50%.
3. Sau khi hủy thành công, khách thấy số tiền hoàn và trạng thái thực tế do hệ thống xác nhận. Với 0%, khách thấy không có hồ sơ hoàn tiền và khoản cọc vẫn được ghi nhận đã thanh toán.
4. Nếu đơn đã hủy nhưng việc đóng link đang được thử lại, Portal tải lại lịch sử và thông báo trạng thái hủy cùng tình trạng link khi backend xác nhận tình trạng này.

---

### User Story 4 - Xem lịch sử đặt phòng (Priority: P3)

Khách lọc và xem đơn theo trạng thái, xem cọc và hoàn tiền, tiếp tục thanh toán đơn còn hạn hoặc hủy đơn phù hợp.

**Why this priority**: Lịch sử là điểm quay lại sau khi rời thanh toán hoặc sau khi trạng thái đổi.

**Independent Test**: Dùng dữ liệu gồm đủ năm trạng thái đặt phòng. Lọc trạng thái 0 và 1, xem tổng, dữ liệu cọc/hoàn tiền và thao tác được phép.

**Acceptance Scenarios**:

1. Khi lọc từng trạng thái, danh sách và tổng của bộ lọc đúng, bộ đếm tóm tắt vẫn phản ánh toàn bộ đơn.
2. Mục lịch sử phân biệt khoản cọc chưa có dữ liệu với khoản cọc chưa trả, và hiển thị tình trạng hoàn tiền khi có.
3. Chỉ hiện tiếp tục thanh toán với đơn đủ điều kiện còn hạn. Khi đơn đổi trạng thái, danh sách và chi tiết hiển thị dữ liệu mới.

### Edge Cases

- Mở trực tiếp hoặc tải lại màn VietQR khi thiếu dữ liệu điều hướng phải khôi phục từ mã đơn và phiên hợp lệ, hoặc đưa ra cách quay về lịch sử.
- Rời màn hình thanh toán vẫn giữ đơn trong thời hạn chung. Hủy là thao tác có xác nhận.
- Khi bậc hoàn thay đổi sát ngưỡng, kết quả do hệ thống trả về quyết định số tiền thực tế. Lỗi xác thực và lỗi nghiệp vụ được hiển thị bằng thông báo có thể hiểu và xử lý.
- Đơn cũ thiếu cọc hoặc hạn giữ chỗ hiển thị giá trị chưa có. Với đường dẫn thanh toán sở hữu hợp lệ của đơn CREATED hoặc PENDING_PAYMENT, chỉ hiển thị QR và đồng hồ sau khi checkout trả hạn thật.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Portal MUST hỗ trợ đặt theo giờ và theo đêm, số phòng hợp lệ, ghi chú tối đa 2.000 ký tự và hiển thị kết quả tạo đơn có giá/cọc/hạn giữ chỗ do backend xác nhận.
- **FR-002**: Portal MUST hiển thị VietQR với cọc và hạn tuyệt đối của đơn, dùng định danh giao dịch đúng cho cập nhật trực tiếp và hỗ trợ khôi phục checkout khi tải lại.
- **FR-003**: Portal MUST phản ánh kết quả thanh toán thành công, thất bại, hết hạn và hủy. Khi luồng cập nhật gián đoạn, trạng thái đến từ dữ liệu thuộc chính khách hàng.
- **FR-004**: Portal MUST cho khách hủy đơn mới tạo, chờ thanh toán và đã xác nhận, có xác nhận chủ động và cập nhật lại lịch sử sau kết quả.
- **FR-005**: Portal MUST tính mức hoàn dự kiến theo mốc nhận phòng và yêu cầu ngân hàng khi có hoàn tiền dự kiến. Phản hồi hủy là nguồn của số tiền và trạng thái cuối.
- **FR-006**: Portal MUST hỗ trợ lọc cả trạng thái 0/1, phân trang, tìm kiếm, bộ đếm toàn bộ và dữ liệu cọc/hoàn tiền có thể trống.
- **FR-007**: Portal MUST giữ nguyên giới hạn quyền sở hữu, chỉ dùng phiên client hiện hành của Customer hoặc Owner đặt địa điểm của người khác. Chặn Admin, đơn của người khác và việc tự đặt địa điểm. Dọn luồng theo dõi khi rời trang, đăng xuất hoặc phiên bị thu hồi.
- **FR-008**: Portal MUST xử lý riêng tình trạng checkout đang xử lý, hết hạn, và hủy thành công nhưng chưa đóng được link thanh toán.

### Key Entities *(include if feature involves data)*

- **Đơn đặt phòng**: Mã đơn, hình thức thuê, khoảng thời gian, số phòng, giá đã xác nhận, ghi chú và hạn giữ chỗ.
- **Khoản cọc**: Định danh giao dịch, mã VietQR, số tiền cọc và trạng thái thanh toán.
- **Kết quả hủy và hoàn tiền**: Tỷ lệ, số tiền, phí hủy, trạng thái và mã hồ sơ khi có.
- **Lịch sử đặt phòng**: Danh sách đơn, thông tin cọc/hoàn tiền và bộ đếm toàn bộ.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cả hai hình thức thuê hiển thị đúng 100% giá, cọc và hạn giữ chỗ trong bộ ca nghiệm thu.
- **SC-002**: Đồng hồ không đặt lại khi tải lại. VietQR và mọi thông tin chuyển khoản bị ẩn trong các ca hết hạn, thất bại hoặc hủy. Trang kết quả cần xác nhận trạng thái từ hệ thống trước khi báo thanh toán thành công.
- **SC-003**: Cả ba bậc hoàn xuất hiện đúng tại các mốc kiểm thử, gồm đúng 72 giờ, đúng 24 giờ và dưới 24 giờ. Đơn 0% không đòi dữ liệu ngân hàng.
- **SC-004**: Các bộ lọc 0 và 1 trả đúng các đơn tương ứng. Mọi ca hủy và thanh toán trong bộ kiểm thử cập nhật được lịch sử.

## Assumptions

- Giữ các màn hình Portal hiện có. Dùng luồng hủy/khôi phục trên màn hình hiện hành.
- Backend đã chốt thuê theo giờ và theo đêm, cọc 15%, và hạn 10 phút. Vé QR thuộc UC-05. Thuê theo gói thuộc UC-07.
- Dùng backend tại `eed72d0` để nghiệm thu. Mobile triển khai sau khi Portal đạt nghiệm thu. CMS chỉ thuộc kiểm thử tích hợp thông báo.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Portal dùng đồng hồ riêng và mã đơn PayOS để theo dõi thanh toán | Dùng hạn giữ chỗ và định danh giao dịch do backend trả về | CONFIRMED | Contract `eed72d0` §2 và §4 | FR-002, FR-003 |
| C-02 | CONFLICT | Hủy yêu cầu ngân hàng cho mọi đơn và dự tính hoàn 100% | Dùng ba bậc theo contract, thu thập ngân hàng cho mức hoàn lớn hơn 0%, hiển thị kết quả từ backend | CONFIRMED | Contract `eed72d0` §5 | FR-004, FR-005, FR-008 |
| C-03 | GAP | Audit FE cũ trộn vé QR và đặt theo gói với UC-04 | Áp dụng phạm vi UC-04 của backend | CONFIRMED | Đặc tả backend `eed72d0`, Q-01 và Assumptions | FR-001, FR-002, FR-006 |
