# 4. Database

PostgreSQL trên Neon, truy cập bằng Drizzle qua driver `neon-http`.

## Bảng `users`

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | `serial` | Khoá chính |
| `email` | `text` | Not null, unique |
| `name` | `text` | Not null |
| `created_at` | `timestamptz` | Not null, mặc định `now()` |

Giới hạn 100 ký tự của `name` chỉ được kiểm tra ở API, database không ràng buộc.

## Quy trình đổi schema

1. Sửa `src/db/schema.ts`.
2. `npm run db:generate`.
3. Đọc lại SQL trong `src/db/migrations/`.
4. `npm run db:migrate` trên nhánh Neon dùng để phát triển.
5. Commit schema, SQL và thư mục `meta/` cùng nhau.

`drizzle.config.ts` gọi `process.loadEnvFile()`, nên cần có file `.env`. Theo tài liệu Drizzle, lịch sử migration của PostgreSQL mặc định nằm ở bảng `__drizzle_migrations` trong schema `drizzle`.

**CI/CD không tự chạy migration.** Phải chạy cho đúng môi trường trước khi phát hành code phụ thuộc vào nó.

## Transaction

Driver HTTP phù hợp cho truy vấn đơn. Neon hỗ trợ transaction **không tương tác** qua `sql.transaction()`. Transaction tương tác (đọc, rẽ nhánh, rồi ghi) cần driver WebSocket, tức `drizzle-orm/neon-serverless`.

Cần cân nhắc điều này trước khi làm nghiệp vụ như giữ chỗ hoặc thanh toán.

## Nhánh Neon (`neon.ts`)

- Nhánh mặc định: dùng cấu hình của project.
- Nhánh mới: tự hết hạn sau 7 ngày.
- Nhánh đã tồn tại: không thay đổi.
- `auth: false`.
