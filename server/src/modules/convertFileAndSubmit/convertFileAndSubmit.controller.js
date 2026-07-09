import fs from 'fs';
import path from 'path';
import axios from 'axios';
import libre from 'libreoffice-convert';
import GeneratedFile from './GeneratedFile.model.js';
import LoaiDon from '../importForms/LoaiDon.model.js';
import { Submission } from '../forms/form.model.js';
import * as workflowService from '../workflows/workflow.service.js';
import { cloudinary, isCloudinaryConfigured } from '../../config/cloudinary.js';

const ALLOWED_MIME = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/pdf',
]);

const isRemoteUrl = (value) => /^https?:\/\//i.test(String(value || ''));

const stripStoredPrefix = (fileName = '') => fileName.replace(/^\d+_/, '');

const getSafeDownloadName = async (fileUrl) => {
  const generated = await GeneratedFile.findOne({ duongDanFile: fileUrl }).select(
    'originalFileName tenDon fileMimeType',
  );
  if (generated) {
    const ext =
      path.extname(generated.originalFileName || '') ||
      (generated.fileMimeType === 'application/pdf' ? '.pdf' : '.docx');
    return generated.originalFileName || `${generated.tenDon || 'tai-lieu'}${ext}`;
  }

  const submission = await Submission.findOne({ exportedFilePath: fileUrl })
    .select('exportedFileName exportedFileMimeType')
    .populate('formId', 'code name');
  if (submission) {
    const cleaned = stripStoredPrefix(submission.exportedFileName || '');
    if (cleaned) return cleaned;
    const ext = submission.exportedFileMimeType === 'application/pdf' ? '.pdf' : '.docx';
    return `${submission.formId?.code || submission.formId?.name || 'tai-lieu'}${ext}`;
  }

  return stripStoredPrefix(path.basename(fileUrl || 'tai-lieu'));
};

const setDownloadHeaders = (res, contentType, fileName, disposition = 'attachment') => {
  res.setHeader('Content-Type', contentType);
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  );
};

async function cleanupTempFile(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // ignore
  }
}

async function convertDocxToPdf(buffer) {
  return new Promise((resolve, reject) => {
    libre.convert(buffer, '.pdf', undefined, (err, done) => {
      if (err) return reject(err);
      resolve(done);
    });
  });
}

