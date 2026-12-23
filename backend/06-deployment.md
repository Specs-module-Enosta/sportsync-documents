# 6. Triển khai

```mermaid
flowchart LR
  P[Push develop / main] --> CI[CI: lint, test, build, dry-run]
  CI --> T[Báo Sportsync-deploy]
  T --> CF[Cloudflare Workers]
  P --> G[Build và đẩy image lên GHCR]
```

## Môi trường

| Nhánh | Worker | GitHub Environment (ở repo deploy) |
|---|---|---|
| `develop` | `sportsync-backend-staging` | `Sportsync` |
| `main` | `sportsync-backend` | `production` |

Tại thời điểm lập, `main` chậm hơn `develop` 13 commit; API `users` chưa lên `main`.

## CI (`ci.yml`)

Chạy khi push hoặc PR vào `develop`/`main`, và khi kích hoạt tay. Khi push, CI báo cho `Sportsync-deploy` nếu có `SPORTSYNC_DEPLOY_REPO_TOKEN`; nếu không, repo deploy tự kiểm tra mỗi 15 phút. Việc deploy thật nằm ở repo đó và **chưa được tài liệu này kiểm chứng**.

## Docker image (`publish-docker-image.yml`)

Đẩy `ghcr.io/specs-module-enosta/sportsync-backend:sha-<7 ký tự>`. Workflow này không chờ CI.

```sh
docker build -t sportsync-backend .
docker run --rm -p 3000:3000 --env-file .env sportsync-backend
```

Image production dùng `node:24-alpine`, build nhiều tầng, chỉ cài dependency production, chạy bằng user `node`, healthcheck `/health`.

`Dockerfile.dev` chạy `tsx watch`, dùng cùng `compose.yaml` của repo frontend.

## Secret trên Cloudflare

Trong Wrangler, `vars` và secret không được kế thừa giữa các environment, nên phải khai báo riêng cho staging và production. Không đặt `DATABASE_URL` trong `vars`; dùng secret.
