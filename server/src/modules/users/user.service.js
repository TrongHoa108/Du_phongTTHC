import { OAuth2Client } from 'google-auth-library';
import * as userRepository from './user.repository.js';
import { comparePassword, hashPassword } from '../../shared/utils/hashPassword.js';
import { NotFoundError, ForbiddenError, ValidationError } from '../../shared/errors/AppError.js';
import { buildPaginationMeta } from '../../shared/utils/pagination.js';
import { assertCtutEmail, assertStandardEmail } from '../../shared/validators/ctutEmail.js';
import { assertValidPhoneIfProvided } from '../../shared/validators/phoneText.js';
import { ROLES } from '../../config/roles.js';
import config from '../../config/index.js';
import { cloudinary, isCloudinaryConfigured } from '../../config/cloudinary.js';

const googleClient = new OAuth2Client();

const assertEmailByRole = (email, role) => {
  if (role === ROLES.STUDENT) {
    assertCtutEmail(email);
    return;
  }
  assertStandardEmail(email);
};

const formatAccountUser = (user) => {
  const data = typeof user?.toObject === 'function' ? user.toObject() : { ...user };
  delete data.password;
  delete data.refreshToken;
  delete data.googleSub;
  delete data.avatarPublicId;
  delete data.signatureImagePublicId;
  return {
    ...data,
    avatar: data.avatar || '',
    signatureImageUrl: data.signatureImageUrl || '',
    googleLinked: Boolean(data.googleLinkedAt),
    googleEmail: data.googleEmail || '',
    googlePicture: data.googlePicture || '',
    googleLinkedAt: data.googleLinkedAt || null,
  };
};

export const getAll = async (query, pagination) => {
  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.search) {
    filter.$or = [
      { fullName: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
      { department: { $regex: query.search, $options: 'i' } },
      { faculty: { $regex: query.search, $options: 'i' } },
      { studentId: { $regex: query.search, $options: 'i' } },
    ];
  }
  if (query.isActive !== undefined && query.isActive !== '') {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }

  const [data, total] = await Promise.all([
    userRepository.findAll(filter, pagination),
    userRepository.count(filter),
  ]);

  return { data, meta: buildPaginationMeta(total, pagination.page, pagination.limit) };
};

export const getById = async (id) => {
  const user = await userRepository.findById(id);
  if (!user) throw new NotFoundError('User not found');
  return user;
};

export const getMe = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');
  return formatAccountUser(user);
};

export const create = async (data) => {
  assertEmailByRole(data.email, data.role);
  const phone = assertValidPhoneIfProvided(data.phone);
  const hashedPassword = await hashPassword(data.password);
  return userRepository.create({ ...data, phone, password: hashedPassword });
};

export const update = async (id, data) => {
  const existing = await userRepository.findById(id);
  if (!existing) throw new NotFoundError('User not found');
  if (data.password) {
    data.password = await hashPassword(data.password);
  }
  if (data.phone != null) {
    data.phone = assertValidPhoneIfProvided(data.phone);
  }
  if (data.email != null) {
    assertEmailByRole(data.email, data.role || existing.role);
  }
  const user = await userRepository.update(id, data);
  if (!user) throw new NotFoundError('User not found');
  return user;
};

export const updateStatus = async (id, isActive) => {
  const existing = await userRepository.findById(id);
  if (!existing) throw new NotFoundError('User not found');
  if (existing.role === ROLES.ADMIN) {
    throw new ForbiddenError('Không thể thay đổi trạng thái hoạt động của tài khoản quản trị viên');
  }

  const user = await userRepository.update(id, { isActive });
  if (!user) throw new NotFoundError('User not found');
  return user;
};

export const remove = async (id) => {
  const user = await userRepository.remove(id);
  if (!user) throw new NotFoundError('User not found');
  return user;
};

const sanitizeProfilePayload = (data) => {
  const allowed = ['fullName', 'phone', 'avatar', 'dateOfBirth', 'gender', 'address'];
  return allowed.reduce((acc, key) => {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      acc[key] = data[key];
    }
    return acc;
  }, {});
};

export const updateMe = async (userId, data) => {
  const payload = sanitizeProfilePayload(data);
  if (Object.keys(payload).length === 0) {
    throw new ValidationError('Không có thông tin hợp lệ để cập nhật');
  }

  if ('fullName' in payload && !String(payload.fullName || '').trim()) {
    throw new ValidationError('Họ và tên không được để trống');
  }

  if ('phone' in payload) {
    payload.phone = assertValidPhoneIfProvided(payload.phone);
  }

  const user = await userRepository.updateMe(userId, payload);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');
  return formatAccountUser(user);
};

