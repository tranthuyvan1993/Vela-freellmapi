# Đưa repo lên tài khoản của bạn

Repository ở nhánh `team-starter`; hai bộ cài chung mã nguồn. Giữ LICENSE và nguồn upstream.

1. Tạo repo GitHub **trống**, không thêm README/license tự động.
2. Trong thư mục freellmapi, thay URL bằng repo thật:

```sh
git remote add origin URL_REPO_CUA_BAN
git push -u origin team-starter:main
```

Remote `upstream` trỏ về tác giả gốc. Chưa có origin cho tài khoản của bạn; công việc này không push lên mạng.

Các workflow publish Docker/npm/desktop của upstream được chuyển vào `docs/upstream-workflows` để tham khảo. Bản team chỉ chạy kiểm tra, không tự xuất bản release khi bạn push.

3. Gửi link repo và hai HTML `docs/guide-macos.html`, `docs/guide-windows.html`. HTML có ô nhập URL repo để tạo lệnh clone. Repo private cần cấp quyền người nhận.

.env, database, .freellm, .local-run và node_modules đã bị loại khỏi Git. Không dùng git add -f cho các mục này. Mỗi người thêm key riêng.

Trước khi phát Windows rộng cho team, chạy workflow **Team installers** hoặc thử trên Windows thật theo [validation](validation.vi.md).
