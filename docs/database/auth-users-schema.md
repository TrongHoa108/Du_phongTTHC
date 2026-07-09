# Thiết kế CSDL MongoDB — Đăng nhập & Quản lý người dùng

> **Database:** `tthc_db` (MongoDB Atlas / MongoDB local)  
> **Giai đoạn:** Phase 1 — Auth + User Management  
> **Công nghệ:** MongoDB (NoSQL), Mongoose ODM

---

## 1. Tổng quan

Hệ thống PM_TTHC2 dùng mô hình **document-oriented**. Giai đoạn đầu tập trung vào 2 collection chính:

| Collection    | Mục đích                                      | Model code                          |
|---------------|-----------------------------------------------|-------------------------------------|
| `users`       | Tài khoản, phân quyền, phiên đăng nhập        | `server/src/modules/users/user.model.js` |
| `audit_logs`  | Nhật ký đăng nhập & thao tác quản trị user    | `server/src/modules/auditLogs/auditLog.model.js` |

**Vai trò (role)** và **quyền (permission)** được định nghĩa trong code (`server/src/config/roles.js`), không lưu collection riêng — giúp đơn giản hóa và đồng bộ với JWT.

**Refresh token** lưu **nhúng trong document `users`** (field `refreshToken`), không dùng collection `refresh_tokens` riêng.

---

## 2. Sơ đồ quan hệ (ERD)

```mermaid
erDiagram
    USERS ||--o{ AUDIT_LOGS : "thực hiện"

    USERS {
        ObjectId _id PK
        string email UK "unique, lowercase"
        string password "bcrypt hash, select:false"
        string fullName
        string studentId UK "sparse, chỉ sinh viên"
        string department
        string faculty
        string phone
        string avatar
        string role "enum 8 vai trò"
        array permissions "optional override"
        boolean isActive "default true"
        string refreshToken "select:false"
        date lastLoginAt
        date createdAt
        date updatedAt
    }

    AUDIT_LOGS {
        ObjectId _id PK
        ObjectId userId FK "ref users"
        string action
        string entityType
        ObjectId entityId
        object metadata
        string ipAddress
        string userAgent
        date createdAt
    }
```

---

## 3. Collection `users`

### 3.1. Mô tả

Lưu toàn bộ tài khoản: sinh viên, cán bộ, giảng viên, quản trị viên. Phục vụ:

- Đăng nhập email/mật khẩu
- Làm mới token (refresh)
- Admin CRUD danh sách người dùng
- Phân quyền theo `role`

### 3.2. Cấu trúc document

| Field           | Kiểu        | Bắt buộc | Mặc định   | Ghi chú |
|-----------------|-------------|----------|------------|---------|
| `_id`           | ObjectId    | auto     | —          | Khóa chính |
| `email`         | String      | ✅       | —          | Unique, lowercase, trim. Dùng làm username đăng nhập |
| `password`      | String      | ✅       | —          | Bcrypt (12 rounds). **Không** trả về API (`select: false`) |
| `fullName`      | String      | ✅       | —          | Họ tên hiển thị |
| `studentId`     | String      | —        | null       | Unique sparse. Bắt buộc nghiệp vụ với `role = student` |
| `department`    | String      | —        | null       | Phòng / bộ môn |
| `faculty`       | String      | —        | null       | Khoa |
| `phone`         | String      | —        | null       | Số điện thoại |
| `avatar`        | String      | —        | null       | URL ảnh đại diện |
| `role`          | String      | ✅       | `student`  | Enum — xem mục 3.3 |
| `permissions`   | [String]    | —        | `[]`       | Ghi đè quyền tùy chỉnh (hiếm dùng; mặc định lấy từ `ROLE_PERMISSIONS`) |
| `isActive`      | Boolean     | —        | `true`     | `false` = khóa tài khoản, không đăng nhập được |
| `refreshToken`  | String      | —        | null       | JWT refresh hiện tại. `select: false` |
| `lastLoginAt`   | Date        | —        | null       | Thời điểm đăng nhập gần nhất |
| `createdAt`     | Date        | auto     | —          | Mongoose timestamps |
| `updatedAt`     | Date        | auto     | —          | Mongoose timestamps |

### 3.3. Enum `role` (8 vai trò hệ thống)

| Giá trị DB            | Nhãn UI              | Ghi chú |
|-----------------------|----------------------|---------|
| `student`             | Sinh viên            | Có `studentId` |
| `academic_advisor`    | Cố vấn học tập       | |
| `faculty_assistant`   | Trợ lý khoa          | |
| `faculty_manager`     | Quản lý khoa         | |
| `student_affairs`     | Phòng CTSV           | |
| `principal`           | Ban Giám hiệu        | |
| `office_staff`        | Nhân viên văn phòng  | |
| `admin`               | Quản trị viên        | Toàn quyền, quản lý users |

