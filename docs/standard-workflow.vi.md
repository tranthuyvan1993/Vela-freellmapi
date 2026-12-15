# Một cách dùng cho mọi project

Cài theo [README](../README.md), mở Terminal mới và gõ `freellm`.

Dán code hoặc nhắn: “Project là /đường-dẫn-thật. Đọc README rồi giúp tôi …”. Trong phiên dùng `/cd <path>` để chuyển thư mục, `/add-dir <path>` thêm tài liệu, `/exit` thoát.

- Gateway tự bật khi chưa chạy. Dashboard: `freellm --dashboard`.
- Kiểm tra không gọi model: `freellm --check`.
- Một lệnh cho macOS/Windows; không cần launcher riêng Python/Web/Auto/Groq.
- Mặc định auto, manual, Read/Edit/Write/Bash, profile riêng và safe mode. Duyệt thao tác phù hợp khi Claude hỏi quyền.
- Context tối đa 131072 theo catalog, output 4096. Write khung ngắn rồi Edit từng phần cho file dài.
- Safe mode tắt customizations; chỉ rõ note/README cần đọc. Mở phiên mới sau khi cập nhật launcher.

Đường dẫn ngoài thư mục có thể cần cấp quyền; prompt chỉ định project không tự cấp quyền.

Một repo `freellmapi` chứa mã nguồn, hai bộ cài và HTML. Bài Python ở `examples/prime`. Lịch sử và bài HTML cũ được lưu ở `.local-run/archive` trên máy tác giả, không phát cùng bản Git.
