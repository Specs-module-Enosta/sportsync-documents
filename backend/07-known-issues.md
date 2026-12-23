# 7. Vấn đề đã biết

Trạng thái tại `28dd9c2`.

| Mức | Vấn đề | Đề xuất |
|---|---|---|
| Cao | `/users` không có xác thực; id tuần tự cho phép duyệt lấy email | Thêm xác thực, phân quyền trước khi dùng dữ liệu thật |
| Trung bình | Email phân biệt hoa thường | Chuẩn hoá chữ thường, xử lý dữ liệu trùng sẵn có |
| Trung bình | `id` chấp nhận `1e3`, `0x10`, số vượt giới hạn `integer` (nhiều khả năng gây 500, chưa thử với database) | Chỉ nhận chuỗi chữ số, giới hạn giá trị tối đa |
| Trung bình | Publish image không chờ test | Gộp vào CI hoặc dùng `needs` |
| Trung bình | Chưa có test cho luồng có database | Test với nhánh Neon riêng hoặc mock repository |
| Thấp | `AGENTS.md` mô tả sai `app.ts` và Dockerfile | Cập nhật theo code |
| Thấp | `.wrangler/` bị commit | `git rm -r --cached .wrangler` |
| Thấp | `npm audit`: 4 lỗ hổng moderate từ `esbuild` qua `drizzle-kit` | Theo dõi; không dùng `--force` vì sẽ hạ phiên bản |
| Thấp | Agent/skill trỏ tới file `D:\Sportsync\AGENT_STANDARD.md` ngoài repo | Đưa file vào repo tài liệu |