### 3.4. Document mẫu

**Sinh viên:**

```json
{
  "_id": { "$oid": "665a1b2c3d4e5f6789012345" },
  "email": "sinhvien@tthc.edu.vn",
  "password": "$2a$12$...",
  "fullName": "Nguyễn Văn An",
  "studentId": "SV20260001",
  "faculty": "Khoa Công nghệ Thông tin",
  "role": "student",
  "permissions": [],
  "isActive": true,
  "lastLoginAt": { "$date": "2026-06-19T08:30:00.000Z" },
  "createdAt": { "$date": "2026-02-15T08:30:00.000Z" },
  "updatedAt": { "$date": "2026-06-19T08:30:00.000Z" }
}
```

**Quản trị viên:**

```json
{
  "_id": { "$oid": "665a1b2c3d4e5f6789012346" },
  "email": "admin@ctut.edu.vn",
  "password": "$2a$12$...",
  "fullName": "Quản trị viên Hệ thống",
  "department": "Phòng Quản trị hệ thống",
  "role": "admin",
  "permissions": [],
  "isActive": true,
  "lastLoginAt": { "$date": "2026-06-19T09:00:00.000Z" },
  "createdAt": { "$date": "2023-06-01T00:00:00.000Z" },
  "updatedAt": { "$date": "2026-06-19T09:00:00.000Z" }
}
```

### 3.5. Index

| Tên index              | Fields                          | Loại    | Phục vụ |
|------------------------|---------------------------------|---------|---------|
| `email_1`              | `{ email: 1 }`                  | Unique  | Đăng nhập, kiểm tra trùng email |
| `studentId_1`          | `{ studentId: 1 }`              | Unique sparse | Mã SV không trùng |
| `role_1`               | `{ role: 1 }`                   | Normal  | Lọc theo vai trò |
| `role_isActive_created`| `{ role: 1, isActive: 1, createdAt: -1 }` | Compound | Danh sách admin + phân trang |
| `isActive_createdAt`   | `{ isActive: 1, createdAt: -1 }`| Compound | Lọc trạng thái hoạt động |

> Tìm kiếm text (`fullName`, `email`, `department`...) hiện dùng `$regex` — đủ cho quy mô < 10k users. Giai đoạn sau có thể thêm Atlas Search.

### 3.6. Ràng buộc nghiệp vụ

1. `email` không trùng (case-insensitive qua `lowercase: true`).
2. Tài khoản `isActive: false` → từ chối đăng nhập.
3. `password` luôn hash trước khi ghi DB.
4. Xóa user trên UI = **soft delete** (`isActive: false`), không `deleteOne`.
5. Sinh viên nên có `studentId`; cán bộ nên có `department` hoặc `faculty`.
6. Chỉ `admin` được gọi API `GET/POST/PUT/DELETE /users`.

---

## 4. Collection `audit_logs` (hỗ trợ Auth & User)

### 4.1. Mô tả

Ghi nhận sự kiện bảo mật và quản trị. Giai đoạn 1 thiết kế sẵn; ghi log có thể bổ sung dần trong code.

### 4.2. Cấu trúc document

| Field        | Kiểu     | Bắt buộc | Ghi chú |
|--------------|----------|----------|---------|
| `_id`        | ObjectId | auto     | |
| `userId`     | ObjectId | —        | ref `users._id`. Null nếu đăng nhập thất bại |
| `action`     | String   | ✅       | Mã hành động — xem 4.3 |
| `entityType` | String   | —        | `user`, `session`, ... |
| `entityId`   | ObjectId | —        | ID đối tượng bị tác động |
| `metadata`   | Mixed    | —        | Chi tiết bổ sung (email, lý do, ...) |
| `ipAddress`  | String   | —        | IP client |
| `userAgent`  | String   | —        | Trình duyệt / thiết bị |
| `createdAt`  | Date     | auto     | Chỉ có createdAt |

### 4.3. Mã `action` đề xuất (Phase 1)

| action              | Khi nào ghi |
|---------------------|-------------|
| `auth.login.success` | Đăng nhập thành công |
| `auth.login.failed`  | Sai email/mật khẩu |
| `auth.logout`        | Đăng xuất |
| `auth.token.refresh` | Làm mới access token |
| `user.create`        | Admin tạo user |
| `user.update`        | Admin sửa user |
| `user.deactivate`    | Khóa tài khoản |
| `user.activate`      | Mở khóa tài khoản |
| `user.password.reset`| Admin đặt lại mật khẩu |

### 4.4. Document mẫu

