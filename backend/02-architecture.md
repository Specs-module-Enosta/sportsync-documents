# 2. Kiến trúc backend

> **Trạng thái:** quy định đề xuất, có hiệu lực khi team thống nhất.
> Cây thư mục dựa trên ảnh chụp workspace đang phát triển (chưa push). Nội dung các file mới **chưa được đọc**. Phần code đã đối chiếu là `develop` @ `28dd9c2`.

## 2.1 Nguyên tắc

1. **Chia theo nghiệp vụ, rồi mới chia theo lớp.** Code đặt trong `modules/<nghiệp vụ>/`.
2. **Không có controller.** `*.routes.ts` đảm nhận vai trò HTTP, handler viết ngay sau khai báo path. Đây cũng là [khuyến nghị của Hono](https://hono.dev/docs/guides/best-practices): controller tách rời làm mất suy luận kiểu của path param.
3. **Phụ thuộc một chiều:** routes → service → repository → database.
4. **Một app cho mọi runtime.** Route và middleware gắn ở `app.ts`, không gắn riêng ở `worker.ts` hay `server.ts`.

## 2.2 Cây thư mục

```
src/
├── app.ts                 # Lắp ráp: middleware, app.route(), lỗi
├── worker.ts  server.ts   # Entry theo runtime
├── types.ts               # AppEnv
├── middlewares/           # auth, require-role, cors, error-handler
├── modules/
│   ├── auth/  users/  sports/  venues/  bookings/  matches/
│   └── reviews/  reputation/  wallets/  notifications/
├── jobs/                  # Việc chạy nền, theo lịch
├── shared/                # Tiện ích không thuộc nghiệp vụ nào
└── db/
    ├── client.ts
    ├── schema/  migrations/  seeds/
```

Trong mỗi module:

```
modules/bookings/
├── bookings.routes.ts
├── bookings.service.ts
├── bookings.repository.ts
└── bookings.schema.ts      # Zod cho input (khác db/schema)
```

## 2.3 Code này đặt ở đâu?

| Cần viết | Đặt ở |
|---|---|
| Endpoint mới | `<module>.routes.ts` |
| Validate body, query, param | `<module>.schema.ts` |
| Quy tắc nghiệp vụ, kiểm tra quyền sở hữu dữ liệu | `<module>.service.ts` |
| Câu truy vấn | `<module>.repository.ts` |
| Bảng, cột, index | `db/schema/` |
| Xác thực, kiểm tra role, CORS, xử lý lỗi | `middlewares/` |
| Việc chạy theo lịch | `jobs/`, gọi vào service |
| Hàm thuần dùng bởi từ 2 module | `shared/` |
| Dữ liệu mẫu | `db/seeds/` |

## 2.4 Trách nhiệm và giới hạn

| Thành phần | Được | Không được |
|---|---|---|
| routes | Đọc request, validate, gọi service, trả response, gắn middleware | Chứa quy tắc nghiệp vụ, truy vấn database |
| service | Quy tắc nghiệp vụ, ném `HTTPException`, gọi service khác | Nhận `Context` của Hono |
| repository | Drizzle, SQL | Biết HTTP, gọi service |
| schema (module) | Zod và kiểu suy ra | Truy vấn |
| middlewares | Việc cắt ngang nhiều route | Nghiệp vụ của một module |
| shared | Hàm, kiểu dùng chung | Import từ `modules/` |

Routes được gọi `createDb()` để tạo client rồi truyền vào service, như module `users` hiện tại.

## 2.5 Ví dụ

Sai: tách controller.

```
src/controllers/booking.controller.ts
src/services/booking.service.ts
```

Đúng:

```ts
// modules/bookings/bookings.routes.ts
bookingsRoutes.post("/", async (c) => {
  const body = createBookingSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "Validation failed" }, 400);
  return c.json(await createBooking(dbFrom(c.env.DATABASE_URL), body.data), 201);
});
```

Đoạn trên là minh hoạ, không phải code có sẵn.

## 2.6 Giao tiếp giữa các module

- Module A cần dữ liệu của B thì gọi **service** của B, không gọi repository của B.
- Không phụ thuộc vòng. Nếu A và B cần nhau, đưa luồng điều phối về module sở hữu use case (ví dụ `bookings` gọi `wallets`, không có chiều ngược lại).
- `reputation` và `reviews`, `auth` và `users`: team cần chốt ranh giới và ghi vào bảng dưới.

| Module | Sở hữu (đề xuất, suy từ tên) |
|---|---|
| auth | Đăng nhập, token |
| users | Hồ sơ người dùng |
| sports | Danh mục môn thể thao |
| venues | Sân, địa điểm |
| bookings | Đặt sân |
| matches | Trận đấu, ghép người chơi |
| reviews | Đánh giá |
| reputation | Điểm uy tín |
| wallets | Số dư, giao dịch |
| notifications | Thông báo |

## 2.7 Khi module lớn lên

Tách khi một file khó đọc (gợi ý: trên khoảng 300 dòng). Tách **bên trong module**, theo use case:

```
modules/bookings/
├── bookings.routes.ts
├── create-booking.service.ts
├── cancel-booking.service.ts
├── bookings.repository.ts
└── bookings.schema.ts
```

Giữ hậu tố `.routes`, `.service`, `.repository`, `.schema` để test kiến trúc nhận ra lớp. Không tạo trước thư mục hay interface chưa có nhu cầu.

## 2.8 Điểm cần quyết định sớm

- **Tính toàn vẹn của booking và wallet.** `neon-http` không có transaction tương tác. Cần chọn giữa truy vấn gộp không tương tác hoặc chuyển sang `neon-serverless`.
- **Jobs trên hai runtime.** Cloudflare kích hoạt bằng Cron Trigger qua handler `scheduled` ở `worker.ts`; Node cần cơ chế riêng. Logic nằm ở service để cả hai dùng chung.

Khi chốt, ghi lại lý do trong tài liệu này.

## 2.9 Cách giữ kiến trúc

1. Chép [`tools/architecture.test.mjs`](tools/architecture.test.mjs) vào `test/` của repo backend. CI đang chạy `npm test` nên vi phạm sẽ làm CI fail.
2. Thêm vào `AGENTS.md`: "Đọc tài liệu kiến trúc trước khi tạo file. Không tạo controller. Code nghiệp vụ nằm trong `src/modules/<module>/`."
3. Checklist khi review PR:
   - File mới nằm đúng chỗ theo mục 2.3?
   - Routes có chứa nghiệp vụ không?
   - Có gọi repository của module khác không?
   - Có cập nhật tài liệu không?

Test bắt được lỗi đặt file và import sai chiều. Nó **không** phát hiện nghiệp vụ viết lẫn trong routes, việc đó cần review.

## 2.10 Câu hỏi thường gặp

### Vì sao không tạo controller mà viết trong routes?

Vì `*.routes.ts` đã làm đúng việc của controller: nhận request, validate, gọi service, trả response. Thêm một file controller là chia một việc ra hai nơi.

Có hai lý do cụ thể:

- **Kiểu dữ liệu.** Khi handler viết ngay sau path, TypeScript suy ra được path param (ví dụ `id` trong `/:id`). Tách handler thành hàm nhận `Context` chung thì mất suy luận này. [Tài liệu Hono](https://hono.dev/docs/guides/best-practices) nêu chính lý do này.
- **Dễ lần theo.** Mở một file là thấy path, middleware, validate và lời gọi service.

Hono không cấm tách handler. Nếu thật sự cần, Hono có `createFactory()` để giữ kiểu. Dự án chọn không tách để cả team làm một cách.

### Vậy viết nghiệp vụ ở đâu?

Ở `*.service.ts`. "Viết theo routes" chỉ áp dụng cho phần HTTP. Nếu handler bắt đầu có điều kiện nghiệp vụ (còn chỗ không, đủ số dư không, có được huỷ không), chuyển phần đó sang service.

### File routes quá dài thì sao?

Trước hết kiểm tra có nghiệp vụ lẫn vào không. Nếu vẫn dài, tách thành các Hono instance nhỏ trong cùng module rồi gắn bằng `route()`, ví dụ `venue-courts.routes.ts`.

### Vì sao cần service khi nó chỉ gọi repository?

Để quy tắc mới có chỗ đặt, và để jobs hoặc module khác dùng được mà không đi qua HTTP. Cái giá là vài hàm ngắn ban đầu. Dự án chấp nhận để giữ cấu trúc đồng nhất.

### Drizzle đã có kiểu, sao còn cần repository?

Để câu truy vấn của một bảng nằm một chỗ. Khi đổi schema, biết ngay cần sửa đâu. Đây là lựa chọn của dự án, không phải yêu cầu của Drizzle hay Hono.

### Vì sao chia theo module, không chia `controllers/`, `services/`, `repositories/`?

Một tính năng thường sửa cả ba lớp. Chia theo module thì các file đó nằm cạnh nhau, và hai người làm hai nghiệp vụ ít đụng nhau.

### Vì sao không gọi repository của module khác cho nhanh?

Gọi thẳng sẽ bỏ qua quy tắc trong service. Ví dụ, ghi trực tiếp vào bảng ví có thể bỏ qua bước kiểm tra số dư.

### Có cần interface hoặc dependency injection không?

Chưa. Hàm nhận `db` làm tham số là đủ. Xem lại khi có nhu cầu thật, ví dụ nhiều cách triển khai thanh toán.

### Một hàm nên vào `shared/` khi nào?

Khi ít nhất hai module dùng và nó không chứa quy tắc nghiệp vụ. Nếu nó thuộc về một nghiệp vụ, để ở module đó và cho module kia gọi service.

### Muốn làm khác quy định thì sao?

Nêu trong PR: vấn đề gì, vì sao cấu trúc hiện tại không đáp ứng. Team đồng ý thì sửa tài liệu và test cùng PR đó.
