import * as XLSXNS from 'xlsx';
import { normalizeOrgCode } from '../../shared/validators/organizationText.js';

/** ESM namespace của `xlsx` chỉ re-export một phần; SSF nằm trên default. */
const XLSX = XLSXNS.default ?? XLSXNS;

const normalizeKey = (key) =>
  String(key ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s_-]+/g, '');

/** Chuẩn hóa tên để so khớp không phân biệt dấu, hoa thường, tiền tố Khoa/Bộ môn. */
export const normalizeText = (value) =>
  normalizeKey(value).replace(/^(khoa|bomon|bomon|phongban|phong|donvi)/, '');

export const findEntityByNormalizedName = (docs, name) => {
  const target = normalizeText(name);
  if (!target) return null;

  const exact = docs.find((doc) => normalizeText(doc.name) === target);
  if (exact) return exact;

  const contains = docs.find((doc) => {
    const candidate = normalizeText(doc.name);
    return candidate.includes(target) || target.includes(candidate);
  });
  if (contains) return contains;

  const targetWords = target.match(/[a-z0-9]+/g) || [];
  if (targetWords.length === 0) return null;

  let best = null;
  let bestScore = 0;
  for (const doc of docs) {
    const candidate = normalizeText(doc.name);
    const score = targetWords.filter((word) => candidate.includes(word)).length;
    if (score > bestScore) {
      bestScore = score;
      best = doc;
    }
  }

  return bestScore >= Math.min(2, targetWords.length) ? best : null;
};

export const toRowMap = (row) => {
  const map = {};
  for (const [key, value] of Object.entries(row)) {
    if (key.startsWith('__')) continue;
    map[normalizeKey(key)] = value;
  }
  if (row.__values) {
    row.__values.forEach((value, index) => {
      map[`__col${index}`] = value;
    });
  }
  return map;
};

export const cell = (map, ...keys) => {
  for (const key of keys) {
    const value = map[normalizeKey(key)];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return String(value).trim();
    }
  }
  return '';
};

export const isEmptyRow = (map) =>
  Object.entries(map)
    .filter(([key]) => !key.startsWith('__col'))
    .every(([, value]) => value === undefined || value === null || String(value).trim() === '');

