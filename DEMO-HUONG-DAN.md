# Hướng dẫn demo — Đơn xin xác nhận sinh viên

## 1. Cài biểu mẫu demo vào database

```bash
cd server
npm run seed:demo-form
```

Script sẽ tạo **2 biểu mẫu demo**:
- **Đơn xin xác nhận sinh viên** — quy trình: Cố vấn → Trưởng bộ môn → Trưởng khoa
- **Đơn xin gia hạn học phí** — quy trình: Cố vấn → Trưởng phòng Đào tạo → Trưởng khoa

Mỗi biểu mẫu gồm file Word trong `server/src/modules/templates/` và bản ghi trong database.

---

## 2. Các trường trong biểu mẫu

| Placeholder   | Mô tả                |
|---------------|----------------------|
| HO_TEN        | Họ và tên sinh viên  |
| MSSV          | Mã số sinh viên      |
| LOP           | Lớp                  |
| KHOA          | Khoa                 |
| NGAY_SINH     | Ngày sinh            |
| DIEN_THOAI    | Số điện thoại        |
| LY_DO         | Lý do xin xác nhận   |
| NGAY_LAM_DON  | Ngày làm đơn         |

### Đơn xin gia hạn học phí

| Placeholder       | Mô tả                              |
|-------------------|------------------------------------|
| HO_TEN            | Họ và tên sinh viên                |
| MSSV              | Mã số sinh viên                    |
| LOP               | Lớp                                |
| KHOA              | Khoa                               |
| NAM_HOC           | Năm học (VD: 2025-2026)            |
| HOC_KY            | Học kỳ (1 hoặc 2)                  |
| SO_TIEN_HP        | Số tiền học phí (VNĐ)              |
| HAN_NOP_HP        | Hạn nộp học phí theo quy định      |
| XIN_GIA_HAN_DEN   | Xin gia hạn nộp đến ngày           |
| LY_DO             | Lý do xin gia hạn                  |
| DIEN_THOAI        | Số điện thoại                      |
| NGAY_LAM_DON      | Ngày làm đơn                       |

---

## 3. Luồng demo (local)

### Bước A — Sinh viên gửi đơn

1. Đăng nhập: `sinhvien@ctut.edu.vn` / `Student@123`
2. Vào **Biểu mẫu thủ tục** → chọn biểu mẫu (xác nhận sinh viên hoặc gia hạn học phí) → **Điền & gửi đơn**
3. Điền form mẫu → **Gửi đơn**
4. Xem trạng thái tại **Đơn của tôi**

### Bước B — Ký theo quy trình

Đăng nhập lần lượt và vào **Hồ sơ chờ ký** → **Ký / Duyệt**:

| Thứ tự | Tài khoản              | Mật khẩu    |
|--------|------------------------|-------------|
| 1      | covan@ctut.edu.vn      | Pmtthc@123  |
| 2      | truongbomon@ctut.edu.vn / truongphong@ctut.edu.vn | Pmtthc@123 |
| 3      | truongkhoa@ctut.edu.vn | Pmtthc@123 |

Sau mỗi lần ký, đơn chuyển sang người tiếp theo. Xem lịch sử tại **Hồ sơ đã ký / đã xử lý**.

### Bước C — Admin xem / chỉnh quy trình

1. Đăng nhập: `admin@ctut.edu.vn` / `Admin@123`
2. **Quản lý quy trình** → chọn biểu mẫu **Đơn xin xác nhận sinh viên**
3. Sắp xếp thứ tự ký → **Lưu quy trình**

---

## 4. Dữ liệu mẫu gợi ý

```
Họ và tên:     Nguyễn Văn An
MSSV:          SV20260001
Lớp:           DH21TIN01
Khoa:          Công nghệ Thông tin
Lý do:         Xin xác nhận sinh viên đang học tại trường để làm thủ tục vay vốn
```

**Đơn gia hạn học phí (gợi ý):**
```
Năm học:       2025-2026
Học kỳ:        1
Số tiền HP:    8.500.000
Hạn nộp:       15/09/2025
Gia hạn đến:   30/10/2025
Lý do:         Gia đình gặp khó khăn tài chính tạm thời, đề nghị gia hạn nộp học phí
```

---

## 5. Lưu ý

- Cần chạy **server** (`npm run dev`) và **client** (`npm run dev`) local.
- Đơn được lưu dạng file DOCX trong `server/src/generated-files/`.
- Nếu chưa có tài khoản demo: `npm run seed:staff-roles` trong thư mục `server`.
