# Feature Specification: Nối web khách hàng với các API mới của backend

**Feature Branch**: `007-portal-api-sync`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "ghép api cho fe", phạm vi đã duyệt ngày 2026-12-23: cả 4 nhóm gồm hỏi đáp và liên hệ, hoàn tiền, khách không đến, và phần nhỏ (số đánh giá, loại hình đã tắt, nhãn thông báo)

## Clarifications

### Session 2026-12-23

- Q: Làm nhóm nào trong 4 nhóm API còn thiếu? → A: Cả 4 nhóm.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nhận lại tiền cọc đúng tài khoản (Priority: P1)

Khách hủy đơn đã cọc chọn ngân hàng từ danh sách thay vì gõ tên. Khi khoản hoàn bị vướng vì tài khoản sai, hoặc đơn do Quản trị viên hủy nên chưa có tài khoản, khách thấy lý do và nhập tài khoản ngay trên web. Khách luôn đọc được khoản hoàn đang ở bước nào.

**Why this priority**: Hiện khách bị yêu cầu cập nhật tài khoản không có chỗ nào trên web để làm việc đó, nên tiền hoàn bị kẹt.

**Independent Test**: Mở một đơn đang chờ cập nhật tài khoản, nhập tài khoản mới, thấy khoản hoàn trở về trạng thái chờ duyệt.

**Acceptance Scenarios**:

1. **Given** đơn đã cọc còn được hoàn tiền, **When** khách hủy và chọn ngân hàng trong danh sách, **Then** đơn được hủy và yêu cầu hoàn tiền ghi đúng ngân hàng đã chọn.
2. **Given** danh sách ngân hàng không tải được, **When** khách hủy đơn, **Then** khách gõ được tên ngân hàng và vẫn hủy được.
3. **Given** khoản hoàn cần cập nhật tài khoản, **When** khách xem lịch sử đặt phòng, **Then** thấy lý do và nút cập nhật ở cả thẻ đơn và chi tiết đơn.
4. **Given** biểu mẫu cập nhật tài khoản, **When** khách gửi thông tin hợp lệ, **Then** khoản hoàn chuyển sang chờ duyệt và nút cập nhật biến mất.
5. **Given** số tài khoản không gồm 6–19 chữ số hoặc chữ cái, **When** khách gửi, **Then** biểu mẫu báo lỗi tại ô đó và không gửi đi.
6. **Given** khoản hoàn bị từ chối, **When** khách xem chi tiết đơn, **Then** thấy "Đã từ chối hoàn tiền", lý do và kênh hỗ trợ.
7. **Given** khoản hoàn ở bất kỳ trạng thái nào, **When** khách xem chi tiết, **Then** trạng thái hiện bằng tiếng Việt, không hiện mã nội bộ.

---

### User Story 2 - Hỏi chủ phòng và liên hệ đúng lúc (Priority: P1)

Khách đọc hỏi đáp công khai ở trang địa điểm và đặt câu hỏi khi đã đăng nhập. Sau khi cọc, vé cho biết tên chủ phòng cùng số điện thoại, hoặc thời điểm số sẽ mở.

**Why this priority**: Backend không còn trả số điện thoại ở trang địa điểm, nên hiện khách không còn cách nào hỏi trước khi đặt.

**Independent Test**: Đăng nhập, gửi câu hỏi và thấy câu đó ở trạng thái chờ trả lời; mở vé của đơn còn 73 giờ và 71 giờ để so sánh.

**Acceptance Scenarios**:

