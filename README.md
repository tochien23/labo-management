# 🦷 Hệ thống Quản lý Labo Nha khoa

Ứng dụng quản lý toàn diện cho labo nha khoa: đơn hàng, quy trình sản xuất, kho nguyên vật liệu và báo cáo.

## Yêu cầu hệ thống

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **Docker Desktop** (để chạy PostgreSQL, Redis, MinIO)

## Khởi động nhanh

### 1. Chuẩn bị môi trường
```bash
cp .env.example .env
# Chỉnh sửa .env nếu cần
```

### 2. Khởi động services (Database, Cache, Storage)
```bash
cd docker
docker compose up -d
```

### 3. Cài đặt dependencies
```bash
npm install
```

### 4. Chạy migrations & seed data
```bash
npm run migration:run --workspace=apps/api
npm run seed --workspace=apps/api
```

### 5. Khởi động ứng dụng
```bash
npm run dev
```

- **Frontend**: http://localhost:3000
- **API**: http://localhost:3001
- **API Docs (Swagger)**: http://localhost:3001/api-docs
- **MinIO Console**: http://localhost:9001

## Cấu trúc dự án

| Thư mục | Mô tả |
|---------|-------|
| `apps/api` | NestJS backend (REST API + WebSocket) |
| `apps/web` | Next.js 14 frontend |
| `packages/shared` | Types và constants dùng chung |
| `docker/` | Docker Compose configs |
| `scripts/` | Seed data và utilities |

## Tech Stack

| Lớp | Công nghệ |
|-----|-----------|
| Frontend | Next.js 14, TailwindCSS, shadcn/ui, React Query |
| Backend | NestJS, TypeScript, TypeORM |
| Database | PostgreSQL 16 |
| Cache/Queue | Redis 7, BullMQ |
| File Storage | MinIO |
| Auth | JWT (Access + Refresh tokens) |
| Realtime | Socket.IO |

## Tài khoản mặc định (seed)

| Vai trò | Email | Mật khẩu |
|---------|-------|----------|
| Quản lý | manager@labo.vn | Manager@123 |
| Kỹ thuật viên | tech1@labo.vn | Tech@123 |
| Lễ tân | receptionist@labo.vn | Recept@123 |

> ⚠️ **Lưu ý**: Đây là môi trường phát triển. Không dùng dữ liệu thật.
