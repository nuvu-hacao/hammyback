# Nhật ký thay đổi HammyBack

## Change Request 1 — 26/11/2026 (bổ sung góp ý dùng thử 29/11/2026)

### 1. Database luật hoàn tiền: 50 thẻ
- File mới `presets.js`, tách khỏi `app.js`. Muốn cập nhật thể lệ thì chỉ cần thay file này.
- 25 thẻ lấy từ file PDF thể lệ chính thức của ngân hàng, 25 thẻ lấy từ trang web chính thức của ngân hàng.
- Mỗi thẻ ghi nguồn (PDF / web), thời gian hiệu lực và ngày cập nhật (11/2026). Khi app tự điền luật, những thông tin này hiện ngay bên dưới.
- Gõ tên ngắn vẫn khớp luật, ví dụ "StepUp" khớp với "StepUp Mastercard".
- Danh sách ngân hàng gợi ý có thêm ABBank, BVBank, Eximbank, LPBank, Nam A Bank, PVcomBank.
- Có file Excel kèm theo để người duyệt đối chiếu: `HammyBack_database-the-hoan-tien.xlsx`.

### 2. Bản tiếng Anh
- App tự chọn ngôn ngữ theo điện thoại: máy có tiếng Việt thì hiện tiếng Việt, không thì hiện tiếng Anh.
- Đổi ngôn ngữ ở tab Thẻ → Ngôn ngữ, hoặc ngay ở màn đăng nhập.
- Đã dịch toàn bộ màn hình, thông báo lỗi, prompt nhập sao kê bằng AI, ghi chú luật của 50 thẻ, và trang quyền riêng tư (`privacy-en.html`).
- Dữ liệu trong Google Sheet luôn giữ tiếng Việt (tên sheet, tên cột, ngành hàng), nên Sheet đang dùng không bị ảnh hưởng.

### 3. Chế độ tối "nâu socola ấm"
- File mới `theme.js`. Vào tab Thẻ → Giao diện để chọn Tự động / Sáng / Tối.
- Tự động: đổi theo chế độ sáng/tối của điện thoại, máy đổi là app đổi theo ngay.
- Giao diện sáng giữ nguyên như cũ, đã so sánh từng pixel.

### 4. Lời nhắc mỗi tối (dùng app Lời nhắc của điện thoại, không chiếm chỗ trong Lịch)
- Tab Thẻ → mục **Lời nhắc mỗi tối**: chỉ cần cài **1 lời nhắc lúc 21:00, lặp hằng ngày**, kèm 1 link `?go=today`. Mỗi ngày đúng 1 thông báo.
- Bấm link, app tự mở đúng việc của hôm đó:
  - **Thứ 3 và thứ 6:** Tổng quan, mở sẵn "Việc cần để ý" (thẻ sắp đến hạn, cap sắp đầy).
  - **Các ngày khác:** màn "Phân loại giao dịch từ thông báo".
- Trong app có hướng dẫn từng bước: iPhone dùng app Lời nhắc (Reminders); Android dùng Google Keep, máy Samsung dùng Samsung Reminder cũng được.
- Không dùng Lịch, vì sự kiện lặp mỗi ngày làm lịch luôn kín. HammyBack không có máy chủ nên không tự gửi thông báo được.
- Nội dung nhắc chung chung, không có tên thẻ hay số tiền.

### 5. Góp ý sau khi dùng thử (29/11/2026)
- **Kỳ sao kê rõ ràng hơn:** chip đầu trang ghi "Kỳ hiện tại". Bấm vào là thấy khoảng ngày của từng thẻ.
  - Ví dụ: VP chốt ngày 26 → 27/11–26/12; Home Credit chốt ngày 7 → 08/11–07/12; thẻ chốt cuối tháng → 01/12–31/12.
  - Chọn "Kỳ 12/2026" thì mỗi thẻ lấy kỳ sao kê chứa ngày 1/12.
  - Thẻ có kỳ chạy từ ngày 1 đến cuối tháng (như Shinhan, Woori) thì nhập Ngày sao kê = 31.
- **Lịch sử có bộ lọc** theo thẻ và theo ngành hàng (dùng riêng hoặc kết hợp), kèm số giao dịch và tổng chi của phần đang lọc, có nút "Bỏ lọc".
- **Phân loại giao dịch từ thông báo** (nút ở Ghi giao dịch):
  - Cách dùng: chụp các thông báo ngân hàng trong ngày → gửi AI kèm prompt có sẵn → dán kết quả. App hiện bảng để chọn thẻ và ngành cho từng giao dịch.
  - App tự gợi ý ngành theo cửa hàng bạn từng ghi, hoặc theo tên quen (Grab → Đặt xe, Circle K → CHTL…), và tự chọn sẵn thẻ nếu ngân hàng đó chỉ có 1 thẻ.
  - Không lưu số thẻ hay 4 số cuối. Dòng nào có số giống số thẻ thì bị chặn.
  - Lý do làm theo cách này: iPhone không cho app nào tự đọc thông báo của app khác.
