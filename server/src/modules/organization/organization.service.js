import Khoa from './models/khoa.model.js';
import BoMon from './models/boMon.model.js';
import Lop from './models/lop.model.js';
import SinhVien from './models/sinhVien.model.js';
import GiangVien from './models/giangVien.model.js';
import Quyen from './models/quyen.model.js';
import GiangVienQuyen from './models/giangVienQuyen.model.js';
import { NotFoundError, ValidationError } from '../../shared/errors/AppError.js';
import {
  assertNonBlankText,
  assertMaxLength,
  assertMaxLengthOrgCode,
  assertValidAcademicYear,
  assertValidOrgCode,
  assertValidOrgName,
  normalizeOrgCode,
} from '../../shared/validators/organizationText.js';
import { assertValidKhoaCode, assertValidKhoaName } from '../../shared/validators/khoaText.js';
import { assertCtutEmail, assertStandardEmail } from '../../shared/validators/ctutEmail.js';
import { assertValidPhoneIfProvided } from '../../shared/validators/phoneText.js';
import { assertUniqueOrgEmail } from './orgEmail.js';
import { syncUserFromGiangVien, syncUserFromSinhVien } from './orgUserSync.service.js';
import { buildPaginationMeta } from '../../shared/utils/pagination.js';
import { buildAccentInsensitiveOrFilter } from '../../shared/utils/vietnameseSearch.js';
import {
  cell,
  escapeRegex,
  findEntityByNormalizedName,
  giangVienRowFields,
  isEmptyRow,
  khoaFields,
  parseExcelRows,
  sinhVienRowFields,
  toRowMap,
} from './importRowUtils.js';

const parseRows = (buffer) => parseExcelRows(buffer);

const pushImportError = (results, row, code, message, detail) => {
  results.errors.push({ row, code, message, ...(detail ? { detail } : {}) });
};

const paginate = async (Model, filter, pagination, populate = []) => {
  let query = Model.find(filter);
  populate.forEach((p) => { query = query.populate(p); });
  const [data, total] = await Promise.all([
    query.clone().skip(pagination.skip).limit(pagination.limit).sort({ createdAt: -1 }),
    Model.countDocuments(filter),
  ]);
  return { data, meta: buildPaginationMeta(total, pagination.page, pagination.limit) };
};

const softDelete = async (Model, id, blockMessage, countFn) => {
  const doc = await Model.findById(id);
  if (!doc) throw new NotFoundError('Không tìm thấy bản ghi');
  if (countFn) {
    const count = await countFn(id);
    if (count > 0) throw new ValidationError(blockMessage);
  }
  doc.isActive = false;
  await doc.save();
  return doc;
};

// ─── Khoa ───
export const getKhoas = (query, pagination) => {
  const filter = { isActive: query.isActive === 'false' ? false : query.isActive === 'all' ? undefined : true };
  if (filter.isActive === undefined) delete filter.isActive;
  if (query.search) {
    const searchFilter = buildAccentInsensitiveOrFilter(['name', 'code'], query.search);
    if (searchFilter) filter.$or = searchFilter.$or;
  }
  return paginate(Khoa, filter, pagination);
};

export const getAllKhoas = () => Khoa.find({ isActive: true }).sort({ name: 1 });

export const createKhoa = async (data) => {
  assertNonBlankText(data.code, 'Mã khoa');
  assertNonBlankText(data.name, 'Tên khoa');
  const code = data.code.trim().toUpperCase();
  const name = data.name.trim();
  assertMaxLengthOrgCode(code, 'Mã khoa');
  assertMaxLength(name, 'Tên khoa');
  assertValidKhoaCode(code);
  assertValidKhoaName(name);
  const exists = await Khoa.findOne({ code });
  if (exists) {
    throw new ValidationError(`Mã khoa ${code} đã tồn tại`);
  }
  return Khoa.create({ ...data, code, name });
};

