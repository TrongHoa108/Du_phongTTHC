import LoaiDon from './LoaiDon.model.js';
import { parsePagination, buildPaginationMeta } from '../../shared/utils/pagination.js';
import path from 'path';
import { cloudinary, isCloudinaryConfigured } from '../../config/cloudinary.js';
import fs from 'fs';
import axios from 'axios';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const hasVietnamese = (s) => /[À-ỹĐđ]/.test(s || '');
const looksMojibake = (s) =>
  /Ä|Æ |Ã.|Â.|â€|â€™|á»|táº|giá»|thá»|Máº|ĐÆ|»|°|¬|ÃĐ|Ã»|Ãº/.test(s || '');

const decodeUploadFileName = (name) => {
  if (!name || typeof name !== 'string') return 'mau-bieu-mau';
  const tryLatin1ToUtf8 = (raw) => {
    try {
      const decoded = Buffer.from(raw, 'latin1').toString('utf8');
      if (decoded.includes('\uFFFD')) return null;
      return decoded;
    } catch {
      return null;
    }
  };
  if (looksMojibake(name) || !hasVietnamese(name)) {
    const once = tryLatin1ToUtf8(name);
    if (once && hasVietnamese(once) && !looksMojibake(once)) return once;
    if (once && looksMojibake(once)) {
      const twice = tryLatin1ToUtf8(once);
      if (twice && hasVietnamese(twice) && !looksMojibake(twice)) return twice;
    }
  }
  return name;
};

const fixTenDonDisplay = (tenDon) => decodeUploadFileName(tenDon);

const fixOriginalFileName = (originalFileName, tenDon) => {
  const ext = path.extname(originalFileName || '') || '.docx';
  const cleanTenDon = fixTenDonDisplay(tenDon);
  const fixed = decodeUploadFileName(originalFileName);
  if (
    cleanTenDon &&
    (looksMojibake(originalFileName || '') ||
      looksMojibake(fixed) ||
      (!hasVietnamese(fixed) && hasVietnamese(cleanTenDon)))
  ) {
    return cleanTenDon.endsWith(ext) ? cleanTenDon : `${cleanTenDon}${ext}`;
  }
  return fixed || `${cleanTenDon || 'mau-bieu-mau'}${ext}`;
};

const normalizeLoaiDon = (item) => {
  const obj = item.toObject ? item.toObject() : item;
  const tenDon = fixTenDonDisplay(obj.tenDon);
  return {
    ...obj,
    tenDon,
    originalFileName: fixOriginalFileName(obj.originalFileName, tenDon),
  };
};

const uploadDocxToCloudinary = (buffer, originalName) =>
  new Promise((resolve, reject) => {
    const safeBase =
      path
        .parse(originalName)
        .name.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\-]+/g, '_')
        .replace(/_+/g, '_')
        .slice(0, 80) || 'template';
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: 'word-templates',
        public_id: `${safeBase}-${Date.now()}`,
        format: 'docx',
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );
    stream.end(buffer);
  });

const getCloudinaryPublicIdFromUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^/.]+)?$/);
  return match ? match[1] : null;
};

const isRemoteUrl = (value) => /^https?:\/\//i.test(String(value || ''));

const cleanupTempFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // ignore
  }
};

class LoaiDonController {
  /** Admin upload mẫu Word gốc — không parse field, giữ nguyên file */
  async import(req, res) {
    const tempPath = req.file?.path;
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn file Word' });
      }
      if (req.file.mimetype && req.file.mimetype !== DOCX_MIME) {
        await cleanupTempFile(tempPath);
        return res.status(400).json({ success: false, message: 'Chỉ hỗ trợ file DOCX' });
      }
      if (!isCloudinaryConfigured()) {
        await cleanupTempFile(tempPath);
        return res.status(500).json({
          success: false,
          message: 'Cloudinary chưa được cấu hình. Kiểm tra CLOUDINARY_* trong .env',
        });
      }

