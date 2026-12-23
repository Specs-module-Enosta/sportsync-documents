# 3. API

Địa chỉ Node local: `http://localhost:3000`. Chưa endpoint nào yêu cầu xác thực.

| Method | Path | Thành công | Lỗi |
|---|---|---|---|
| GET | `/health` | 200 | |
| GET | `/health/ready` | 200 | 503 |
| POST | `/users` | 201 | 400, 409, 503, 500 |
| GET | `/users/:id` | 200 | 400, 404, 503, 500 |

## Health

```json
{ "status": "ok", "service": "sportsync-backend" }
```

`/health/ready` chạy `SELECT 1`:

| Tình huống | Status | Body |
|---|---|---|
| Kết nối được | 200 | `{"status":"ok","database":"connected"}` |
| Thiếu `DATABASE_URL` | 503 | `{"status":"unavailable","database":"not_configured"}` |
| Không kết nối được | 503 | `{"status":"unavailable","database":"unreachable"}` |

## POST /users

| Trường | Ràng buộc |
|---|---|
| `email` | Bắt buộc, đúng định dạng (`z.email()`), không trùng |
| `name` | Bắt buộc, được trim, 1–100 ký tự |

```sh
curl -i -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"email":"an@example.com","name":"An"}'
```

Response 201 (ví dụ minh hoạ):

```json
{ "id": 1, "email": "an@example.com", "name": "An", "createdAt": "2026-12-23T08:00:00.000Z" }
```

## GET /users/:id

`id` được ép sang số (`z.coerce.number().int().positive()`). Xem hạn chế ở [vấn đề đã biết](07-known-issues.md).

## Định dạng lỗi

Lỗi của API có dạng `{ "error": "..." }` (riêng `/health/ready` dùng dạng ở trên).

| Status | `error` |
|---|---|
| 400 | `Validation failed`, `Invalid id` |
| 403 | `Origin not allowed` |
| 404 | `User not found`, `Not found` |
| 409 | `Email already exists` |
| 500 | `Internal server error` |
| 503 | `Database not configured` |

Đã cấu hình `DATABASE_URL` nhưng database không truy cập được thì `/users` trả **500**, không phải 503.

## CORS

- Chỉ cho phép một origin, khớp chính xác với `CORS_ALLOWED_ORIGIN`.
- `OPTIONS` từ origin được phép trả 204; còn lại (kể cả không có `Origin`) trả 403.
- Header cho phép: `Content-Type`, `Authorization`. Method: `GET, POST, OPTIONS`.
- `Access-Control-Max-Age: 86400`, luôn thêm `Vary: Origin`.
- Thêm route `PUT`, `PATCH`, `DELETE` thì phải cập nhật danh sách method.
- CORS chỉ ràng buộc trình duyệt, không thay thế xác thực.
