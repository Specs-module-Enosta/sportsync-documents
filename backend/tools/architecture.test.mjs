// Chép vào test/ của repo backend. `npm test` sẽ tự chạy.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { test } from "node:test";

const src = resolve("src");
const entries = readdirSync(src, { recursive: true, withFileTypes: true }).map((e) => ({
  isDir: e.isDirectory(),
  path: relative(src, resolve(e.parentPath, e.name)).split(sep).join("/"),
}));
const files = entries.filter((e) => !e.isDir && e.path.endsWith(".ts")).map((e) => e.path);

// Đường dẫn được import: nội bộ thì quy về tương đối với src/, gói ngoài giữ nguyên
function importsOf(file) {
  const code = readFileSync(resolve(src, file), "utf8");
  const found = code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g);
  return [...found].map(([, spec]) =>
    spec.startsWith(".")
      ? relative(src, resolve(src, dirname(file), spec)).split(sep).join("/")
      : spec,
  );
}

const moduleOf = (path) => path.match(/^modules\/([^/]+)\//)?.[1];
const layerOf = (path) => path.match(/\.(routes|service|repository|schema)(\.(ts|js))?$/)?.[1];

function violations(check) {
  return files.flatMap((file) =>
    importsOf(file).filter((target) => check(file, target)).map((target) => `${file} -> ${target}`),
  );
}

test("không có thư mục hoặc file kiểu controller, service, repository chung", () => {
  const bad = entries.filter(
    (e) =>
      /(^|\/)controllers?(\/|$)|\.controller\.ts$/.test(e.path) ||
      (e.isDir && /^(services|repositories|routes)$/.test(e.path)),
  );
  assert.deepEqual(bad.map((e) => e.path), []);
});

test("routes không truy cập repository, bảng hoặc drizzle", () => {
  assert.deepEqual(
    violations(
      (f, t) =>
        layerOf(f) === "routes" &&
        (layerOf(t) === "repository" || t.startsWith("db/schema") || t.startsWith("drizzle-orm")),
    ),
    [],
  );
});

test("service và repository không phụ thuộc routes", () => {
  assert.deepEqual(
    violations((f, t) => ["service", "repository"].includes(layerOf(f)) && layerOf(t) === "routes"),
    [],
  );
});

test("repository không biết về HTTP hoặc service", () => {
  assert.deepEqual(
    violations(
      (f, t) =>
        layerOf(f) === "repository" &&
        (t === "hono" || t.startsWith("hono/") || layerOf(t) === "service"),
    ),
    [],
  );
});

test("module không gọi thẳng repository của module khác", () => {
  assert.deepEqual(
    violations(
      (f, t) =>
        moduleOf(f) && layerOf(t) === "repository" && moduleOf(t) && moduleOf(t) !== moduleOf(f),
    ),
    [],
  );
});

test("shared, middlewares và db không import từ modules", () => {
  assert.ok(existsSync(src));
  assert.deepEqual(
    violations((f, t) => /^(shared|middlewares|db)\//.test(f) && t.startsWith("modules/")),
    [],
  );
});
