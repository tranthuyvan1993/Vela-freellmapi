# Một cách dùng cho mọi project

Cài theo [README](../README.md), mở Terminal mới và gõ `freellm`.

Dán code hoặc nhắn: “Project là /đường-dẫn-thật. Đọc README rồi giúp tôi …”. Trong phiên dùng `/cd <path>` để chuyển thư mục, `/add-dir <path>` thêm tài liệu, `/exit` thoát.

- Gateway tự bật khi chưa chạy. Dashboard: `freellm --dashboard`.
- Kiểm tra không gọi model: `freellm --check`.
- Một lệnh cho macOS/Windows; không cần launcher riêng Python/Web/Auto/Groq.
- Mặc định auto, manual, Read/Edit/Write/Bash/Skill và profile riêng. Safe mode đã tắt để nạp skill. Duyệt thao tác phù hợp khi Claude hỏi quyền.
- Context tối đa 131072 theo catalog, output 8192. Write khung ngắn rồi Edit từng phần cho file dài.
- Gateway kiểm tra tham số tool cho mọi project; phản hồi thiếu tham số hoặc bị cắt sẽ thử model dự phòng. Lượt có tools có thể chờ lâu hơn trước khi hiện nội dung vì phải kiểm tra xong mới gửi. Sau cập nhật launcher, `/exit` rồi mở lại `freellm` để nhận mức output mới; `/clear` không cập nhật môi trường.
- Dùng `/skills` để xem skill đã nạp; `/ten-skill` để gọi. Chỉ rõ note/README cần đọc khi giao việc. Mở phiên mới sau khi cập nhật launcher.

Skill dùng chung cho các phiên FreeLL trên máy: `<repo-freellmapi>/.freellm/claude/skills/<ten-skill>/SKILL.md`. Đây là profile riêng, không phải `~/.claude/skills` mặc định. Skill chia sẻ theo project: `<project>/.claude/skills/<ten-skill>/SKILL.md`; nên `cd` vào project trước khi chạy `freellm`. Copy cả thư mục skill để giữ file tham chiếu. Launcher nạp settings nguồn `user,project` để nhận skill ở cả hai nơi, giữ `--strict-mcp-config` và quyền manual.

Đường dẫn ngoài thư mục có thể cần cấp quyền; prompt chỉ định project không tự cấp quyền.

Một repo `freellmapi` chứa mã nguồn, hai bộ cài và HTML. Bài Python ở `examples/prime`. Lịch sử và bài HTML cũ được lưu ở `.local-run/archive` trên máy tác giả, không phát cùng bản Git.