- **Màn Ghi giao dịch:**
  - Ngân hàng có từ 2 thẻ trở lên thì hiện đủ tên thẻ.
  - Bỏ nút con mắt (ẩn số tiền) ở màn này; nút này chỉ còn ở Tổng quan và Thẻ.
  - Chọn ngành xong, hàng ngành hàng giữ nguyên chỗ đang lướt, không bật về đầu nữa.
  - Ô Merchant, Số tiền, Ngày dùng cỡ chữ 16px nên iPhone không tự phóng to khi bấm vào.
- **Góp ý 02/12/2026:**
  - Menu kỳ gọn lại: chỉ "Kỳ hiện tại" liệt kê khoảng ngày của từng thẻ, các kỳ cũ chỉ còn 1 dòng. Đã sửa lỗi chữ chồng lên nhau khi danh sách dài.
  - Ngày sao kê **1** (hoặc 31) nghĩa là kỳ đi theo tháng dương lịch, ví dụ 01/10–31/10. Ngày khác vẫn tính kỳ đến hết ngày sao kê, ví dụ chốt ngày 26 thì kỳ là 27/11–26/12. Ngay dưới ô nhập có ghi chú giải thích.
  - Tab Thẻ chọn thẻ bằng ô sổ xuống, không còn bị bật về thẻ đầu tiên.
  - Font chữ thống nhất: toàn app dùng Inter theo một thang cỡ chữ cố định (11.5 / 12.5 / 13.5 / 14 / 15 / 17 / 19 / 28px; ô nhập 16px). Bỏ font máy chữ (monospace). Font Fraunces chỉ dùng cho logo ở màn chào.
  - Trả lại một chút khoảng cách phía trên tiêu đề, để tiêu đề không lọt vào vùng làm mờ của iPhone dưới thanh trạng thái.
- **Nút Quay lại (02/12/2026):**
  - Ở các màn phụ (Sửa thẻ, Thêm thẻ, Nhập giao dịch cũ, Phân loại giao dịch, bước 2 lúc tạo sổ lần đầu), góc trái trên có nút "← Quay lại"; logo và tên màn chuyển sang bên phải. 3 tab chính giữ nguyên.
  - Nếu có thay đổi chưa lưu, app hỏi "Bỏ thay đổi chưa lưu?" với 2 lựa chọn Ở lại / Bỏ thay đổi.
  - Vuốt từ mép trái (iPhone) hoặc nút Back (Android) cũng quay lại giống nút này.
- **Lịch sử: sửa giao dịch + lọc theo ngày (06/12/2026):**
  - Mỗi giao dịch có nút **Sửa** để chỉnh ngày, số tiền, thẻ, ngành hàng, cửa hàng và đánh dấu hoàn đơn. Bấm Lưu là ghi thẳng vào đúng dòng đó trong Google Sheet (tìm theo Mã giao dịch); thời điểm tạo và trạng thái trả góp giữ nguyên. Vẫn chặn nhập số thẻ.
  - Thêm ô lọc **thời gian**: Mọi thời gian / Hôm nay / Hôm qua / 7 ngày qua / Tháng này / Tháng trước / Tự chọn khoảng ngày. Dùng chung được với lọc thẻ và lọc ngành.
- **Gọn hơn:** giảm khoảng vàng phía trên tiêu đề và khoảng trắng dưới thanh tab. Phần sát vạch Home của iPhone vẫn phải chừa lại vì iOS bắt buộc.

### Kỹ thuật
- `sw.js`: tăng phiên bản cache lên `hammyback-static-v4`, để điện thoại bạn bè tự tải bản mới.
- Máy chỉ lưu thêm 2 tuỳ chọn không bí mật: `hb.theme` (giao diện) và `hb.lang` (ngôn ngữ). Khi đăng xuất, 2 tuỳ chọn này bị xoá cùng các mục khác.
- Không đổi cấu trúc Google Sheet, không xin thêm quyền Google.
- Test: thêm `tests/presets.test.js`, `tests/ui.test.js` và `tests/cr1b.test.js`. Tổng cộng 6 bộ, 57 bước, đều qua.

### Giới hạn đã biết
App chưa tính chính xác được một số luật của ngân hàng. Những thẻ này đều có cảnh báo trong phần ghi chú của thẻ:
- Cap tính theo tháng dương lịch thay vì kỳ sao kê.
- Nhiều nhóm dùng chung một cap.
- Hoàn lũy tiến theo từng khúc chi (VPBank Platinum Cashback).
- Giới hạn tiền hoàn theo từng giao dịch, hoặc yêu cầu số giao dịch tối thiểu.
