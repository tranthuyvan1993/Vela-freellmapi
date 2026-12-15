# FreeLLMAPI cho team

Một repo cho **macOS và Windows**. Cài một lần, sau đó gõ `freellm` để dùng Claude Code qua gateway local. Mỗi người dùng tài khoản/key riêng.

## 1. Chuẩn bị

Cài [Git](https://git-scm.com/downloads) và [Node.js 24 kèm npm](https://nodejs.org/en/download). Windows 10/11 64-bit cần **Git for Windows** có Git Bash. Mở Terminal mới sau khi cài.

Bộ cài sẽ chuẩn bị Claude Code bằng installer chính thức nếu chưa có. Không cần Python hoặc Docker cho gateway.

## 2. Clone và cài

Thay `URL_REPO_TEAM` bằng URL repo được chia sẻ:

```sh
git clone URL_REPO_TEAM freellmapi
cd freellmapi
```

**macOS — Terminal:**

```sh
bash setup-macos.command
```

**Windows — PowerShell:**

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-windows.ps1
```

Bộ cài cài dependencies, build, tạo cấu hình riêng, cài lệnh `freellm` và mở dashboard. Chạy lại giữ dữ liệu/key hiện có. ExecutionPolicy chỉ áp dụng cho tiến trình cài, không đổi policy toàn máy.

## 3. Thêm key một lần

Tại [dashboard local](http://127.0.0.1:3001), tạo tài khoản. Vào **Keys → Add key → Groq**, nhập key từ [Groq Console](https://console.groq.com/keys). Thử một câu ngắn trong Playground.

## 4. Dùng hằng ngày

Mở **Terminal mới**:

```sh
freellm
```

Dán code hoặc chỉ rõ đường dẫn project. Trong phiên, `/cd <path>` chuyển project, `/exit` thoát. Gateway tự bật khi cần và chạy nền sau khi thoát Claude Code.

Thêm key: `freellm --dashboard`. Kiểm tra kết nối: `freellm --check`. Không cần launcher riêng theo Python/HTML.

## Hướng dẫn và bài thử

- HTML offline: [macOS](docs/guide-macos.html) · [Windows](docs/guide-windows.html).
- [Bài Python](examples/prime/README.md) — tùy chọn, cần Python 3.
- [Xử lý lỗi](docs/local-debug.vi.md) · [Chia sẻ repo](docs/share.vi.md) · [Kiểm chứng](docs/validation.vi.md).

Mặc định auto, manual, context tối đa 131072 và output 8192 token. Gateway kiểm tra tham số công cụ trước khi chuyển cho Claude Code. Quota phụ thuộc provider; không cam kết miễn phí vô hạn. `freellm` là tiện ích của bản team.

Dựa trên [tashfeenahmed/freellmapi](https://github.com/tashfeenahmed/freellmapi), giữ [MIT License](LICENSE) và [README gốc](README.upstream.md). Windows cần CI/smoke test native trước khi coi là đã kiểm chứng đầy đủ.
