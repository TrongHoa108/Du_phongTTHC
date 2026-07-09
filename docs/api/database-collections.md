# MongoDB Collections

## Phase 1: Auth + Users
| Collection | Description |
|------------|-------------|
| `users` | Tài khoản đăng nhập |
| `passwordresets` | Token quên mật khẩu |

## Phase 2: Quản lý tổ chức
| Collection | Description |
|------------|-------------|
| `khoas` | Khoa |
| `bomons` | Bộ môn (thuộc khoa) |
| `lops` | Lớp (thuộc bộ môn) |
| `sinhviens` | Sinh viên (thuộc lớp) |
| `giangviens` | Giảng viên (thuộc bộ môn) |
| `quyens` | Danh mục quyền tổ chức |
| `giangvienquyens` | Gán quyền cho giảng viên |

Seed: `cd server && npm run seed`
