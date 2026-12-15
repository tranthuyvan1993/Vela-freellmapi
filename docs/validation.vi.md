# Kiểm chứng bộ cài team

Cập nhật 15/12/2026. Đây là phạm vi đã chạy thực tế, không phải cam kết cho mọi máy/provider.

- macOS Apple Silicon, Node 24: bộ cài đã build server/CLI/dashboard, đăng ký lệnh và kết nối gateway hiện có; `.env` được giữ nguyên.
- Clone Git vào thư mục tạm có dấu cách, không mang `.env`, database, `.freellm` hoặc `.local-run`: chạy installer với npm ci/build đạt; bỏ qua cài Claude/ghi PATH ở lượt clone để không thay cấu hình tài khoản máy thử lần nữa.
- Bản clone sạch: gateway tự tạo database mới, catalog xác thực bằng key của bản đó, lần gọi thứ hai dùng lại cùng PID, `.env` không đổi. Chưa có provider được báo `routing_ready: false` kèm bước tiếp theo thay vì báo như lỗi cài đặt. Đã dừng gateway thử sau kiểm tra.
- Kiểm thử Node của bộ cài/launcher: 8 test đạt (idempotency, key riêng, env, context, quoting và gateway sai key).
- 67 regression test server trong 4 file đạt, gồm migration và Anthropic/cooldown; npm run lint đạt. Bài Python đã gom vào examples/prime: 7 test đạt.
- Lệnh freellm mới gọi Claude Code thật bằng profile riêng, nhận câu trả lời thành công sau 1 lượt. Kiểm tra gateway hiện tại báo routing_ready=true, context 131072 và output 4096.
- Cả hai HTML: 5 nút Copy/trang, URL clone hợp lệ/không hợp lệ, mở/thu gọn bằng bàn phím, fallback sao chép thủ công khi không có Clipboard API đều đạt trên Chrome. Không tràn ngang tại 320, 375, 390, 768, 1440 px; không lỗi JavaScript trong các ca đã chạy.
- Git chỉ chứa mã nguồn/tài liệu; đã đối chiếu không có .env, dữ liệu runtime hoặc encryption/unified key của máy tác giả trong các file chuẩn bị chia sẻ.
- Windows: có bộ cài PowerShell, launcher CMD và workflow `Team installers` cho runner Windows. Chưa chạy Windows native trong buổi làm việc trên Mac.
- Kịch bản setup/CI không gửi prompt thử tới model, không tạo account provider và không cần key dùng chung. Gateway có thể chạy các tác vụ kiểm tra nền theo hành vi upstream.

Bằng chứng local, không phát cùng Git: `.local-run/team-clean-setup.log`, `team-clean-smoke.log`, `team-native-smoke.json`, `team-regression.log`, `team-lint.log`, `team-guide-check/results.json`.

## Smoke test Windows trước khi phát rộng

1. Cài Git for Windows và Node 24; clone repo vào thư mục có dấu cách.
2. Chạy lệnh PowerShell trong README; xác nhận dashboard mở được.
3. Mở Terminal mới, chạy `freellm --check`; thêm key của mình và thử một câu trong `freellm`.
4. Thử Read/Write một file nhỏ ở project test, duyệt quyền như bình thường.
5. Chạy lại bộ cài: tài khoản/key không mất, không sinh gateway thứ hai.

Workflow CI kiểm tra bộ cài/build, cấu hình và auto-start, nhưng bỏ qua cài Claude và ghi PATH vào tài khoản runner. Vì vậy CI đạt vẫn không thay thế hoàn toàn lượt thử tương tác này.