1. **Given** địa điểm có câu đã trả lời, **When** bất kỳ ai mở trang, **Then** thấy hỏi, đáp, tên người hỏi và ngày.
2. **Given** khách đã đăng nhập, **When** gửi câu hỏi hợp lệ, **Then** câu hỏi hiện ngay với nhãn "Chờ chủ phòng trả lời" và ô nhập được xóa.
3. **Given** khách chưa đăng nhập, **When** bấm đặt câu hỏi, **Then** được mời đăng nhập.
4. **Given** nội dung có thông tin liên hệ, hoặc khách đang có 3 câu chờ trả lời, **When** gửi, **Then** thấy đúng lý do máy chủ trả về và chữ đã nhập còn nguyên.
5. **Given** người xem là chủ của địa điểm, **When** mở trang, **Then** không có ô đặt câu hỏi.
6. **Given** trang địa điểm, **When** xem thẻ chủ phòng, **Then** có nút "Hỏi chủ phòng" và ghi chú khi nào có số điện thoại; không có nút gọi.
7. **Given** vé chưa tới lúc mở số, **When** khách xem, **Then** thấy tên chủ phòng và thời điểm số sẽ mở.
8. **Given** vé đã mở số, **When** khách xem, **Then** thấy số và bấm gọi được.

---

### User Story 3 - Phản hồi khi bị báo không đến (Priority: P2)

Khách bị báo không đến thấy trạng thái đó, hạn phản hồi, và gửi được giải trình "Tôi đã đến".

**Why this priority**: Quá hạn thì khách mất quyền phản hồi và mất cọc, nhưng số đơn gặp trường hợp này ít hơn hai luồng trên.

**Independent Test**: Mở đơn đang chờ phản hồi, gửi giải trình, thấy đơn chuyển sang đang xem xét.

**Acceptance Scenarios**:

1. **Given** đơn bị báo không đến và còn hạn, **When** khách xem lịch sử, **Then** thấy nhãn "Khách không đến", hạn phản hồi và nút "Tôi đã đến".
2. **Given** khách bấm nút đó, **When** gửi giải trình 1–500 ký tự, **Then** đơn chuyển sang "Đang xem xét" và nút biến mất.
3. **Given** đơn đã hết hạn phản hồi trong lúc khách đang nhập, **When** gửi, **Then** khách thấy lý do và danh sách được tải lại.
4. **Given** lịch sử đặt phòng, **When** lọc theo "Khách không đến", **Then** chỉ có các đơn đó, kèm số lượng.
5. **Given** đơn do Quản trị viên hủy, **When** khách xem chi tiết, **Then** thấy đơn do quản trị viên hủy và lý do.

---

### User Story 4 - Thông tin địa điểm và thông báo đầy đủ (Priority: P3)

Khách thấy số lượt đánh giá cạnh điểm sao, không thấy loại hình đã ngừng dùng trong bộ lọc, và thông báo có nhãn đúng loại.

**Why this priority**: Cải thiện độ rõ ràng, không chặn luồng nào.

**Independent Test**: Tắt một loại hình, mở bộ lọc; xem thẻ địa điểm có và chưa có đánh giá.

**Acceptance Scenarios**:

1. **Given** địa điểm có đánh giá, **When** xem ở thẻ và đầu trang chi tiết, **Then** thấy điểm và số lượt đánh giá.
2. **Given** loại hình đã tắt, **When** mở bộ lọc, **Then** loại hình đó không có trong danh sách.
3. **Given** thông báo về hỏi đáp, hoàn tiền, khách không đến, nhận phòng hoặc trả phòng, **When** mở chuông, **Then** nhãn đúng loại, không phải "Chung".

### Edge Cases

- Trạng thái hoàn tiền lạ: hiện "Đang cập nhật", không hiện mã.
- Kênh hỗ trợ chưa được cấu hình: dẫn tới trang Hỗ trợ. Có giá trị nhưng không phải số hoặc liên kết Zalo: hiện dạng chữ, không thành liên kết.
- Khoản hoàn đã được người khác xử lý trong lúc khách nhập tài khoản: hiện lý do và tải lại danh sách.
- Vé không có số dù đã qua thời điểm mở (hồ sơ trống, hoặc đã qua giờ trả phòng): báo hiện không có số, không hiện thời điểm mở đã qua.
- Vé không có thông tin chủ phòng: bỏ dòng liên hệ, mã QR vẫn dùng được.
- Hỏi đáp tải lỗi: báo lỗi và cho thử lại tại chỗ, phần còn lại của trang vẫn dùng được.
- Đăng nhập, đăng xuất hoặc đổi tài khoản khi đang ở trang địa điểm: danh sách hỏi đáp theo đúng người đang xem.
- Gửi hai lần liên tiếp: nút bị khóa khi đang gửi.
- Gửi quá nhiều lần: hiện thông báo của máy chủ, không mất chữ đã nhập.