export const updateKhoa = async (id, data) => {
  const payload = { ...data };
  if (payload.code != null) {
    assertNonBlankText(payload.code, 'Mã khoa');
    payload.code = payload.code.trim().toUpperCase();
    assertMaxLengthOrgCode(payload.code, 'Mã khoa');
    assertValidKhoaCode(payload.code);
  }
  if (payload.name != null) {
    assertNonBlankText(payload.name, 'Tên khoa');
    payload.name = payload.name.trim();
    assertMaxLength(payload.name, 'Tên khoa');
    assertValidKhoaName(payload.name);
  }
  const doc = await Khoa.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
  if (!doc) throw new NotFoundError('Không tìm thấy khoa');
  return doc;
};

export const deleteKhoa = (id) =>
  softDelete(Khoa, id, 'Không thể xóa khoa đang có bộ môn', (khoaId) => BoMon.countDocuments({ khoaId, isActive: true }));

export const importKhoas = async (buffer) => {
  const { rows, detectedHeaders, headerRow } = parseRows(buffer);
  const results = { success: 0, errors: [], detectedHeaders, headerRow };

  const headerStr = detectedHeaders.map((h) => String(h).toLowerCase()).join(' ');
  if (/ma sv|masv|ma gv|magv|ho ten|hoten|lop|ngay sinh|email/.test(headerStr)) {
    pushImportError(results, headerRow, 'WRONG_FILE', 'File không đúng loại dữ liệu');
    return results;
  }

  for (let i = 0; i < rows.length; i++) {
    const map = toRowMap(rows[i]);
    if (isEmptyRow(map)) continue;
    const { code, name } = khoaFields(map, detectedHeaders);
    if (!code || !name) {
      pushImportError(results, headerRow + i + 1, 'MISSING_FIELDS', 'Thiếu mã hoặc tên khoa');
      continue;
    }
    try {
      const trimmedCode = code.trim().toUpperCase();
      const trimmedName = name.trim();
      assertValidKhoaCode(trimmedCode);
      assertValidKhoaName(trimmedName);
      assertMaxLengthOrgCode(trimmedCode, 'Mã khoa');
      assertMaxLength(trimmedName, 'Tên khoa');
      await Khoa.findOneAndUpdate(
        { code: trimmedCode },
        {
          code: trimmedCode,
          name: trimmedName,
          description: cell(map, 'description', 'moTa', 'mota', 'mo ta', 'Mô tả'),
          isActive: true,
        },
        { upsert: true, new: true },
      );
      results.success++;
    } catch (err) {
      results.errors.push({ row: headerRow + i + 1, message: err.message });
    }
  }

  if (results.success === 0 && results.errors.length > 1) {
    const firstMsg = results.errors[0].message;
    if (results.errors.every((e) => e.message === firstMsg)) {
      results.errors = [{ row: results.errors[0].row, message: `${firstMsg} (${results.errors.length} dòng)` }];
    }
  }

  return results;
};

// ─── Bộ môn ───
export const getBoMons = (query, pagination) => {
  const filter = {};
  if (query.khoaId) filter.khoaId = query.khoaId;
  if (query.isActive !== 'all') filter.isActive = query.isActive !== 'false';
  if (query.search) {
    const searchFilter = buildAccentInsensitiveOrFilter(['name', 'code'], query.search);
    if (searchFilter) filter.$or = searchFilter.$or;
  }
  return paginate(BoMon, filter, pagination, [{ path: 'khoaId', select: 'code name' }]);
};

export const createBoMon = async (data) => {
  const khoa = await Khoa.findById(data.khoaId);
  if (!khoa) throw new ValidationError('Khoa không tồn tại');
  return BoMon.create({ ...data, code: data.code.toUpperCase() });
};

export const updateBoMon = async (id, data) => {
  const doc = await BoMon.findByIdAndUpdate(id, data, { new: true, runValidators: true })
    .populate('khoaId', 'code name');
  if (!doc) throw new NotFoundError('Không tìm thấy bộ môn');
  return doc;
};

export const deleteBoMon = async (id) => {
  const doc = await BoMon.findById(id);
  if (!doc) throw new NotFoundError('Không tìm thấy bộ môn');

  const [lopCount, gvCount] = await Promise.all([
    Lop.countDocuments({ boMonId: id, isActive: true }),
    GiangVien.countDocuments({ boMonId: id, isActive: true }),
  ]);

  if (lopCount > 0 || gvCount > 0) {
    const parts = [];
    if (lopCount > 0) parts.push(`${lopCount} lớp`);
    if (gvCount > 0) parts.push(`${gvCount} giảng viên`);
    throw new ValidationError(`Bộ môn còn ${parts.join(' và ')}. Hãy xóa hoặc chuyển trước.`);
  }

  doc.isActive = false;
  await doc.save();
  return doc;
};

