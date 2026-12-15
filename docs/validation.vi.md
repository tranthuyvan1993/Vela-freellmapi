# Kiểm chứng bộ cài team

Cập nhật 15/12/2026. Kết quả cuối cùng được bổ sung sau lượt kiểm tra bản clone sạch.

- macOS Apple Silicon, Node 24: bộ cài đã build server/CLI/dashboard, đăng ký lệnh và kết nối gateway hiện có; `.env` được giữ nguyên.
- Kiểm thử Node của bộ cài/launcher: 8 test đạt (idempotency, key riêng, env, context, quoting và gateway sai key).
- Windows: có bộ cài PowerShell, launcher CMD và workflow `Team installers` cho runner Windows. Chưa chạy Windows native trong buổi làm việc trên Mac.
- Setup/CI không gọi inference, không tạo account provider và không cần key dùng chung.

## Smoke test Windows trước khi phát rộng

1. Cài Git for Windows và Node 24; clone repo vào thư mục có dấu cách.
2. Chạy lệnh PowerShell trong README; xác nhận dashboard mở được.
3. Mở Terminal mới, chạy `freellm --check`; thêm key của mình và thử một câu trong `freellm`.
4. Thử Read/Write một file nhỏ ở project test, duyệt quyền như bình thường.
5. Chạy lại bộ cài: tài khoản/key không mất, không sinh gateway thứ hai.

Workflow CI kiểm tra bộ cài/build, cấu hình và auto-start, nhưng bỏ qua cài Claude và ghi PATH vào tài khoản runner. Vì vậy CI đạt vẫn không thay thế hoàn toàn lượt thử tương tác này.