## Requirements *(mandatory)*

### Functional Requirements

**Hoàn tiền**

- **FR-001**: Khi hủy đơn được hoàn tiền, khách MUST chọn được ngân hàng từ danh sách do hệ thống cung cấp, có tìm theo tên.
- **FR-002**: Khi danh sách ngân hàng không tải được, biểu mẫu hủy MUST cho gõ tên ngân hàng; việc hủy MUST NOT bị chặn.
- **FR-003**: Đơn có khoản hoàn cần cập nhật tài khoản MUST hiện lý do và lối vào biểu mẫu cập nhật ở thẻ đơn và chi tiết đơn.
- **FR-004**: Biểu mẫu cập nhật MUST yêu cầu ngân hàng trong danh sách, số tài khoản 6–19 chữ số hoặc chữ cái (bỏ qua khoảng trắng) và tên chủ tài khoản tối đa 100 ký tự. Biểu mẫu hủy MUST dùng cùng quy tắc.
- **FR-005**: Biểu mẫu cập nhật MUST báo lỗi và cho tải lại khi không có danh sách ngân hàng.
- **FR-006**: Mọi trạng thái hoàn tiền MUST hiện bằng tiếng Việt.
- **FR-007**: Khoản hoàn bị từ chối MUST hiện lý do và kênh hỗ trợ.
- **FR-008**: Số tài khoản MUST NOT được lưu ở trình duyệt, đưa vào địa chỉ trang hoặc ghi nhật ký.

**Hỏi đáp và liên hệ**

- **FR-009**: Trang địa điểm MUST có mục hỏi đáp, phân trang, mới nhất trước, có trong mục lục trang.
- **FR-010**: Người đã đăng nhập, trừ chủ địa điểm, MUST gửi được câu hỏi 1–500 ký tự; biểu mẫu MUST nói trước rằng không được ghi số điện thoại, email hoặc liên kết.
- **FR-011**: Câu chưa trả lời của chính người xem MUST có nhãn chờ trả lời.
- **FR-012**: Trang địa điểm MUST NOT hiện số điện thoại hoặc nút gọi chủ phòng; MUST nói rằng số mở khi đã cọc và còn dưới 72 giờ tới giờ nhận phòng.
- **FR-013**: Vé MUST hiện tên chủ phòng, cùng số bấm gọi được hoặc thời điểm mở số.

**Khách không đến và hủy bởi quản trị viên**

- **FR-014**: Lịch sử đặt phòng MUST có trạng thái, bộ lọc và số lượng "Khách không đến".
- **FR-015**: Đơn còn được phản hồi MUST hiện hạn và cho gửi giải trình 1–500 ký tự. Quyền phản hồi MUST theo giá trị máy chủ trả về, không tự tính.
- **FR-016**: Chi tiết đơn MUST phân biệt ba bước: chờ khách phản hồi, đang xem xét, đã đóng.
- **FR-017**: Chi tiết đơn đã hủy MUST hiện lý do hủy, bỏ dòng này khi không có lý do, và cho biết khi quản trị viên là người hủy.

**Phần nhỏ**

- **FR-018**: Thẻ địa điểm, danh sách kết quả trên bản đồ và đầu trang chi tiết MUST hiện số lượt đánh giá khi lớn hơn 0.
- **FR-019**: Bộ lọc MUST bỏ loại hình đã tắt.
- **FR-020**: Mọi loại thông báo backend gửi cho khách, và cho Chủ cơ sở khi họ dùng web, MUST có nhãn riêng.

