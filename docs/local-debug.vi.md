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

Đối chiếu transcript ngày 15/12: bài HTML cũ có 4 lượt Write thiếu `content`, bài MVP mới có 2 lượt; các lượt đều ghi nhận output 4096. Claude Code báo `InputValidationError`, không phải lỗi quyền ghi file. Chưa có raw upstream để kết luận chính xác tầng nào làm mất `content`; việc chạm giới hạn output là bằng chứng liên quan, không đủ để quy hết lỗi cho model.

Cách xử lý trước chỉ là prompt Write khung ngắn rồi Edit, nên vẫn tái diễn. Lỗ hổng trong gateway: kiểm tra schema vốn tắt mặc định, JSON lỗi có thể bị bỏ hoặc đổi thành `{}`, và gửi lời dẫn quá sớm khiến không còn chuyển sang model khác được.

Bản sửa chung tại `server/src/lib/anthropic-tool-integrity.ts` và `server/src/routes/anthropic.ts`:
- Luôn kiểm tra JSON dạng object, tên tool, trường bắt buộc và schema khả dụng cho API Anthropic; không phụ thuộc cài đặt từng project/session.
- Nếu phản hồi có tool call bị cắt (`finish_reason=length`), thiếu tham số hoặc sai schema, từ chối cả lượt trước khi gửi tool. Không tự điền `content` rỗng hay bỏ riêng một lệnh lỗi.
- Giữ nội dung lượt có tools đến khi kiểm tra xong; vẫn gửi ping giữ kết nối. Thử model tiếp theo; hết lựa chọn thì báo lỗi tool rõ ràng thay vì quota 429. Nếu SSE đã mở, lỗi cuối được gửi trong sự kiện error.
- Launcher dùng output 8192, vẫn yêu cầu chia nhỏ Write/Edit. Đây là giảm nguy cơ cắt phản hồi, không tăng quota provider.

Sau cập nhật mã cần build và khởi động lại gateway đang dùng; sau đó `/exit` và mở `freellm` mới để nhận output 8192. Không cần sửa từng project, reset key/database hoặc cài lại skill. Các kiểm chứng được ghi trong [validation](validation.vi.md). Model vẫn có thể trả lời sai hoặc provider có thể hết quota; bản vá ngăn lỗi tham số này bị chuyển thành lệnh ghi file hỏng cho client.

## Autocompact is thrashing

Catalog auto từng báo context 9830, gây compact lặp dù file nhỏ. Launcher nay chọn khả năng hỗ trợ trong `max_context_window`, tối đa 131072; dừng nếu pool dưới 100000.

Hai biến đúng: `CLAUDE_CODE_MAX_CONTEXT_TOKENS` và `CLAUDE_CODE_AUTO_COMPACT_WINDOW`. Context lớn không tăng quota. Mở phiên mới để nhận thay đổi; `/clear` không cập nhật môi trường.

## Windows thiếu Bash hoặc script bị chặn

Cài Git for Windows, mở Terminal mới, chạy lại bộ cài. Nếu chính sách tổ chức chặn script dù ExecutionPolicy chỉ áp dụng cho tiến trình, dùng phương thức được quản trị viên cho phép.

## Skill không xuất hiện trong /skills

- Triệu chứng/tái hiện: mở `freellm` bản cũ thấy banner Safe mode; copy `SKILL.md` vẫn không nạp được. Chỉ bỏ safe mode thì skill trong project vẫn có thể vắng mặt.
- Kiểm tra: `rg -n 'safe-mode|setting-sources|--tools' scripts/freellm.mjs`; mở `/skills` trong một project thử có `.claude/skills/<ten>/SKILL.md`, đồng thời có một skill trong profile FreeLL.
- Nguyên nhân: launcher ép `--safe-mode`, chỉ bật công cụ Read/Edit/Write/Bash và chỉ nạp settings nguồn `user`. Trên Claude Code 2.1.345, nguồn `user` cũng loại skill của project khỏi danh sách.
- Sửa: bỏ cờ safe mode, đặt `CLAUDE_CODE_SAFE_MODE=0` để không kế thừa trạng thái debug từ shell, thêm `Skill` vào công cụ và system prompt, đổi nguồn thành `user,project`. Vẫn giữ gateway local, quyền manual và `--strict-mcp-config`.
- File: `scripts/freellm.mjs`, `scripts/team/core.mjs`; kiểm thử env trong `scripts/team/core.test.mjs`. Hai HTML được tạo lại từ `scripts/team/build-guides.mjs`.
- Kiểm chứng: menu `/skills` của Claude Code thật hiển thị cả skill user và project trong lượt thử; không có banner Safe mode; 8 test team đạt. Chỉ kiểm tra discovery, chưa gọi model thực thi skill. Skill/project thử đã xóa; bằng chứng local ở `.local-run/skills-discovery-check.json`.
- Áp dụng: `/exit` rồi chạy lại `freellm` để tạo phiên mới; không cần cài lại dependencies hoặc restart gateway. Chỉ `/clear` trong phiên cũ không cập nhật launcher. Skill dùng chung nằm tại `<repo>/.freellm/claude/skills`, skill của project ở `<project>/.claude/skills`.

## Dữ liệu và file liên quan

- Bộ cài: `setup-macos.command`, `setup-windows.ps1`, `scripts/setup-team.mjs`.
- Launcher: `scripts/freellm.mjs`, `scripts/team/core.mjs`.
- Dữ liệu riêng: `.env`, `server/data`, `.freellm`; không đưa vào Git.
- Giữ nguyên ENCRYPTION_KEY khi đã lưu provider key; sao lưu cùng database.
- Ghi chú gốc và bài web cũ đã được lưu local trước khi gom thư mục.