```json
{
  "_id": { "$oid": "665a1b2c3d4e5f6789012399" },
  "userId": { "$oid": "665a1b2c3d4e5f6789012346" },
  "action": "auth.login.success",
  "entityType": "session",
  "metadata": { "email": "admin@tthc.local", "role": "admin" },
  "ipAddress": "192.168.1.10",
  "userAgent": "Mozilla/5.0 ...",
  "createdAt": { "$date": "2026-06-19T09:00:00.000Z" }
}
```

### 4.5. Index

| Fields                    | Phục vụ |
|---------------------------|---------|
| `{ userId: 1, createdAt: -1 }` | Lịch sử theo user |
| `{ action: 1, createdAt: -1 }` | Lọc theo loại sự kiện |
| `{ entityType: 1, entityId: 1 }` | Tra cứu theo đối tượng |

---

## 5. Ánh xạ chức năng ↔ Truy vấn MongoDB

### 5.1. Đăng nhập (`POST /auth/login`)

```
db.users.findOne(
  { email: "<email_lowercase>", isActive: true },
  { password: 1, email: 1, fullName: 1, role: 1, ... }
)
→ bcrypt.compare(password)
→ db.users.updateOne(
    { _id },
    { $set: { refreshToken: "<jwt>", lastLoginAt: new Date() } }
  )
```

### 5.2. Lấy thông tin phiên (`GET /auth/me`)

```
db.users.findOne(
  { _id: ObjectId("<from_jwt>") },
  { password: 0, refreshToken: 0 }
)
```

### 5.3. Refresh token (`POST /auth/refresh`)

```
db.users.findOne({ _id })
→ so khớp refreshToken
→ db.users.updateOne({ _id }, { $set: { refreshToken: "<new_jwt>" } })
```

### 5.4. Đăng xuất (`POST /auth/logout`)

```
db.users.updateOne({ _id }, { $set: { refreshToken: null } })
```

### 5.5. Danh sách người dùng (`GET /users`)

```
db.users.find({
  role: "<optional>",
  isActive: <optional>,
  $or: [
    { fullName: /search/i },
    { email: /search/i },
    { department: /search/i },
    { faculty: /search/i },
    { studentId: /search/i }
  ]
})
.sort({ createdAt: -1 })
.skip().limit()
.projection({ password: 0, refreshToken: 0 })
```

### 5.6. Tạo người dùng (`POST /users`)

```
db.users.insertOne({
  email, password: "<bcrypt>", fullName, role,
  studentId?, department?, faculty?, phone?,
  isActive: true, permissions: []
})
```

### 5.7. Khóa / mở tài khoản (`PATCH /users/:id/status`)

```
db.users.updateOne({ _id }, { $set: { isActive: true|false } })
```

### 5.8. Xóa mềm (`DELETE /users/:id`)

```
db.users.updateOne({ _id }, { $set: { isActive: false } })
```

---

## 6. Luồng dữ liệu Auth

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant DB as MongoDB users

    C->>API: POST /auth/login {email, password}
    API->>DB: findOne by email
    DB-->>API: user + password hash
    API->>API: bcrypt.compare
    API->>DB: update refreshToken, lastLoginAt
    API-->>C: { user, accessToken, refreshToken }

    C->>API: GET /auth/me (Bearer accessToken)
    API->>DB: findById (no password)
    API-->>C: user profile

    C->>API: POST /auth/refresh {refreshToken}
    API->>DB: verify + update refreshToken
    API-->>C: new tokens

    C->>API: POST /auth/logout
    API->>DB: refreshToken = null
```

---

## 7. Giai đoạn mở rộng (chưa triển khai)

| Collection              | Mục đích |
|-------------------------|----------|
| `password_reset_tokens` | Quên mật khẩu — token TTL 15 phút |
| `login_attempts`        | Chống brute-force theo IP/email |
| `roles`                 | Quản lý role động (nếu không dùng config cứng) |

**Thiết kế `password_reset_tokens` (tham khảo):**

```json
{
  "_id": ObjectId,
  "userId": ObjectId,
  "token": "random_secure_string",
  "expiresAt": ISODate,
  "usedAt": null
}
```
Index: `{ token: 1 }` unique, TTL index trên `expiresAt`.

---

## 8. Khởi tạo dữ liệu

```bash
cd server
npm run seed    # Tạo 8 tài khoản demo + forms/workflows
```

File seeder: `server/src/database/seeders/userSeeder.js`

---

## 9. Kết nối

Biến môi trường `server/.env`:

```env
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/tthc_db?retryWrites=true&w=majority
```

Tạo index sau khi deploy:

```bash
node -e "import('./src/database/indexes/createIndexes.js').then(m => m.createIndexes())"
```