      const buffer = await fs.promises.readFile(tempPath);
      const bodyTenDon =
        typeof req.body?.tenDon === 'string' && req.body.tenDon.trim()
          ? req.body.tenDon.trim()
          : '';
      let originalName = decodeUploadFileName(req.file.originalname);
      if (looksMojibake(originalName) && bodyTenDon) {
        const ext = path.extname(req.file.originalname || '') || '.docx';
        originalName = bodyTenDon.endsWith(ext) ? bodyTenDon : `${bodyTenDon}${ext}`;
      }
      const tenDon = bodyTenDon || path.parse(originalName).name;
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';

      const uploadResult = await uploadDocxToCloudinary(buffer, originalName);

      const loaiDon = await LoaiDon.create({
        tenDon,
        templateFile: uploadResult.secure_url,
        sourceType: 'imported_word',
        originalFileName: originalName,
        description: description || undefined,
      });

      await cleanupTempFile(tempPath);

      return res.json({
        success: true,
        data: loaiDon,
        message: 'Đã lưu mẫu Word gốc. Sinh viên sẽ tải về, điền bằng Word và nộp lại.',
      });
    } catch (error) {
      await cleanupTempFile(tempPath);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  /** Tải mẫu Word gốc */
  async downloadTemplate(req, res) {
    try {
      const loaiDon = await LoaiDon.findById(req.params.id);
      if (!loaiDon) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy mẫu' });
      }
      if (!loaiDon.templateFile) {
        return res.status(404).json({ success: false, message: 'Không có file mẫu' });
      }

      const filename = fixOriginalFileName(
        loaiDon.originalFileName,
        fixTenDonDisplay(loaiDon.tenDon),
      );

      if (isRemoteUrl(loaiDon.templateFile)) {
        const response = await axios.get(loaiDon.templateFile, {
          responseType: 'arraybuffer',
          timeout: 60000,
        });
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        );
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
        return res.send(Buffer.from(response.data));
      }

      if (!fs.existsSync(loaiDon.templateFile)) {
        return res.status(404).json({ success: false, message: 'File mẫu không tồn tại' });
      }
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      );
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
      return res.sendFile(path.resolve(loaiDon.templateFile));
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async getAll(req, res) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const search = req.query.search || '';
      const query = {};
      if (search) query.tenDon = { $regex: search, $options: 'i' };

      const [data, total] = await Promise.all([
        LoaiDon.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
        LoaiDon.countDocuments(query),
      ]);

      const normalized = data.map((item) => normalizeLoaiDon(item));

      return res.json({
        success: true,
        data: normalized,
        pagination: buildPaginationMeta(total, page, limit),
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async getById(req, res) {
    try {
      const loaiDon = await LoaiDon.findById(req.params.id);
      if (!loaiDon) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy mẫu' });
      }
      const data = normalizeLoaiDon(loaiDon);
      return res.json({ success: true, data });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async update(req, res) {
    try {
      const { tenDon, description } = req.body;
      const loaiDon = await LoaiDon.findById(req.params.id);
      if (!loaiDon) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy mẫu' });
      }
      if (tenDon !== undefined) loaiDon.tenDon = tenDon;
      if (description !== undefined) loaiDon.description = description;
      await loaiDon.save();
      return res.json({ success: true, message: 'Cập nhật thành công', data: loaiDon });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async delete(req, res) {
    try {
      const loaiDon = await LoaiDon.findById(req.params.id);
      if (!loaiDon) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy mẫu' });
      }
      if (loaiDon.templateFile) {
        if (isRemoteUrl(loaiDon.templateFile) && isCloudinaryConfigured()) {
          const publicId = getCloudinaryPublicIdFromUrl(loaiDon.templateFile);
          if (publicId) {
            await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' }).catch(() => {});
          }
        } else if (fs.existsSync(loaiDon.templateFile)) {
          await fs.promises.unlink(loaiDon.templateFile).catch(() => {});
        }
      }
      await LoaiDon.findByIdAndDelete(req.params.id);
      return res.json({ success: true, message: 'Xóa mẫu thành công' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new LoaiDonController();