class ConvertFileAndSubmitController {
  /** Sinh viên nộp file Word/PDF đã điền offline */
  submitFilled = async (req, res, next) => {
    const tempPath = req.file?.path;
    try {
      const { loaiDonId, tenNguoiGui } = req.body;
      if (!loaiDonId) {
        await cleanupTempFile(tempPath);
        return res.status(400).json({ success: false, message: 'Thiếu loaiDonId' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn file đã điền' });
      }
      if (req.file.mimetype && !ALLOWED_MIME.has(req.file.mimetype)) {
        await cleanupTempFile(tempPath);
        return res.status(400).json({
          success: false,
          message: 'Chỉ chấp nhận file .docx hoặc .pdf',
        });
      }

      const loaiDon = await LoaiDon.findById(loaiDonId);
      if (!loaiDon) {
        await cleanupTempFile(tempPath);
        return res.status(404).json({ success: false, message: 'Không tìm thấy mẫu biểu mẫu' });
      }

      const buffer = await fs.promises.readFile(tempPath);
      const originalName = req.file.originalname || 'don-da-dien.docx';
      const saveDir = path.join(import.meta.dirname, '../../generated-files');
      if (!fs.existsSync(saveDir)) fs.mkdirSync(saveDir, { recursive: true });

      const storedName = `${Date.now()}_${originalName.replace(/[^\w.\-àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđĐ\s]/gi, '_')}`;
      const filePath = path.join(saveDir, storedName);
      await fs.promises.writeFile(filePath, buffer);

      const sender =
        (typeof tenNguoiGui === 'string' && tenNguoiGui.trim()) ||
        req.user?.fullName ||
        'Người nộp';

      const file = await GeneratedFile.create({
        tenDon: loaiDon.tenDon,
        tenNguoiGui: sender,
        duongDanFile: filePath,
        trangThai: 'cho_duyet',
        submittedBy: req.user?.id,
        loaiDonId: loaiDon._id,
        sourceType: 'uploaded',
        originalFileName: originalName,
        fileMimeType: req.file.mimetype,
      });

      if (req.user?.id) {
        await workflowService.startWorkflowForGeneratedFile(file._id, req.user.id);
      }

      await cleanupTempFile(tempPath);

      return res.status(201).json({
        success: true,
        message: 'Nộp đơn thành công',
        data: file,
      });
    } catch (error) {
      await cleanupTempFile(tempPath);
      next(error);
    }
  };

  async saveGeneratedFile(buffer, outputFileName, tenDon, tenNguoiGui, userId, loaiDonId, meta = {}) {
    const saveDir = path.join(import.meta.dirname, '../../generated-files');
    if (!fs.existsSync(saveDir)) fs.mkdirSync(saveDir, { recursive: true });

    const fileName = `${Date.now()}_${outputFileName}`;
    const filePath = path.join(saveDir, fileName);
    fs.writeFileSync(filePath, buffer);

    const file = await GeneratedFile.create({
      tenDon,
      tenNguoiGui,
      duongDanFile: filePath,
      trangThai: 'cho_duyet',
      submittedBy: userId || undefined,
      loaiDonId: loaiDonId || undefined,
      sourceType: meta.sourceType || 'generated',
      originalFileName: meta.originalFileName || outputFileName,
      fileMimeType: meta.fileMimeType,
    });

    if (userId) {
      await workflowService.startWorkflowForGeneratedFile(file._id, userId);
    }
    return file;
  }

  getAll = async (req, res, next) => {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 10;
      const skip = (page - 1) * limit;

      const filter = {};
      if (req.user?.role === 'student') {
        filter.submittedBy = req.user.id;
      }

      const [data, total] = await Promise.all([
        GeneratedFile.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        GeneratedFile.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (error) {
      next(error);
    }
  };

  viewFile = async (req, res, next) => {
    try {
      const { url } = req.query;
      if (!url) {
        return res.status(400).json({ success: false, message: 'Missing url' });
      }

      let fetchUrl = String(url);
      const downloadName = await getSafeDownloadName(fetchUrl);

      if (isRemoteUrl(fetchUrl) && fetchUrl.includes('res.cloudinary.com') && isCloudinaryConfigured()) {
        const parts = fetchUrl.split('/upload/');
        if (parts.length === 2) {
          const resourceType = parts[0].split('/').pop();
          const afterUpload = parts[1].split('/');
          if (afterUpload[0]?.startsWith('v')) afterUpload.shift();
          const publicIdWithExt = afterUpload.join('/');
          const format = publicIdWithExt.split('.').pop();
          const publicId =
            resourceType === 'raw' ? publicIdWithExt : publicIdWithExt.replace(/\.[^/.]+$/, '');
          fetchUrl = cloudinary.utils.private_download_url(publicId, format, {
            resource_type: resourceType,
            type: 'upload',
          });
        }
      }

      if (isRemoteUrl(fetchUrl)) {
        const response = await axios.get(fetchUrl, { responseType: 'arraybuffer', timeout: 60000 });
        const buffer = Buffer.from(response.data);
        const lower = fetchUrl.toLowerCase();
        const contentType = lower.includes('.pdf')
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        setDownloadHeaders(res, contentType, downloadName);
        return res.send(buffer);
      }

      if (!fs.existsSync(fetchUrl)) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy file' });
      }

      const lower = fetchUrl.toLowerCase();
      const contentType = lower.endsWith('.pdf')
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      setDownloadHeaders(res, contentType, downloadName);
      return res.sendFile(path.resolve(fetchUrl));
    } catch (error) {
      next(error);
    }
  };
}

export default new ConvertFileAndSubmitController();