export const importBoMons = async (buffer, defaults = {}) => {
  const { rows, headerRow } = parseRows(buffer);
  const results = { success: 0, errors: [] };

  let defaultKhoa = null;
  if (defaults.khoaId) {
    defaultKhoa = await Khoa.findOne({ _id: defaults.khoaId, isActive: true });
  }

  for (let i = 0; i < rows.length; i++) {
    const map = toRowMap(rows[i]);
    if (isEmptyRow(map)) continue;
    const khoaCode = cell(map, 'khoaCode', 'maKhoa', 'makhoa', 'ma khoa', 'Khoa', 'Mã khoa').toUpperCase();
    const code = cell(map, 'code', 'ma', 'mabomon', 'ma bo mon', 'Mã bộ môn', 'MaBoMon', 'Ma bo mon').toUpperCase();
    const name = cell(map, 'name', 'ten', 'tenbomon', 'ten bo mon', 'Tên bộ môn', 'TenBoMon', 'Ten bo mon', 'Tên');

    let khoa = defaultKhoa;
    if (!khoa && khoaCode) {
      khoa = await Khoa.findOne({ code: khoaCode, isActive: true });
    }
    if (!khoa && cell(map, 'khoa', 'Khoa', 'tenKhoa')) {
      const khoas = await Khoa.find({ isActive: true });
      khoa = findEntityByNormalizedName(khoas, cell(map, 'khoa', 'Khoa', 'tenKhoa'));
    }

    if (!khoa) {
      pushImportError(results, headerRow + i + 1, 'MISSING_KHOA', 'Chưa xác định được khoa', {
        name: khoaCode || cell(map, 'khoa', 'Khoa', 'tenKhoa'),
      });
      continue;
    }
    if (!code || !name) {
      pushImportError(results, headerRow + i + 1, 'MISSING_FIELDS', 'Thiếu mã hoặc tên bộ môn');
      continue;
    }
    try {
      await BoMon.findOneAndUpdate(
        { khoaId: khoa._id, code },
        { khoaId: khoa._id, code, name, isActive: true },
        { upsert: true, new: true },
      );
      results.success++;
    } catch (err) {
      results.errors.push({ row: headerRow + i + 1, message: err.message });
    }
  }
  return results;
};

// ─── Lớp ───
export const getLops = (query, pagination) => {
  const filter = {};
  if (query.khoaId) filter.khoaId = query.khoaId;
  if (query.boMonId) filter.boMonId = query.boMonId;
  if (query.isActive !== 'all') filter.isActive = query.isActive !== 'false';
  if (query.search) {
    const searchFilter = buildAccentInsensitiveOrFilter(['name', 'code'], query.search);
    if (searchFilter) filter.$or = searchFilter.$or;
  }
  return paginate(Lop, filter, pagination, [
    { path: 'khoaId', select: 'code name' },
    { path: 'boMonId', select: 'code name' },
  ]);
};

export const createLop = async (data) => {
  assertNonBlankText(data.code, 'Mã lớp');
  assertNonBlankText(data.name, 'Tên lớp');
  const code = data.code.trim().toUpperCase();
  const name = data.name.trim();
  assertMaxLength(code, 'Mã lớp');
  assertMaxLength(name, 'Tên lớp');
  assertValidOrgCode(code, 'Mã lớp');
  assertValidOrgName(name, 'Tên lớp');

  const academicYear = data.academicYear != null ? String(data.academicYear).trim() : '';
  assertValidAcademicYear(academicYear);

  const boMon = await BoMon.findById(data.boMonId);
  if (!boMon) throw new ValidationError('Bộ môn không tồn tại');

  const exists = await Lop.findOne({ boMonId: data.boMonId, code });
  if (exists) {
    throw new ValidationError(`Mã lớp ${code} đã tồn tại`);
  }

  return Lop.create({
    ...data,
    code,
    name,
    academicYear,
    khoaId: data.khoaId || boMon.khoaId,
  });
};