**Chung**

- **FR-024**: Trang Hỗ trợ MUST nêu đúng mốc hoàn tiền 72/24 giờ và MUST NOT nhắc chức năng nhắn tin với chủ phòng.
- **FR-021**: Khi thao tác thất bại, biểu mẫu MUST giữ dữ liệu đã nhập và hiện lý do máy chủ trả về. Khi máy chủ báo trạng thái đã đổi, danh sách MUST được tải lại.
- **FR-022**: Biểu mẫu mới MUST dùng được bằng bàn phím, có nhãn cho từng ô, và chữ đạt tương phản WCAG AA.
- **FR-023**: Các luồng UC-01 đến UC-06 đang đạt MUST giữ nguyên hành vi ngoài phần spec này đổi.

### Key Entities

- **Câu hỏi**: nội dung, câu trả lời, thời điểm trả lời, người hỏi (tên, ảnh), có phải của người đang xem không.
- **Khoản hoàn của đơn**: trạng thái, số tiền, lý do cần cập nhật, lý do từ chối, kênh hỗ trợ.
- **Báo không đến của đơn**: bước xử lý, hạn phản hồi, còn được phản hồi hay không.
- **Liên hệ trên vé**: tên chủ phòng, số điện thoại, thời điểm mở.
- **Ngân hàng**: mã và tên.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Khách sửa xong tài khoản nhận tiền hoàn từ trang lịch sử đặt phòng trong tối đa 3 bước: mở biểu mẫu, điền, gửi.
- **SC-002**: 100% trạng thái hoàn tiền, trạng thái đơn và loại thông báo gửi cho người dùng web có nhãn tiếng Việt.
- **SC-003**: Khách gửi được câu hỏi mà không rời trang địa điểm.
- **SC-004**: Số điện thoại chủ phòng không xuất hiện ở bất kỳ màn nào ngoài vé.
- **SC-005**: Toàn bộ kiểm thử tự động có từ trước vẫn đạt, trừ ca kiểm tra đúng hành vi mà spec này đổi.
- **SC-006**: Cả 4 user story chạy đạt với máy chủ và cơ sở dữ liệu thật ở môi trường cục bộ.

## Assumptions

- Phạm vi chỉ gồm `fe-datn`. Backend đã có trên `develop` và không đổi. Mobile và CMS làm riêng.
- Không làm: trả lời câu hỏi (ở CMS), sửa hoặc xóa câu hỏi, chat riêng, bấm thông báo để mở đơn.
- Chính sách hoàn tiền 72/24 giờ giữ nguyên.
- Việc dọn dẹp `FE-18` nằm ngoài phạm vi.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| Q-01 | GAP | Làm nhóm nào? | Cả 4 nhóm | RESOLVED | Người dùng, 2026-12-23 | Toàn bộ |
| Q-02 | GAP | Khi nào khách thấy số chủ phòng? | Đã cọc và còn dưới 72 giờ | RESOLVED | be-datn `specs/015-host-qa` Q-02 | FR-012, FR-013 |
| A-01 | GAP | Không tải được danh sách ngân hàng khi hủy | Cho gõ tên, vì chờ thêm có thể làm khách rơi xuống mức hoàn thấp hơn | ASSUMED | — | FR-002 |
| A-02 | GAP | Vị trí mục hỏi đáp | Giữa "Đánh giá" và "Vị trí", 5 câu mỗi trang | ASSUMED | — | FR-009 |
| A-03 | GAP | Chưa cấu hình Zalo hỗ trợ | Dẫn tới trang Hỗ trợ sẵn có | ASSUMED | — | FR-007 |
| C-01 | CONFLICT | Backend yêu cầu bỏ nút gọi, web đang có nút gọi | Theo backend | CONFIRMED | be-datn `specs/015-host-qa` | FR-012 |