const scoreHeaderRow = (row) => {
  const cells = row.map((c) => normalizeKey(c));
  let score = 0;
  for (const c of cells) {
    if (!c) continue;
    if (/^(stt|tt|no|#|so)$/.test(c)) score += 2;
    if (/ma|code|ten|name|khoa|bomon|lop|email|sdt|phone|hoten|donvi|kyhieu|viettat/.test(c)) score += 4;
  }
  const nonEmpty = row.filter((c) => String(c).trim());
  if (nonEmpty.length === 0) return -1;
  const numeric = nonEmpty.filter((c) => !Number.isNaN(Number(String(c).trim()))).length;
  if (numeric / nonEmpty.length > 0.75) score -= 6;
  return score;
};

const findHeaderRowIndex = (matrix) => {
  const maxScan = Math.min(25, matrix.length);
  let bestIdx = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < maxScan; i++) {
    const score = scoreHeaderRow(matrix[i]);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestScore >= 2 ? bestIdx : 0;
};

const buildHeaderNames = (headerRow, rowIndex) => {
  const used = new Set();
  return headerRow.map((cell, colIndex) => {
    let name = String(cell ?? '').trim();
    if (!name || name.startsWith('__EMPTY')) {
      name = `Cot${colIndex + 1}`;
    }
    let unique = name;
    let n = 2;
    while (used.has(normalizeKey(unique))) {
      unique = `${name}_${n++}`;
    }
    used.add(normalizeKey(unique));
    return unique;
  });
};

export const parseExcelRows = (buffer) => {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  if (!matrix.length) {
    return { rows: [], detectedHeaders: [], headerRow: 1 };
  }

  const headerRowIndex = findHeaderRowIndex(matrix);
  const headers = buildHeaderNames(matrix[headerRowIndex], headerRowIndex);
  const rows = [];

  for (let i = headerRowIndex + 1; i < matrix.length; i++) {
    const rowArr = matrix[i];
    const obj = { __values: rowArr.map((v) => (v === undefined || v === null ? '' : v)) };
    headers.forEach((header, colIndex) => {
      obj[header] = rowArr[colIndex] ?? '';
    });
    rows.push(obj);
  }

  return {
    rows,
    detectedHeaders: headers.filter((h) => !h.startsWith('Cot')),
    headerRow: headerRowIndex + 1,
  };
};

/** Lấy giá trị theo tên cột; nếu không có thì thử cột 1-2 (bỏ STT). */
export const cellWithFallback = (map, keys, colIndex) => {
  const direct = cell(map, ...keys);
  if (direct) return direct;
  const positional = map[`__col${colIndex}`];
  if (positional !== undefined && positional !== null && String(positional).trim() !== '') {
    return String(positional).trim();
  }
  return '';
};

export const giangVienRowFields = (map) => ({
  khoaCode: cell(map, 'khoaCode', 'maKhoa', 'makhoa', 'ma khoa', 'Mã khoa', 'Ma khoa').toUpperCase(),
  boMonCode: cell(map, 'boMonCode', 'maBoMon', 'mabomon', 'ma bo mon', 'Mã bộ môn', 'Ma bo mon').toUpperCase(),
  khoaName: cell(map, 'khoa', 'tenKhoa', 'tenkhoa', 'ten khoa', 'Khoa', 'Tên khoa', 'Don vi', 'don vi', 'Đơn vị'),
  boMonName: cell(map, 'boMon', 'boMon', 'bomon', 'tenBoMon', 'tenbomon', 'ten bo mon', 'Bộ môn', 'Bo mon', 'Tên bộ môn'),
  maGV: normalizeOrgCode(cell(map, 'maGV', 'magv', 'ma gv', 'Ma GV', 'Mã GV', 'ma')),
  fullName: cell(map, 'fullName', 'hoTen', 'hoten', 'ho ten', 'Họ tên', 'Ho va ten', 'Tên', 'Ten'),
  email: cell(map, 'email', 'Email').toLowerCase(),
  phone: cell(map, 'phone', 'sdt', 'SDT', 'SĐT', 'dien thoai', 'Điện thoại', 'SoDienThoai', 'so dien thoai'),
});

/** Chuyển giá trị Excel (chuỗi / số serial / Date) thành Date hoặc null. */
export const parseExcelDate = (value) => {
  if (value == null || value === '') return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const parseDateCode = XLSX.SSF?.parse_date_code;
    if (typeof parseDateCode !== 'function') return null;
    const parsed = parseDateCode(value);
    if (!parsed) return null;
    return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
  }
  const text = String(value).trim();
  if (!text) return null;
  const dmy = text.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    const date = new Date(year, month - 1, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const iso = new Date(text);
  return Number.isNaN(iso.getTime()) ? null : iso;
};

const cellRaw = (map, ...keys) => {
  for (const key of keys) {
    const value = map[normalizeKey(key)];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value;
    }
  }
  return '';
};

const parseGender = (value) => {
  const text = String(value ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!text) return null;
  if (['nam', 'male', 'm', 'namgioi'].includes(text)) return 'male';
  if (['nu', 'female', 'f', 'nugioi'].includes(text)) return 'female';
  if (['khac', 'other', 'o'].includes(text)) return 'other';
  return null;
};

/** Map đầy đủ cột Excel sinh viên (chỉ lấy cột có trong header/file). */
export const sinhVienRowFields = (map) => ({
  lopCode: cell(map, 'lopCode', 'maLop', 'malop', 'ma lop', 'Mã lớp', 'Lop', 'Lớp', 'MaLop').toUpperCase(),
  maSV: normalizeOrgCode(cell(
    map,
    'maSV',
    'masv',
    'ma sv',
    'Mã SV',
    'MaSV',
    'Ma SV',
    'maSoSV',
    'masosv',
    'ma so sv',
    'Mã Số SV',
    'Mã số SV',
    'Ma so SV',
    'maHoSoHocVu',
    'mahoso hoc vu',
    'Mã hồ sơ học vụ',
  )),
  maHoSo: cell(map, 'maHoSo', 'mahoso', 'ma ho so', 'Mã Hồ Sơ', 'Mã hồ sơ'),
  fullName: cell(map, 'fullName', 'hoTen', 'hoten', 'ho ten', 'Họ và Tên', 'Họ tên', 'HoTen', 'Ho va ten', 'ten', 'Tên'),
  gender: parseGender(cell(map, 'gender', 'gioiTinh', 'gioitinh', 'gioi tinh', 'Giới Tính', 'Giới tính')),
  status: cell(map, 'status', 'trangThai', 'trangthai', 'trang thai', 'Trạng Thái', 'Trạng thái'),
  ngayVaoTruong: parseExcelDate(cellRaw(map, 'ngayVaoTruong', 'ngayvaotruong', 'ngay vao truong', 'Ngày Vào Trường', 'Ngày vào trường')),
  lopHoc: cell(map, 'lopHoc', 'lophoc', 'lop hoc', 'Lớp Học', 'Lớp học'),
  coSo: cell(map, 'coSo', 'coso', 'co so', 'Cơ Sở', 'Cơ sở'),
  dienDaoTao: cell(
    map,
    'dienDaoTao',
    'diendaotao',
    'dien dao tao',
    'Diện Đào Tạo',
    'Diện đào tạo',
    'bacDaoTao',
    'bacdaotao',
    'bac dao tao',
    'Bậc Đào Tạo',
    'Bậc đào tạo',
  ),
  loaiHinhDaoTao: cell(map, 'loaiHinhDaoTao', 'loaihinhdaotao', 'loai hinh dao tao', 'Loại Hình Đào Tạo', 'Loại hình đào tạo'),
  nganh: cell(map, 'nganh', 'Nganh', 'Ngành'),
  chuyenNganh: cell(map, 'chuyenNganh', 'chuyennganh', 'chuyen nganh', 'Chuyên Ngành', 'Chuyên ngành'),
  khoaHoc: cell(map, 'khoaHoc', 'khoahoc', 'khoa hoc', 'Khóa Học', 'Khóa học'),
  dateOfBirth: parseExcelDate(cellRaw(map, 'dateOfBirth', 'ngaySinh', 'ngaysinh', 'ngay sinh', 'Ngày Sinh', 'Ngày sinh')),
  danToc: cell(map, 'danToc', 'dantoc', 'dan toc', 'Dân Tộc', 'Dân tộc'),
  tonGiao: cell(map, 'tonGiao', 'tongiao', 'ton giao', 'Tôn Giáo', 'Tôn giáo'),
  quocTich: cell(map, 'quocTich', 'quoctich', 'quoc tich', 'Quốc Tịch', 'Quốc tịch'),
  khuVuc: cell(map, 'khuVuc', 'khuvuc', 'khu vuc', 'Khu Vực', 'Khu vực'),
  soCCCD: cell(map, 'soCCCD', 'socccd', 'so cccd', 'cccd', 'CMND', 'Số CCCD'),
  ngayCapCCCD: parseExcelDate(cellRaw(map, 'ngayCapCCCD', 'ngaycapcccd', 'ngay cap', 'Ngày Cấp', 'Ngày cấp')),
  noiCapCCCD: cell(map, 'noiCapCCCD', 'noicapcccd', 'noi cap', 'Nơi Cấp', 'Nơi cấp'),
  doiTuong: cell(map, 'doiTuong', 'doituong', 'doi tuong', 'Đối Tượng', 'Đối tượng'),
  chinhSach: cell(
    map,
    'chinhSach',
    'chinhsach',
    'chinh sach',
    'Chính Sách',
    'Chính sách',
    'dienChinhSach',
    'dienchinhsach',
    'dien chinh sach',
    'Diện Chính Sách',
    'Diện chính sách',
  ),
  ngayVaoDoan: parseExcelDate(cellRaw(map, 'ngayVaoDoan', 'ngayvaodoan', 'ngay vao doan', 'Ngày Vào Đoàn', 'Ngày vào Đoàn')),
  ngayVaoDang: parseExcelDate(cellRaw(map, 'ngayVaoDang', 'ngayvaodang', 'ngay vao dang', 'Ngày Vào Đảng', 'Ngày vào Đảng')),
  email: cell(map, 'email', 'Email').toLowerCase(),
  phone: cell(map, 'phone', 'sdt', 'SDT', 'SĐT', 'dienThoai', 'dienthoai', 'dien thoai', 'Điện Thoại', 'Điện thoại'),
  diaChiLienHe: cell(map, 'diaChiLienHe', 'diachilienhe', 'dia chi lien he', 'Địa Chỉ Liên Hệ', 'Địa chỉ liên hệ'),
  noiSinh: cell(map, 'noiSinh', 'noisinh', 'noi sinh', 'Nơi Sinh', 'Nơi sinh'),
  diaChiThuongTru: cell(
    map,
    'diaChiThuongTru',
    'diachithuongtru',
    'dia chi thuong tru',
    'Địa Chỉ Thường Trú',
    'Địa chỉ thường trú',
    'hoKhauThuongTru',
    'hokhauthuongtru',
    'ho khau thuong tru',
    'Hộ Khẩu Thường Trú',
    'Hộ khẩu thường trú',
  ),
  tenNganHang: cell(map, 'tenNganHang', 'tennganhang', 'ten ngan hang', 'Tên Ngân Hàng', 'Tên ngân hàng'),
  tenChiNhanh: cell(map, 'tenChiNhanh', 'tenchinhanh', 'ten chi nhanh', 'Tên Chi Nhánh', 'Tên chi nhánh'),
  tenChuTaiKhoan: cell(map, 'tenChuTaiKhoan', 'tenchutaikhoan', 'ten chu tai khoan', 'Tên Chủ Tài Khoản', 'Tên chủ tài khoản'),
  soTaiKhoan: cell(map, 'soTaiKhoan', 'sotaikhoan', 'so tai khoan', 'Số Tài Khoản', 'Số tài khoản'),
  hoTenCha: cell(map, 'hoTenCha', 'hotencha', 'ho ten cha', 'Họ Tên Cha', 'Họ tên cha'),
  namSinhCha: cell(map, 'namSinhCha', 'namsinhcha', 'nam sinh cha', 'Năm Sinh (Cha)', 'Năm sinh (cha)'),
  ngheNgiepCha: cell(map, 'ngheNgiepCha', 'nghenghiepcha', 'nghe nghiep cha', 'Nghề Nghiệp (Cha)', 'Nghề nghiệp (cha)'),
  sdtCha: cell(map, 'sdtCha', 'sdtcha', 'sdt cha', 'SĐT Cha', 'SĐT cha'),
  hoTenMe: cell(map, 'hoTenMe', 'hotenme', 'ho ten me', 'Họ Tên Mẹ', 'Họ tên mẹ'),
  namSinhMe: cell(map, 'namSinhMe', 'namsinhme', 'nam sinh me', 'Năm Sinh (Mẹ)', 'Năm sinh (mẹ)'),
  ngheNgiepMe: cell(map, 'ngheNgiepMe', 'nghenghiepme', 'nghe nghiep me', 'Nghề Nghiệp (Mẹ)', 'Nghề nghiệp (mẹ)'),
  sdtMe: cell(map, 'sdtMe', 'sdtme', 'sdt me', 'SĐT Mẹ', 'SĐT mẹ'),
});

export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const khoaFields = (map, detectedHeaders = []) => {
  const headerStr = detectedHeaders.map((h) => normalizeKey(h)).join(' ');
  const wrongFile = /masv|magv|hoten|hovaten|malop|ngaysinh|namsinh|gioitinh|dienthoai|email/.test(headerStr);

  let code = cell(map,
    'code', 'ma', 'makhoa', 'makho', 'madonvi', 'madv', 'kyhieu', 'viettat',
    'Ma', 'Mã', 'Mã khoa', 'Ma khoa', 'Ký hiệu',
  );
  let name = cell(map,
    'name', 'ten', 'tenkhoa', 'tenkho', 'tendonvi', 'tendv', 'donvi', 'ten don vi',
    'Ten', 'Tên', 'Tên khoa', 'Ten khoa', 'Tên đơn vị',
  );

  if (!wrongFile) {
    const col0 = cellWithFallback(map, ['stt', 'tt'], 0);
    const col1 = cellWithFallback(map, [], 1);
    const col2 = cellWithFallback(map, [], 2);

    if (!code && !name && col1 && col2) {
      const skipStt = col0 && /^\d+$/.test(col0);
      code = skipStt ? col1 : col0;
      name = skipStt ? col2 : col1;
    } else if (!code && col1) {
      code = col1;
    } else if (!name && col2) {
      name = col2;
    }
  }

  return {
    code: code.toUpperCase(),
    name,
    wrongFile,
  };
};