export const updateLop = async (id, data) => {
  const payload = { ...data };
  if (payload.code != null) {
    assertNonBlankText(payload.code, 'Mã lớp');
    payload.code = payload.code.trim().toUpperCase();
    assertMaxLength(payload.code, 'Mã lớp');
    assertValidOrgCode(payload.code, 'Mã lớp');
  }
  if (payload.name != null) {
    assertNonBlankText(payload.name, 'Tên lớp');
    payload.name = payload.name.trim();
    assertMaxLength(payload.name, 'Tên lớp');
    assertValidOrgName(payload.name, 'Tên lớp');
  }
  if (payload.academicYear != null) {
    payload.academicYear = String(payload.academicYear).trim();
    assertValidAcademicYear(payload.academicYear);
  }
  const doc = await Lop.findByIdAndUpdate(id, payload, { new: true, runValidators: true })
    .populate('khoaId', 'code name')
    .populate('boMonId', 'code name');
  if (!doc) throw new NotFoundError('Không tìm thấy lớp');
  return doc;
};

export const deleteLop = (id) =>
  softDelete(Lop, id, 'Không thể xóa lớp đang có sinh viên', (lopId) => SinhVien.countDocuments({ lopId, isActive: true }));

export const importLops = async (buffer, defaults = {}) => {
  const { rows, headerRow } = parseRows(buffer);
  const results = { success: 0, errors: [] };

  let defaultBoMon = null;
  if (defaults.boMonId) {
    defaultBoMon = await BoMon.findOne({ _id: defaults.boMonId, isActive: true });
  }

  for (let i = 0; i < rows.length; i++) {
    const map = toRowMap(rows[i]);
    if (isEmptyRow(map)) continue;
    const boMonCode = cell(map, 'boMonCode', 'maBoMon', 'mabomon', 'ma bo mon', 'Mã bộ môn').toUpperCase();
    const khoaCode = cell(map, 'khoaCode', 'maKhoa', 'makhoa', 'ma khoa', 'Mã khoa').toUpperCase();
    const code = cell(map, 'code', 'ma', 'malop', 'ma lop', 'Mã lớp', 'MaLop', 'Ma lop').toUpperCase();
    const name = cell(map, 'name', 'ten', 'tenlop', 'ten lop', 'Tên lớp', 'TenLop', 'Ten lop', 'Tên');

    let boMon = defaultBoMon;
    if (!boMon && (boMonCode || khoaCode)) {
      const khoa = khoaCode
        ? await Khoa.findOne({ code: khoaCode, isActive: true })
        : defaults.khoaId
          ? await Khoa.findOne({ _id: defaults.khoaId, isActive: true })
          : null;
      if (khoa && boMonCode) {
        boMon = await BoMon.findOne({ khoaId: khoa._id, code: boMonCode, isActive: true });
      }
    }

    if (!boMon) {
      pushImportError(results, headerRow + i + 1, 'MISSING_BOMON', 'Chưa xác định được bộ môn', {
        name: boMonCode || cell(map, 'boMon', 'BoMon', 'tenBoMon'),
      });
      continue;
    }
    if (!code || !name) {
      pushImportError(results, headerRow + i + 1, 'MISSING_FIELDS', 'Thiếu mã hoặc tên lớp');
      continue;
    }
    try {
      const trimmedCode = code.trim().toUpperCase();
      const trimmedName = name.trim();
      assertValidOrgCode(trimmedCode, 'Mã lớp');
      assertValidOrgName(trimmedName, 'Tên lớp');
      assertMaxLength(trimmedCode, 'Mã lớp');
      assertMaxLength(trimmedName, 'Tên lớp');
      const academicYear = cell(map, 'academicYear', 'namHoc', 'nam hoc', 'Năm học').trim();
      assertValidAcademicYear(academicYear);
      await Lop.findOneAndUpdate(
        { boMonId: boMon._id, code: trimmedCode },
        {
          khoaId: boMon.khoaId,
          boMonId: boMon._id,
          code: trimmedCode,
          name: trimmedName,
          academicYear,
          isActive: true,
        },
        { upsert: true, new: true },
      );
      results.success++;
    } catch (err) {
      results.errors.push({ row: headerRow + i + 1, message: err.message });
    }
  }
  return results;
};