export const changeMyPassword = async (userId, data) => {
  const { currentPassword, newPassword, confirmPassword } = data;

  if (!currentPassword || !newPassword || !confirmPassword) {
    throw new ValidationError('Vui lòng nhập đầy đủ thông tin đổi mật khẩu');
  }

  if (newPassword.length < 8) {
    throw new ValidationError('Mật khẩu mới phải có ít nhất 8 ký tự');
  }

  if (newPassword !== confirmPassword) {
    throw new ValidationError('Xác nhận mật khẩu mới không khớp');
  }

  const user = await userRepository.findByIdWithPassword(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');

  const isMatch = await comparePassword(currentPassword, user.password);
  if (!isMatch) {
    throw new ValidationError('Sai mật khẩu');
  }

  const sameAsCurrent = await comparePassword(newPassword, user.password);
  if (sameAsCurrent) {
    throw new ValidationError('Mật khẩu mới phải khác mật khẩu hiện tại');
  }

  const hashedPassword = await hashPassword(newPassword);
  await userRepository.update(userId, { password: hashedPassword });
  return { success: true };
};

const uploadAvatarToCloudinary = (buffer, userId) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'pm_tthc/avatars',
        public_id: `user-${userId}-${Date.now()}`,
        resource_type: 'image',
        overwrite: true,
        transformation: [
          { width: 400, height: 400, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });

export const uploadMyAvatar = async (userId, file) => {
  if (!isCloudinaryConfigured()) {
    throw new ValidationError('Cloudinary chưa được cấu hình trên server');
  }
  if (!file) {
    throw new ValidationError('Vui lòng chọn ảnh đại diện');
  }

  const user = await userRepository.findByIdWithAvatarMeta(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');

  const result = await uploadAvatarToCloudinary(file.buffer, userId);

  if (user.avatarPublicId && user.avatarPublicId !== result.public_id) {
    await cloudinary.uploader.destroy(user.avatarPublicId, { resource_type: 'image' });
  }

  const updated = await userRepository.updateMe(userId, {
    avatar: result.secure_url,
    avatarPublicId: result.public_id,
  });
  return formatAccountUser(updated);
};

export const deleteMyAvatar = async (userId) => {
  if (!isCloudinaryConfigured()) {
    throw new ValidationError('Cloudinary chưa được cấu hình trên server');
  }

  const user = await userRepository.findByIdWithAvatarMeta(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');

  if (user.avatarPublicId) {
    await cloudinary.uploader.destroy(user.avatarPublicId, { resource_type: 'image' });
  }

  const updated = await userRepository.updateMe(userId, {
    avatar: '',
    avatarPublicId: null,
  });
  return formatAccountUser(updated);
};

const uploadSignatureToCloudinary = (buffer, userId) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'pm_tthc/signatures',
        public_id: `sig-${userId}-${Date.now()}`,
        resource_type: 'image',
        overwrite: true,
        transformation: [
          { width: 600, height: 250, crop: 'fit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });

export const uploadMySignatureImage = async (userId, file) => {
  if (!isCloudinaryConfigured()) {
    throw new ValidationError('Cloudinary chưa được cấu hình trên server');
  }
  if (!file) {
    throw new ValidationError('Vui lòng chọn ảnh chữ ký');
  }

  const user = await userRepository.findByIdWithSignatureMeta(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');

  const result = await uploadSignatureToCloudinary(file.buffer, userId);

  if (user.signatureImagePublicId && user.signatureImagePublicId !== result.public_id) {
    await cloudinary.uploader.destroy(user.signatureImagePublicId, { resource_type: 'image' });
  }

  const updated = await userRepository.updateMe(userId, {
    signatureImageUrl: result.secure_url,
    signatureImagePublicId: result.public_id,
  });
  return formatAccountUser(updated);
};

export const deleteMySignatureImage = async (userId) => {
  if (!isCloudinaryConfigured()) {
    throw new ValidationError('Cloudinary chưa được cấu hình trên server');
  }

  const user = await userRepository.findByIdWithSignatureMeta(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');

  if (user.signatureImagePublicId) {
    await cloudinary.uploader.destroy(user.signatureImagePublicId, { resource_type: 'image' });
  }

  const updated = await userRepository.updateMe(userId, {
    signatureImageUrl: '',
    signatureImagePublicId: null,
  });
  return formatAccountUser(updated);
};

const verifyGoogleIdentity = async (idToken) => {
  if (!config.google.clientId) {
    throw new ValidationError('Liên kết Google chưa được cấu hình trên hệ thống');
  }
  if (!idToken || typeof idToken !== 'string') {
    throw new ValidationError('Thiếu thông tin xác thực Google');
  }

  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: config.google.clientId,
  });
  const payload = ticket.getPayload();

  if (!payload?.sub || !payload?.email) {
    throw new ValidationError('Không đọc được thông tin tài khoản Google');
  }
  if (!payload.email_verified) {
    throw new ValidationError('Email Google chưa được xác minh');
  }

  const email = payload.email.toLowerCase().trim();
  assertStandardEmail(email);

  return {
    sub: payload.sub,
    email,
    picture: payload.picture || '',
  };
};

export const linkGoogleAccount = async (userId, { idToken }) => {
  const user = await userRepository.findByIdWithGoogleMeta(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');

  const googleIdentity = await verifyGoogleIdentity(idToken);
  assertEmailByRole(googleIdentity.email, user.role);
  if (googleIdentity.email !== user.email) {
    throw new ValidationError('Email Google phải trùng với email tài khoản trong hệ thống');
  }

  const updated = await userRepository.updateMe(userId, {
    googleSub: googleIdentity.sub,
    googleEmail: googleIdentity.email,
    googlePicture: googleIdentity.picture,
    googleLinkedAt: new Date(),
  });
  return formatAccountUser(updated);
};

export const unlinkGoogleAccount = async (userId) => {
  const user = await userRepository.findByIdWithGoogleMeta(userId);
  if (!user) throw new NotFoundError('Không tìm thấy tài khoản');
  if (!user.googleSub || !user.googleLinkedAt) {
    throw new ValidationError('Tài khoản chưa liên kết Google');
  }

  const updated = await userRepository.unlinkGoogleMeta(userId);
  return formatAccountUser(updated);
};

