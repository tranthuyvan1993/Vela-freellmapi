# Kiểm chứng bộ cài team

Cập nhật 15/12/2026. Đây là phạm vi đã chạy thực tế, không phải cam kết cho mọi máy/provider.

- macOS Apple Silicon, Node 24: bộ cài đã build server/CLI/dashboard, đăng ký lệnh và kết nối gateway hiện có; `.env` được giữ nguyên.
- Clone Git vào thư mục tạm có dấu cách, không mang `.env`, database, `.freellm` hoặc `.local-run`: chạy installer với npm ci/build đạt; bỏ qua cài Claude/ghi PATH ở lượt clone để không thay cấu hình tài khoản máy thử lần nữa.
- Bản clone sạch: gateway tự tạo database mới, catalog xác thực bằng key của bản đó, lần gọi thứ hai dùng lại cùng PID, `.env` không đổi. Chưa có provider được báo `routing_ready: false` kèm bước tiếp theo thay vì báo như lỗi cài đặt. Đã dừng gateway thử sau kiểm tra.
- Kiểm thử Node của bộ cài/launcher: 8 test đạt (idempotency, key riêng, env, context, quoting và gateway sai key).
- 67 regression test server trong 4 file đạt, gồm migration và Anthropic/cooldown; npm run lint đạt. Bài Python đã gom vào examples/prime: 7 test đạt.
- Lượt đóng gói ban đầu: lệnh freellm gọi Claude Code thật bằng profile riêng, nhận câu trả lời thành công sau 1 lượt, context 131072 và output 4096. Cấu hình mới sau bản vá bên dưới dùng output 8192.
- Cả hai HTML: 5 nút Copy/trang, URL clone hợp lệ/không hợp lệ, mở/thu gọn bằng bàn phím, fallback sao chép thủ công khi không có Clipboard API đều đạt trên Chrome. Không tràn ngang tại 320, 375, 390, 768, 1440 px; không lỗi JavaScript trong các ca đã chạy.
- Git chỉ chứa mã nguồn/tài liệu; đã đối chiếu không có .env, dữ liệu runtime hoặc encryption/unified key của máy tác giả trong các file chuẩn bị chia sẻ.
- Windows: có bộ cài PowerShell, launcher CMD và workflow `Team installers` cho runner Windows. Chưa chạy Windows native trong buổi làm việc trên Mac.
- Kịch bản setup/CI không gửi prompt thử tới model, không tạo account provider và không cần key dùng chung. Gateway có thể chạy các tác vụ kiểm tra nền theo hành vi upstream.
- Bật skills theo yêu cầu sử dụng: Claude Code 2.1.345 chạy qua launcher mới không còn banner Safe mode; `/skills` nhận cả skill user và project với nguồn `user,project`, quyền vẫn manual. 8 test team đạt sau cập nhật env. Lượt này kiểm tra discovery trong giao diện thật, không gửi prompt gọi model; fixture đã xóa. Chi tiết: [local-debug](local-debug.vi.md#skill-không-xuất-hiện-trong-skills).

Bằng chứng local, không phát cùng Git: `.local-run/team-clean-setup.log`, `team-clean-smoke.log`, `team-native-smoke.json`, `team-regression.log`, `team-lint.log`, `team-guide-check/results.json`.

## Bản vá Write thiếu content — 15/12/2026

- 194 test server trong 12 file đạt, gồm 13 ca mới kiểm tra JSON bị cắt, Write thiếu content, `finish_reason=length`, nhiều tool call, lời dẫn/reasoning trước tool, model dự phòng và lỗi hết lựa chọn. Test đặt schema-validation setting bằng 0 để chứng minh bảo vệ Anthropic luôn hoạt động.
- 8 test bộ cài/launcher đạt; server build và ESLint đạt; `git diff --check` đạt. Hướng dẫn macOS/Windows được tạo lại từ cùng generator.
- Đã build và khởi động lại gateway local dùng database/key hiện có. `freellm --check` báo gateway OK, routing ready, context 131072, output 8192.
- Smoke thật qua wrapper `freellm` và Claude Code 2.1.345: model Kilo/Nemotron tạo HTML bằng Write, sửa bằng Edit, đọc bằng Read; hoàn thành 4 lượt trong khoảng 12 giây. Kiểm tra trực tiếp file có HTML, CSS và nội dung đã sửa; không có lỗi tool hoặc từ chối quyền. File thử riêng trong `.local-run`, không sửa project MVP của người dùng.
- Bằng chứng local: `.local-run/tool-integrity-regression.log`, `tool-integrity-team.log`, `tool-integrity-build.log`, `tool-integrity-lint.log`, `tool-integrity-live-verified.json`.

Phạm vi: lỗi tham số thiếu/bị cắt được mô phỏng có kiểm soát; lượt smoke thật kiểm chứng Write/Edit/Read thành công, không ép provider thật tạo lỗi. Chưa kiểm tra bản vá trên Windows native. Không đảm bảo mọi model sẽ sinh mã đúng hoặc luôn còn quota; khi không có phản hồi tool hợp lệ, gateway phải trả lỗi thay vì gửi lệnh hỏng.

## Smoke test Windows trước khi phát rộng

1. Cài Git for Windows và Node 24; clone repo vào thư mục có dấu cách.
2. Chạy lệnh PowerShell trong README; xác nhận dashboard mở được.
3. Mở Terminal mới, chạy `freellm --check`; thêm key của mình và thử một câu trong `freellm`.
4. Thử Read/Write một file nhỏ ở project test, duyệt quyền như bình thường.
5. Chạy lại bộ cài: tài khoản/key không mất, không sinh gateway thứ hai.

Workflow CI kiểm tra bộ cài/build, cấu hình và auto-start, nhưng bỏ qua cài Claude và ghi PATH vào tài khoản runner. Vì vậy CI đạt vẫn không thay thế hoàn toàn lượt thử tương tác này.