// ─── Sinh viên ───
export const getSinhViens = (query, pagination) => {
  const filter = {};
  if (query.khoaId) filter.khoaId = query.khoaId;
  if (query.boMonId) filter.boMonId = query.boMonId;
  if (query.lopId) filter.lopId = query.lopId;
  if (query.isActive !== 'all') filter.isActive = query.isActive !== 'false';
  if (query.search) {
    const searchFilter = buildAccentInsensitiveOrFilter(['fullName', 'maSV', 'email'], query.search);
    if (searchFilter) filter.$or = searchFilter.$or;
  }
  return paginate(SinhVien, filter, pagination, [
    { path: 'khoaId', select: 'code name' },
    { path: 'boMonId', select: 'code name' },
    { path: 'lopId', select: 'code name' },
  ]);
};

export const createSinhVien = async (data) => {
  const lop = await Lop.findById(data.lopId);
  if (!lop) throw new ValidationError('Lớp không tồn tại');
  assertNonBlankText(data.maSV, 'Mã SV');
  assertNonBlankText(data.fullName, 'Họ tên');
  const maSV = normalizeOrgCode(data.maSV);
  const fullName = data.fullName.trim();
  assertMaxLengthOrgCode(maSV, 'Mã SV');
  assertMaxLength(fullName, 'Họ tên');
  assertValidOrgCode(maSV, 'Mã SV');
  assertValidOrgName(fullName, 'Họ tên');

  const exists = await SinhVien.findOne({ maSV });
  if (exists) {
    throw new ValidationError(`Mã SV ${maSV} đã tồn tại`);
  }

  const email = data.email != null ? String(data.email).trim().toLowerCase() : '';
  assertNonBlankText(data.email, 'Email');
  assertCtutEmail(email);
  await assertUniqueOrgEmail(email);
  const phone = assertValidPhoneIfProvided(data.phone);
  const sdtCha = assertValidPhoneIfProvided(data.sdtCha);
  const sdtMe = assertValidPhoneIfProvided(data.sdtMe);
  const doc = await SinhVien.create({
    ...data,
    maSV,
    fullName,
    email,
    phone,
    sdtCha,
    sdtMe,
    khoaId: data.khoaId || lop.khoaId,
    boMonId: data.boMonId || lop.boMonId,
  });
  await syncUserFromSinhVien(doc);
  return doc;
};

export const updateSinhVien = async (id, data) => {
  const current = await SinhVien.findById(id).select('userId');
  if (!current) throw new NotFoundError('Không tìm thấy sinh viên');

  const payload = { ...data };
  if (payload.fullName != null) {
    assertNonBlankText(payload.fullName, 'Họ tên');
    payload.fullName = payload.fullName.trim();
    assertMaxLength(payload.fullName, 'Họ tên');
    assertValidOrgName(payload.fullName, 'Họ tên');
  }
  if (payload.email != null) {
    assertNonBlankText(payload.email, 'Email');
    payload.email = String(payload.email).trim().toLowerCase();
    assertCtutEmail(payload.email);
    await assertUniqueOrgEmail(payload.email, {
      excludeSinhVienId: id,
      excludeUserId: current.userId,
    });
  }
  if (payload.phone != null) {
    payload.phone = assertValidPhoneIfProvided(payload.phone);
  }
  if (payload.sdtCha != null) {
    payload.sdtCha = assertValidPhoneIfProvided(payload.sdtCha);
  }
  if (payload.sdtMe != null) {
    payload.sdtMe = assertValidPhoneIfProvided(payload.sdtMe);
  }
  const doc = await SinhVien.findByIdAndUpdate(id, payload, { new: true, runValidators: true })
    .populate('khoaId', 'code name')
    .populate('boMonId', 'code name')
    .populate('lopId', 'code name');
  if (!doc) throw new NotFoundError('Không tìm thấy sinh viên');
  await syncUserFromSinhVien(doc);
  return doc;
};

export const deleteSinhVien = (id) => softDelete(SinhVien, id);

