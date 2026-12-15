# Chuẩn hóa FreeLLMAPI cho team

## Hướng đã chọn

Một repository, bộ cài macOS và Windows dùng chung lõi Node.js, một lệnh `freellm` cho công việc hằng ngày. Người dùng clone, chạy bộ cài, tạo tài khoản dashboard và thêm key riêng. Hướng dẫn HTML độc lập cho từng hệ điều hành, đọc trong vài phút.

Chọn cách này vì giữ được bản vá đã thử, giảm lệch cấu hình giữa hai nền tảng và không yêu cầu Docker. Không duy trì hai bản source tách rời.

## Phạm vi

- Giữ `freellmapi/` làm thư mục duy nhất. Gom bài Python vào `examples/prime`; lưu bài web/lịch sử cũ trong vùng archive local để giữ nguyên kết quả thực hành.
- `setup-macos.command`, `setup-windows.ps1`: kiểm tra Git/Node/npm, cài dependencies, tạo cấu hình riêng khi chưa có, build, chuẩn bị Claude Code, cài lệnh `freellm`, mở dashboard.
- `freellm`: tự kiểm tra/bật gateway, dùng key local và profile Claude riêng; model auto, manual, output 8192, context tối đa 131072 trong khả năng catalog; chia nhỏ Write/Edit. Gateway kiểm tra tool call trước khi gửi cho Claude Code.
- Mỗi máy tự có tài khoản/key/database. Không đóng gói credential, session, dependency hoặc binary đã cài của máy tác giả.
- README ngắn, hai HTML offline, hướng dẫn push lên repository riêng. Người dùng tự push; không xuất bản trong công việc này.

## Trình tự và tiêu chí đạt

1. Sao lưu và gom thư mục, giữ nguyên database/key hiện có.
2. Viết lõi setup/launcher không có đường dẫn cá nhân; kiểm tra idempotency, quoting đường dẫn có dấu cách, cô lập cấu hình API cũ và lỗi gateway không khớp.
3. Hai bộ cài native: macOS Terminal; Windows 10/11 x64 hoặc ARM64, PowerShell và Git for Windows. Node 24 được khuyến nghị; kiểm tra đúng engines của repo.
4. Viết hai HTML ngắn: chuẩn bị → cài → thêm key → dùng; mục lỗi chỉ giữ các tình huống thường gặp.
5. Thử bản sạch ở đường dẫn khác, không lấy `.env`/database của máy hiện tại. Chạy kiểm thử Node cho setup/launcher, các regression của bản vá và kiểm tra HTML desktop/mobile.
6. Chuẩn bị branch/commit local, kiểm tra nội dung Git không có credential. Windows cần smoke test trên Windows thật hoặc CI Windows; không ghi là đã thử native nếu mới kiểm tra trên macOS.

## Giới hạn và quyết định

- Git, Node/npm là điều kiện trước khi chạy script; khi thiếu, hướng dẫn cài chính thức. Script có thể tải Claude Code bằng installer chính thức.
- Cài lại giữ `.env` và dữ liệu; không tự reset account/key, không bật thanh toán, không gọi inference trong setup.
- Nén context vẫn bật. Không xem quota miễn phí là vô hạn; lỗi provider là giới hạn bên ngoài bộ cài.
- Chưa đóng gói app ký số hoặc auto-update. Các vấn đề đó chỉ xem xét sau khi team thử được luồng cơ bản.

## Handoff planning

Đã áp dụng `$planning-vibecoding` cho hướng được chọn. Khi mở rộng, dùng:

```text
Use $planning-vibecoding to plan the next iteration of docs/team-plan.vi.md.
Objective: one FreeLLMAPI repo and one freellm command for macOS/Windows.
Users: teammates installing for the first time.
Scope: preserve working setup, improve gaps found by real team trials.
Non-goals: sharing credentials, adding paid plans, separate OS codebases.
First validate: native Windows install and first Claude Code request.
```
