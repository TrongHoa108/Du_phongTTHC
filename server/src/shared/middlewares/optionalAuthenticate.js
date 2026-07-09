import jwt from 'jsonwebtoken';
import config from '../../config/index.js';

/** Gắn req.user nếu có Bearer token hợp lệ; không chặn request nếu thiếu token. */
export const optionalAuthenticate = (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next();
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = decoded;
  } catch {
    // Bỏ qua token không hợp lệ — endpoint vẫn chạy ở chế độ khách
  }

  return next();
};