export const importSinhViens = async (buffer, defaults = {}) => {
  const { rows, headerRow } = parseRows(buffer);
  const results = { success: 0, errors: [] };

  let defaultLop = null;
  if (defaults.lopId) {
    defaultLop = await Lop.findOne({ _id: defaults.lopId, isActive: true });
  }

  for (let i = 0; i < rows.length; i++) {
    const map = toRowMap(rows[i]);
    if (isEmptyRow(map)) continue;

    const fields = sinhVienRowFields(map);
    const {
      lopCode,
      maSV,
      fullName,
      email,
      phone,
      sdtCha,
      sdtMe,
      ...optionalFields
    } = fields;

    let lop = defaultLop;
    const resolvedLopCode = lopCode || String(optionalFields.lopHoc || '').trim().toUpperCase();
    if (!lop && resolvedLopCode) {
      lop = await Lop.findOne({ code: resolvedLopCode, isActive: true });
    }

    if (!lop) {
      pushImportError(results, headerRow + i + 1, 'MISSING_LOP', 'Chưa xác định được lớp', {
        name: resolvedLopCode || cell(map, 'lop', 'Lop'),
      });
      continue;
    }
    if (!maSV || !fullName) {
      pushImportError(results, headerRow + i + 1, 'MISSING_FIELDS', 'Thiếu mã SV hoặc họ tên');
      continue;
    }
    if (!email) {
      pushImportError(results, headerRow + i + 1, 'MISSING_FIELDS', 'Thiếu email');
      continue;
    }
    try {
      assertMaxLengthOrgCode(maSV, 'Mã SV');
      assertValidOrgCode(maSV, 'Mã SV');
      assertMaxLength(fullName, 'Họ tên');
      assertValidOrgName(fullName, 'Họ tên');
      assertCtutEmail(email);
      const existingSv = await SinhVien.findOne({ maSV });
      await assertUniqueOrgEmail(email, { excludeSinhVienId: existingSv?._id });
      const normalizedPhone = assertValidPhoneIfProvided(phone);
      const normalizedSdtCha = assertValidPhoneIfProvided(sdtCha);
      const normalizedSdtMe = assertValidPhoneIfProvided(sdtMe);

      const payload = {
        maSV,
        fullName,
        email,
        phone: normalizedPhone,
        sdtCha: normalizedSdtCha,
        sdtMe: normalizedSdtMe,
        khoaId: lop.khoaId,
        boMonId: lop.boMonId,
        lopId: lop._id,
        isActive: true,
      };

      for (const [key, value] of Object.entries(optionalFields)) {
        if (value === '' || value === null || value === undefined) continue;
        payload[key] = value;
      }
      if (!payload.lopHoc) {
        payload.lopHoc = lop.name;
      }

      const sv = await SinhVien.findOneAndUpdate(
        { maSV },
        payload,
        { upsert: true, new: true },
      );
      await syncUserFromSinhVien(sv);
      results.success++;
    } catch (err) {
      results.errors.push({ row: headerRow + i + 1, message: err.message });
    }
  }
  return results;
};

// ─── Giảng viên ───
export const getGiangViens = (query, pagination) => {
  const filter = {};
  if (query.khoaId) filter.khoaId = query.khoaId;
  if (query.boMonId) filter.boMonId = query.boMonId;
  if (query.isActive !== 'all') filter.isActive = query.isActive !== 'false';
  if (query.search) {
    const searchFilter = buildAccentInsensitiveOrFilter(['fullName', 'maGV', 'email'], query.search);
    if (searchFilter) filter.$or = searchFilter.$or;
  }
  return paginate(GiangVien, filter, pagination, [
    { path: 'khoaId', select: 'code name' },
    { path: 'boMonId', select: 'code name' },
  ]);
};

