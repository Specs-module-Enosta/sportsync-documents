# 5. Phát triển

## Cài đặt

Cần Node.js 24 trở lên và một nhánh Neon dành cho phát triển (không dùng production).

```sh
npm ci
cp .env.example .env   # điền giá trị thật, không commit
npm run db:migrate
npm run dev:node
```

## Biến môi trường

| Tên | Bắt buộc | Ghi chú |
|---|---|---|
| `DATABASE_URL` | Cho `/users` và `/health/ready` | Secret |
| `CORS_ALLOWED_ORIGIN` | Cho client trình duyệt khác origin | Một origin |
| `PORT` | Không | Mặc định 3000; Worker bỏ qua |

## Lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm run dev:node` | Chạy từ source, tự reload, nạp `.env` |
| `npm run dev` | Build một lần rồi chạy `dist/`; không biên dịch lại khi sửa `.ts` |
| `npm run lint` | Kiểm tra kiểu (`tsc --noEmit`) |
| `npm test` | Build rồi chạy test |
| `npm run build` | Biên dịch sang `dist/` |
| `npm start` | Chạy bản đã build |

## Chạy Worker local

Điền `DATABASE_URL` vào `.dev.vars.staging`, sau đó:

```sh
npm run build          # wrangler dùng dist/worker.js
npx wrangler dev --env staging
```

## Test

Test dùng `node:test`, không cần database. Phần được kiểm tra: health, 404, CORS, thiếu cấu hình database, input không hợp lệ.

```sh
npm run build && node --test --test-name-pattern="CORS" test/app.test.mjs
```

Tại commit `28dd9c2`: lint không lỗi, 9/9 test pass (kiểm tra trên Node 22, thấp hơn yêu cầu của repo).

## Thêm module mới

1. Tạo `src/modules/<tên>/` gồm `routes`, `service`, `repository`, `schema`.
2. Thêm bảng vào `src/db/schema.ts` và sinh migration.
3. Gắn route trong `src/app.ts`: `app.route("/<tên>", <tên>Routes)`.
4. Viết test cho trường hợp thành công và lỗi.
5. Cập nhật tài liệu API và database.

## Quy ước Git

- Nhánh phát triển: `develop`. Nhánh production: `main`.
- Tên nhánh: `<type>/<scope>-<mô-tả-ngắn>`.
- Commit: `<type>(<scope>): <mô tả dạng mệnh lệnh>`.
