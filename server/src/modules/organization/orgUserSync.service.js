import User from '../users/user.model.js';
import Khoa from './models/khoa.model.js';
import BoMon from './models/boMon.model.js';
import SinhVien from './models/sinhVien.model.js';
import GiangVien from './models/giangVien.model.js';
import { hashPassword } from '../../shared/utils/hashPassword.js';
import { ROLES } from '../../config/roles.js';
import { ValidationError } from '../../shared/errors/AppError.js';

export const ORG_SYNC_DEFAULT_PASSWORD = 'Pmtthc@123';

const loadOrgNames = async (khoaId, boMonId) => {
  const [khoa, boMon] = await Promise.all([
    khoaId ? Khoa.findById(khoaId).select('name') : null,
    boMonId ? BoMon.findById(boMonId).select('name') : null,
  ]);
  return {
    faculty: khoa?.name || '',
    department: boMon?.name || '',
  };
};

const findLinkedUser = async ({ email, sinhVienId, giangVienId, studentId }) => {
  if (sinhVienId) {
    const bySinhVien = await User.findOne({ sinhVienId });
    if (bySinhVien) return bySinhVien;
  }
  if (giangVienId) {
    const byGiangVien = await User.findOne({ giangVienId });
    if (byGiangVien) return byGiangVien;
  }
  if (studentId) {
    const byStudentId = await User.findOne({ studentId: String(studentId).trim() });
    if (byStudentId) return byStudentId;
  }
  if (email) {
    return User.findOne({ email: String(email).trim().toLowerCase() });
  }
  return null;
};

const assertCanSyncUser = (existingUser, { expectedRole, sinhVienId, giangVienId }) => {
  if (!existingUser) return;

  if (
    sinhVienId &&
    existingUser.sinhVienId &&
    existingUser.sinhVienId.toString() !== String(sinhVienId)
  ) {
    throw new ValidationError('Email đã được sử dụng bởi tài khoản sinh viên khác');
  }

  if (
    giangVienId &&
    existingUser.giangVienId &&
    existingUser.giangVienId.toString() !== String(giangVienId)
  ) {
    throw new ValidationError('Email đã được sử dụng bởi tài khoản giảng viên khác');
  }

  if (existingUser.role === ROLES.ADMIN) {
    throw new ValidationError('Email đã được sử dụng bởi tài khoản quản trị');
  }

  const linkedToSameOrg =
    (sinhVienId && existingUser.sinhVienId?.toString() === String(sinhVienId)) ||
    (giangVienId && existingUser.giangVienId?.toString() === String(giangVienId));

  if (!linkedToSameOrg && existingUser.role !== expectedRole) {
    throw new ValidationError('Email đã được sử dụng bởi tài khoản khác trong hệ thống');
  }
};

const upsertUser = async (existingUser, payload, { unsetFields = [] } = {}) => {
  if (existingUser) {
    const updateDoc = { ...payload };
    if (unsetFields.length > 0) {
      updateDoc.$unset = unsetFields.reduce((acc, field) => {
        acc[field] = 1;
        delete updateDoc[field];
        return acc;
      }, {});
    }
    return User.findByIdAndUpdate(existingUser._id, updateDoc, {
      new: true,
      runValidators: true,
    });
  }

  const hashedPassword = await hashPassword(ORG_SYNC_DEFAULT_PASSWORD);
  return User.create({
    ...payload,
    password: hashedPassword,
  });
};

export const syncUserFromSinhVien = async (sinhVienDoc) => {
  if (!sinhVienDoc?.email || sinhVienDoc.isActive === false) return null;

  const sinhVienId = sinhVienDoc._id;
  const email = String(sinhVienDoc.email).trim().toLowerCase();
  const existingUser = await findLinkedUser({
    email,
    sinhVienId,
    studentId: sinhVienDoc.maSV,
  });
  assertCanSyncUser(existingUser, { expectedRole: ROLES.STUDENT, sinhVienId });
  const resolvedEmail = existingUser?.email || email;

  const { faculty, department } = await loadOrgNames(sinhVienDoc.khoaId, sinhVienDoc.boMonId);
  const user = await upsertUser(
    existingUser,
    {
      email: resolvedEmail,
      fullName: sinhVienDoc.fullName,
      role: ROLES.STUDENT,
      studentId: sinhVienDoc.maSV,
      phone: sinhVienDoc.phone || '',
      khoaId: sinhVienDoc.khoaId,
      boMonId: sinhVienDoc.boMonId,
      lopId: sinhVienDoc.lopId,
      sinhVienId,
      giangVienId: null,
      faculty,
      department,
      isActive: true,
    },
    { unsetFields: ['giangVienId'] },
  );

  if (!sinhVienDoc.userId || sinhVienDoc.userId.toString() !== user._id.toString()) {
    await SinhVien.findByIdAndUpdate(sinhVienId, { userId: user._id });
  }

  return user;
};

export const syncUserFromGiangVien = async (giangVienDoc) => {
  if (!giangVienDoc?.email || giangVienDoc.isActive === false) return null;

  const giangVienId = giangVienDoc._id;
  const email = String(giangVienDoc.email).trim().toLowerCase();
  const existingUser = await findLinkedUser({ email, giangVienId });
  assertCanSyncUser(existingUser, { expectedRole: ROLES.LECTURER, giangVienId });

  const { faculty, department } = await loadOrgNames(giangVienDoc.khoaId, giangVienDoc.boMonId);
  const user = await upsertUser(
    existingUser,
    {
      email,
      fullName: giangVienDoc.fullName,
      role: ROLES.LECTURER,
      phone: giangVienDoc.phone || '',
      khoaId: giangVienDoc.khoaId,
      boMonId: giangVienDoc.boMonId,
      lopId: null,
      sinhVienId: null,
      giangVienId,
      faculty,
      department,
      isActive: true,
    },
    { unsetFields: ['studentId', 'lopId', 'sinhVienId'] },
  );

  if (!giangVienDoc.userId || giangVienDoc.userId.toString() !== user._id.toString()) {
    await GiangVien.findByIdAndUpdate(giangVienId, { userId: user._id });
  }

  return user;
};
