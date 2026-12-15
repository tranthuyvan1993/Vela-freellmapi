# Ghi chú thử nghiệm

Bản hiện tại: [README](../README.md), [quy trình chung](standard-workflow.vi.md).

Giữ các điều chỉnh đã thử: phân biệt mạng/tool/quota, context phù hợp, profile riêng, output 4096 và Write/Edit từng phần.

Tùy chọn context nâng cao để thử riêng:

- `DISABLE_AUTO_COMPACT=1`: chủ động dùng /compact.
- `DISABLE_COMPACT=1`: tắt cả nén tự động/thủ công; tự chia phiên trước khi đầy.
- Lưu docs/handoff.md, mở phiên mới khi chuyển công việc.

Launcher giữ các biến tắt nén do người dùng đặt; tắt nén không tăng quota hay khả năng model. Hai biến giới hạn context được launcher đặt theo catalog.

Xem metadata/request log để xác định provider; không dựa vào model tự giới thiệu. Giao diện Claude Code không đồng nghĩa đang dùng model Claude của Anthropic.
