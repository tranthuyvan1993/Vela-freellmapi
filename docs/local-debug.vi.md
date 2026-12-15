# Xử lý lỗi thường gặp

## Không tìm thấy freellm

Mở Terminal mới sau khi chạy bộ cài. Có thể kiểm tra từ repo bằng `node scripts/freellm.mjs --check`. Nếu chuyển repo sang thư mục khác, chạy lại bộ cài để cập nhật đường dẫn lệnh.

## Gateway không khởi động hoặc sai key

Chạy `freellm --check`, xem `.freellm/gateway.log`. Kiểm tra cổng trong `.env` và bản gateway đang chạy. Không reset key/database để chữa lỗi cổng; bộ cài không tự dừng dịch vụ khác.

Bản clone sạch chưa thêm provider có thể báo `gateway_check: ok` nhưng `routing_ready: false`. Đây là bước onboarding: mở dashboard, tạo tài khoản/thêm key, rồi kiểm tra lại. Không tăng context giả để bỏ qua bước này. Lỗi này được phát hiện bằng smoke test clone sạch; sửa `scripts/freellm.mjs` để báo hai trạng thái riêng. Mở phiên/lệnh mới để nhận thay đổi, không cần reset dữ liệu.

## 429, 502 và 503

- **429:** chờ Retry-After, giảm lượng yêu cầu hoặc thêm provider còn quota.
- **503, upstream_network_error:** kiểm tra mạng, DNS, VPN/proxy và provider.
- **502, tool_call_failed:** kiểm tra tên/tham số công cụ, chia nhỏ yêu cầu hoặc đổi model.

Fork giữ bản vá phân loại cooldown: lỗi DNS/tool từng bị báo thành quota ở lượt kế tiếp. Bản vá lưu nguyên nhân riêng, không tăng hạn mức hoặc xóa cooldown của provider. Kiểm tra trước khi đóng gói: 318 test/19 file, build/lint đạt. Kết quả mới xem [validation](validation.vi.md).

## Couldn't write file

Nếu thiếu `content`, đó là tham số Write, không phải quyền file. Đã thấy ba lượt thiếu content và chạm output 4096; chưa có raw upstream để xác định tầng làm mất tham số.

Dừng lượt đang lặp, yêu cầu Write khung ngắn đủ `file_path` và `content`, rồi Edit từng phần. Prompt mới dừng nếu retry vẫn lỗi. Smoke test Write → Edit HTML nhỏ đã đạt.

## Autocompact is thrashing

Catalog auto từng báo context 9830, gây compact lặp dù file nhỏ. Launcher nay chọn khả năng hỗ trợ trong `max_context_window`, tối đa 131072; dừng nếu pool dưới 100000.

Hai biến đúng: `CLAUDE_CODE_MAX_CONTEXT_TOKENS` và `CLAUDE_CODE_AUTO_COMPACT_WINDOW`. Context lớn không tăng quota. Mở phiên mới để nhận thay đổi; `/clear` không cập nhật môi trường.

## Windows thiếu Bash hoặc script bị chặn

Cài Git for Windows, mở Terminal mới, chạy lại bộ cài. Nếu chính sách tổ chức chặn script dù ExecutionPolicy chỉ áp dụng cho tiến trình, dùng phương thức được quản trị viên cho phép.

## Dữ liệu và file liên quan

- Bộ cài: `setup-macos.command`, `setup-windows.ps1`, `scripts/setup-team.mjs`.
- Launcher: `scripts/freellm.mjs`, `scripts/team/core.mjs`.
- Dữ liệu riêng: `.env`, `server/data`, `.freellm`; không đưa vào Git.
- Giữ nguyên ENCRYPTION_KEY khi đã lưu provider key; sao lưu cùng database.
- Ghi chú gốc và bài web cũ đã được lưu local trước khi gom thư mục.
