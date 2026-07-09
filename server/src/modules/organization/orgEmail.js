import SinhVien from './models/sinhVien.model.js';
import GiangVien from './models/giangVien.model.js';
import { ValidationError } from '../../shared/errors/AppError.js';

export const assertUniqueOrgEmail = async (email, { excludeSinhVienId, excludeGiangVienId } = {}) => {
  const normalized = String(email).trim().toLowerCase();
  const sinhVienFilter = { email: normalized };
  const giangVienFilter = { email: normalized };

  if (excludeSinhVienId) {
    sinhVienFilter._id = { $ne: excludeSinhVienId };
  }
  if (excludeGiangVienId) {
    giangVienFilter._id = { $ne: excludeGiangVienId };
  }

  const [sinhVien, giangVien] = await Promise.all([
    SinhVien.findOne(sinhVienFilter).select('_id'),
    GiangVien.findOne(giangVienFilter).select('_id'),
  ]);

  if (sinhVien || giangVien) {
    throw new ValidationError(`Email ${normalized} đã được sử dụng`);
  }
};