export const createGiangVien = async (data) => {
  const boMon = await BoMon.findById(data.boMonId);
  if (!boMon) throw new ValidationError('Bộ môn không tồn tại');
  assertNonBlankText(data.maGV, 'Mã GV');
  assertNonBlankText(data.fullName, 'Họ tên');
  const maGV = normalizeOrgCode(data.maGV);
  const fullName = data.fullName.trim();
  assertMaxLengthOrgCode(maGV, 'Mã GV');
  assertMaxLength(fullName, 'Họ tên');
  assertValidOrgCode(maGV, 'Mã GV');
  assertValidOrgName(fullName, 'Họ tên');

  const exists = await GiangVien.findOne({ maGV });
  if (exists) {
    throw new ValidationError(`Mã GV ${maGV} đã tồn tại`);
  }

  const email = data.email != null ? String(data.email).trim().toLowerCase() : '';
  assertNonBlankText(data.email, 'Email');
  assertStandardEmail(email);
  await assertUniqueOrgEmail(email);
  const phone = assertValidPhoneIfProvided(data.phone);
  const doc = await GiangVien.create({
    ...data,
    maGV,
    fullName,
    email,
    phone,
    khoaId: data.khoaId || boMon.khoaId,
  });
  await syncUserFromGiangVien(doc);
  return doc;
};

export const updateGiangVien = async (id, data) => {
  const current = await GiangVien.findById(id).select('userId');
  if (!current) throw new NotFoundError('Không tìm thấy giảng viên');

  const payload = { ...data };
  if (payload.fullName != null) {
    assertNonBlankText(payload.fullName, 'Họ tên');
    payload.fullName = payload.fullName.trim();
    assertMaxLength(payload.fullName, 'Họ tên');
    assertValidOrgName(payload.fullName, 'Họ tên');
  }
  if (payload.email != null) {
    assertNonBlankText(payload.email, 'Email');
    payload.email = String(payload.email).trim().toLowerCase();
    assertStandardEmail(payload.email);
    await assertUniqueOrgEmail(payload.email, {
      excludeGiangVienId: id,
      excludeUserId: current.userId,
    });
  }
  if (payload.phone != null) {
    payload.phone = assertValidPhoneIfProvided(payload.phone);
  }
  const doc = await GiangVien.findByIdAndUpdate(id, payload, { new: true, runValidators: true })
    .populate('khoaId', 'code name')
    .populate('boMonId', 'code name');
  if (!doc) throw new NotFoundError('Không tìm thấy giảng viên');
  await syncUserFromGiangVien(doc);
  return doc;
};

export const deleteGiangVien = (id) => softDelete(GiangVien, id);

const resolveBoMonForImport = async (fields, defaults = {}) => {
  if (defaults.boMonId) {
    const fromDefault = await BoMon.findOne({ _id: defaults.boMonId, isActive: true });
    if (fromDefault) return fromDefault;
  }

  let khoa = null;
  if (fields.khoaCode) {
    khoa = await Khoa.findOne({ code: fields.khoaCode, isActive: true });
  } else if (defaults.khoaId) {
    khoa = await Khoa.findOne({ _id: defaults.khoaId, isActive: true });
  } else if (fields.khoaName) {
    const khoas = await Khoa.find({ isActive: true });
    khoa = findEntityByNormalizedName(khoas, fields.khoaName);
    if (!khoa) {
      khoa = await Khoa.findOne({
        name: { $regex: new RegExp(escapeRegex(fields.khoaName), 'i') },
        isActive: true,
      });
    }
  }

  if (fields.boMonCode) {
    if (khoa) {
      const scoped = await BoMon.findOne({ khoaId: khoa._id, code: fields.boMonCode, isActive: true });
      if (scoped) return scoped;
    }
    const global = await BoMon.findOne({ code: fields.boMonCode, isActive: true });
    if (global) return global;
  }

  if (fields.boMonName) {
    const filter = { isActive: true };
    if (khoa) filter.khoaId = khoa._id;
    const boMons = await BoMon.find(filter);
    const matched = findEntityByNormalizedName(boMons, fields.boMonName);
    if (matched) return matched;

    if (khoa) {
      const allBoMons = await BoMon.find({ isActive: true });
      return findEntityByNormalizedName(allBoMons, fields.boMonName);
    }
  }

  return null;
};

