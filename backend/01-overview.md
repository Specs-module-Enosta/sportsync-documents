# 1. Tổng quan

SportSync backend là một HTTP API viết bằng TypeScript. Một ứng dụng Hono duy nhất chạy được trên cả Cloudflare Workers và Node.js.

## Hiện trạng

| Đã có | Chưa có trong code |
|---|---|
| Health check, kiểm tra kết nối database | Xác thực và phân quyền |
| Tạo user, lấy user theo id | Sửa, xoá, liệt kê user |
| CORS một origin | Nghiệp vụ khác ngoài user |
| Migration, CI, Docker image | Rate limit, log có cấu trúc |

## Tech stack

Phiên bản lấy từ bản cài theo `package-lock.json`.

| Thành phần | Phiên bản | Vai trò |
|---|---|---|
| Node.js | >= 24 | Runtime cho local và Docker |
| TypeScript | 5.9.3 | Ngôn ngữ, module `NodeNext` |
| Hono | 5.0.4 | Web framework |
| @hono/node-server | 2.1.13 | Chạy Hono trên Node |
| Zod | 4.6.7 | Validate input |
| Drizzle ORM | 0.45.4 | Truy vấn database |
| Drizzle Kit | 0.31.11 | Sinh và chạy migration |
| @neondatabase/serverless | 1.2.2 | Kết nối Postgres qua HTTP |
| Wrangler | 4.176.1 | Công cụ Cloudflare Workers |
| @neon/config | 1.18.2 | Cấu hình nhánh Neon (`neon.ts`) |

## Lưu ý về phiên bản

**Hono 5** phát hành ngày 08/12/2026 và có breaking changes so với Hono 4. Nhiều ví dụ trên mạng và trợ lý AI vẫn theo Hono 4. Những điểm liên quan đến dự án:

- Chỉ còn ESM.
- `c.req.json()` trả về `unknown`, nên phải validate hoặc khai báo kiểu.
- Adapter như `hono/cloudflare-workers` chuyển sang gói `@hono/*`. Dự án hiện không import adapter nào kiểu này.

**Drizzle:** tài liệu trên web có thể hướng dẫn cài bản `@rc`. Dự án đang dùng 0.45.x, nên kiểm tra cú pháp theo đúng phiên bản.