export const importGiangViens = async (buffer, defaults = {}) => {
  const { rows, detectedHeaders, headerRow } = parseRows(buffer);
  const results = { success: 0, errors: [], detectedHeaders, headerRow };

  for (let i = 0; i < rows.length; i++) {
    const map = toRowMap(rows[i]);
    if (isEmptyRow(map)) continue;
    const fields = giangVienRowFields(map);

    if (!fields.maGV || !fields.fullName) {
      pushImportError(results, headerRow + i + 1, 'MISSING_FIELDS', 'Thiếu mã GV hoặc họ tên');
      continue;
    }

    const email = fields.email?.trim().toLowerCase() ?? '';
    if (!email) {
      pushImportError(results, headerRow + i + 1, 'MISSING_FIELDS', 'Thiếu email');
      continue;
    }

    const boMon = await resolveBoMonForImport(fields, defaults);
    if (!boMon) {
      pushImportError(results, headerRow + i + 1, 'MISSING_BOMON', 'Chưa có bộ môn trong hệ thống', {
        name: fields.boMonName || fields.boMonCode,
      });
      continue;
    }

    try {
      assertMaxLengthOrgCode(fields.maGV, 'Mã GV');
      assertValidOrgCode(fields.maGV, 'Mã GV');
      const fullName = fields.fullName.trim();
      assertMaxLength(fullName, 'Họ tên');
      assertValidOrgName(fullName, 'Họ tên');
      assertStandardEmail(email);
      const existingGv = await GiangVien.findOne({ maGV: fields.maGV });
      await assertUniqueOrgEmail(email, { excludeGiangVienId: existingGv?._id });
      const phone = assertValidPhoneIfProvided(fields.phone);
      const gv = await GiangVien.findOneAndUpdate(
        { maGV: fields.maGV },
        {
          maGV: fields.maGV,
          fullName,
          email,
          phone,
          khoaId: boMon.khoaId,
          boMonId: boMon._id,
          isActive: true,
        },
        { upsert: true, new: true },
      );
      await syncUserFromGiangVien(gv);
      results.success++;
    } catch (err) {
      results.errors.push({ row: headerRow + i + 1, message: err.message });
    }
  }

  if (results.success === 0 && results.errors.length > 1) {
    const firstMsg = results.errors[0].message;
    if (results.errors.every((e) => e.message === firstMsg)) {
      results.errors = [{ row: results.errors[0].row, message: `${firstMsg} (${results.errors.length} dòng)` }];
    }
  }

  return results;
};

// ─── Quyền ───
export const getQuyens = (query, pagination) => {
  const filter = {};
  if (query.isActive !== 'all') filter.isActive = query.isActive !== 'false';
  if (query.search) {
    const searchFilter = buildAccentInsensitiveOrFilter(['name', 'code'], query.search);
    if (searchFilter) filter.$or = searchFilter.$or;
  }
  return paginate(Quyen, filter, pagination);
};

export const getAllQuyens = () => Quyen.find({ isActive: true }).sort({ name: 1 });

export const createQuyen = (data) => Quyen.create(data);

export const updateQuyen = async (id, data) => {
  const doc = await Quyen.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!doc) throw new NotFoundError('Không tìm thấy quyền');
  return doc;
};

export const deleteQuyen = (id) => softDelete(Quyen, id);

// ─── Gán quyền GV ───
export const getGiangVienQuyens = (query, pagination) => {
  const filter = {};
  if (query.giangVienId) filter.giangVienId = query.giangVienId;
  if (query.isActive !== 'all') filter.isActive = query.isActive !== 'false';
  return paginate(GiangVienQuyen, filter, pagination, [
    { path: 'giangVienId', select: 'maGV fullName' },
    { path: 'quyenId', select: 'code name' },
    { path: 'khoaId', select: 'code name' },
    { path: 'boMonId', select: 'code name' },
  ]);
};

export const assignGiangVienQuyen = async (data) => {
  const gv = await GiangVien.findById(data.giangVienId);
  const quyen = await Quyen.findById(data.quyenId);
  if (!gv) throw new ValidationError('Giảng viên không tồn tại');
  if (!quyen) throw new ValidationError('Quyền không tồn tại');
  return GiangVienQuyen.create({
    giangVienId: data.giangVienId,
    quyenId: data.quyenId,
    khoaId: data.khoaId || gv.khoaId,
    boMonId: data.boMonId || gv.boMonId,
  });
};

export const revokeGiangVienQuyen = async (id) => {
  const doc = await GiangVienQuyen.findByIdAndUpdate(id, { isActive: false }, { new: true });
  if (!doc) throw new NotFoundError('Không tìm thấy bản ghi phân quyền');
  return doc;
};
