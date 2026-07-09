// [SHARED-BE] API dùng chung admin portal + student FE (hotrothutuchanhchinh-fe)
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import libre from 'libreoffice-convert';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import ImageModule from 'docxtemplater-image-module-free';
import { promisify } from 'util';
import { execFile } from 'child_process';
import GeneratedFile from './GeneratedFile.model.js';
import LoaiDon from '../importForms/LoaiDon.model.js';
import User from '../users/user.model.js';
import * as workflowService from '../workflows/workflow.service.js';
import { cloudinary, isCloudinaryConfigured } from '../../config/cloudinary.js';

const execFileAsync = promisify(execFile);

const SOFFICE_CANDIDATES = [
  process.env.SOFFICE_PATH,
  'soffice',
  'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
  'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
].filter(Boolean);

const ALLOWED_MIME = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/pdf',
]);

const isRemoteUrl = (value) => /^https?:\/\//i.test(String(value || ''));

const stripStoredPrefix = (fileName = '') => fileName.replace(/^\d+_/, '');

const resolveTemplateUrl = (body = {}) => body.url || body.templateFile;

const resolveLoaiDonFromBody = async (body = {}) => {
  if (body.loaiDonId) {
    return LoaiDon.findById(body.loaiDonId);
  }
  const templateUrl = resolveTemplateUrl(body);
  if (templateUrl) {
    return LoaiDon.findOne({ templateFile: templateUrl });
  }
  return null;
};

const resolveSubmitterUserId = async (req, fields = {}) => {
  if (req.user?.id) return req.user.id;

  const studentId = fields.MSSV || fields.mssv || fields.studentId;
  if (studentId) {
    const normalizedStudentId = String(studentId).trim();
    const user = await User.findOne({
      $or: [
        { studentId: normalizedStudentId },
        { email: normalizedStudentId.toLowerCase() },
      ],
      role: 'student',
    });
    if (user) return user._id;
  }

  const email = fields.submitterEmail || fields.email || fields.EMAIL;
  if (email) {
    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
      role: 'student',
    });
    if (user) return user._id;
  }

  return null;
};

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
  return stripStoredPrefix(path.basename(fileUrl || 'tai-lieu'));
};

const setDownloadHeaders = (res, contentType, fileName, disposition = 'attachment') => {
  const asciiFileName = String(fileName || 'tai-lieu')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '_')
    .replace(/"/g, '');
  res.setHeader('Content-Type', contentType);
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${asciiFileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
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

const buildDocxtemplater = (buffer) => {
  const zip = new PizZip(buffer);
  const imageModule = new ImageModule({
    centered: false,
    getImage(tagValue) {
      return fs.readFileSync(tagValue);
    },
    getSize() {
      return [120, 80];
    },
  });
  return new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    modules: [imageModule],
  });
};

const getSofficeCommand = () =>
  SOFFICE_CANDIDATES.find((candidate) => candidate === 'soffice' || fs.existsSync(candidate)) ||
  'soffice';

class ConvertFileAndSubmitController {
  /** [STUDENT-FE] Preview ??n ?ù ?i?n placeholder trùn web */
  previewFile = async (req, res) => {
    let tempFilePath = null;
    let docxPath = null;
    let pdfPath = null;
    try {
      const templateUrl = resolveTemplateUrl(req.body);
      const { url: _url, templateFile: _templateFile, loaiDonId: _loaiDonId, ...fields } = req.body;

      if (!templateUrl) {
        return res.status(400).json({ success: false, message: 'Missing template URL' });
      }

      const response = await axios.get(templateUrl, { responseType: 'arraybuffer', timeout: 60000 });
      const doc = buildDocxtemplater(Buffer.from(response.data));

      if (req.file) {
        tempFilePath = req.file.path;
        fields.ANH_THE = req.file.path;
      }

      doc.render(fields);

      const docxBuffer = doc.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE' });
      const tempDir = path.join(process.cwd(), 'temp');
      await fs.promises.mkdir(tempDir, { recursive: true });

      const id = Date.now();
      docxPath = path.join(tempDir, `preview-${id}.docx`);
      pdfPath = path.join(tempDir, `preview-${id}.pdf`);
      await fs.promises.writeFile(docxPath, docxBuffer);

      try {
        await execFileAsync(getSofficeCommand(), [
          '--headless',
          '--convert-to',
          'pdf',
          '--outdir',
          tempDir,
          docxPath,
        ]);
      } catch {
        const pdfBuffer = await new Promise((resolve, reject) => {
          libre.convert(docxBuffer, '.pdf', undefined, (error, done) => {
            if (error) return reject(error);
            return resolve(done);
          });
        });
        await fs.promises.writeFile(pdfPath, pdfBuffer);
      }

      const finalPdfBuffer = await fs.promises.readFile(pdfPath);
      await Promise.allSettled([
        cleanupTempFile(tempFilePath),
        cleanupTempFile(docxPath),
        cleanupTempFile(pdfPath),
      ]);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="preview.pdf"');
      return res.send(finalPdfBuffer);
    } catch (err) {
      await Promise.allSettled([
        cleanupTempFile(tempFilePath),
        cleanupTempFile(docxPath),
        cleanupTempFile(pdfPath),
      ]);
      if (!res.headersSent) {
        return res.status(500).json({ success: false, message: err.message });
      }
      return undefined;
    }
  };

  /** [STUDENT-FE] Sinh PDF, l?u h? s? vù kh?i ch?y quy trùnh theo m?u ??n */
  generateFile = async (req, res) => {
    let tempImage = null;
    try {
      const templateUrl = resolveTemplateUrl(req.body);
      const { url: _url, templateFile: _templateFile, loaiDonId: _loaiDonId, ...fields } = req.body;

      if (!templateUrl) {
        return res.status(400).json({ success: false, message: 'Missing template URL' });
      }

      const loaiDon = await resolveLoaiDonFromBody(req.body);
      const submitterId = await resolveSubmitterUserId(req, fields);

      const response = await axios.get(templateUrl, { responseType: 'arraybuffer', timeout: 60000 });
      const doc = buildDocxtemplater(Buffer.from(response.data));

      if (req.file) {
        tempImage = req.file.path;
        fields.ANH_THE = req.file.path;
      }

      doc.render(fields);

      const docxBuffer = doc.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE' });
      const tempDir = path.join(process.cwd(), 'temp');
      await fs.promises.mkdir(tempDir, { recursive: true });

      const id = Date.now();
      const docxPath = path.join(tempDir, `${id}.docx`);
      const pdfPath = path.join(tempDir, `${id}.pdf`);
      await fs.promises.writeFile(docxPath, docxBuffer);

      let finalFilePath = docxPath;
      let finalMimeType =
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      let finalExtension = '.docx';

      try {
        await execFileAsync(getSofficeCommand(), [
          '--headless',
          '--convert-to',
          'pdf',
          '--outdir',
          tempDir,
          docxPath,
        ]);
      } catch {
        try {
          const pdfBuffer = await new Promise((resolve, reject) => {
            libre.convert(docxBuffer, '.pdf', undefined, (error, done) => {
              if (error) return reject(error);
              return resolve(done);
            });
          });
          await fs.promises.writeFile(pdfPath, pdfBuffer);
        } catch {
          // Local dev may not have LibreOffice/soffice installed.
          // In that case we keep the generated DOCX so the submit/workflow flow still works.
        }
      }

      if (fs.existsSync(pdfPath)) {
        finalFilePath = pdfPath;
        finalMimeType = 'application/pdf';
        finalExtension = '.pdf';
      }

      let duongDanFile = finalFilePath;
      if (isCloudinaryConfigured()) {
        const uploadResult = await cloudinary.uploader.upload(finalFilePath, {
          resource_type: 'raw',
          folder: 'generated-files',
          public_id: `generated-${id}`,
          format: finalExtension.replace('.', ''),
        });
        duongDanFile = uploadResult.secure_url;
      }

      const newFile = await GeneratedFile.create({
        tenDon: loaiDon?.tenDon || fields.tenDon || '\u0110\u01a1n y\u00eau c\u1ea7u',
        tenNguoiGui: fields.HO_TEN || req.user?.fullName || 'Ng\u01b0\u1eddi n\u1ed9p',
        duongDanFile,
        trangThai: 'cho_duyet',
        submittedBy: submitterId || undefined,
        loaiDonId: loaiDon?._id,
        sourceType: 'generated',
        originalFileName: `${loaiDon?.tenDon || 'don'}${finalExtension}`,
        fileMimeType: finalMimeType,
      });

      if (submitterId) {
        await workflowService.startWorkflowForGeneratedFile(newFile._id, submitterId);
      }

      await Promise.allSettled([
        fs.promises.unlink(docxPath).catch(() => {}),
        fs.promises.unlink(pdfPath).catch(() => {}),
        tempImage ? fs.promises.unlink(tempImage) : Promise.resolve(),
      ]);

      return res.status(200).json({
        success: true,
        message: 'T\u1ea1o v\u00e0 l\u01b0u file th\u00e0nh c\u00f4ng',
        data: newFile,
      });
    } catch (err) {
      if (tempImage) await cleanupTempFile(tempImage);
      if (!res.headersSent) {
        return res.status(500).json({ success: false, message: err.message });
      }
      return undefined;
    }
  };

  /** [STUDENT-FE] N?p file Word/PDF ?ù ?i?n offline */
  submitFilled = async (req, res, next) => {
    const tempPath = req.file?.path;
    try {
      const { loaiDonId, tenNguoiGui } = req.body;
      if (!loaiDonId) {
        await cleanupTempFile(tempPath);
        return res.status(400).json({ success: false, message: 'Thi?u loaiDonId' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Vui lùng ch?n file ?ù ?i?n' });
      }
      if (req.file.mimetype && !ALLOWED_MIME.has(req.file.mimetype)) {
        await cleanupTempFile(tempPath);
        return res.status(400).json({
          success: false,
          message: 'Ch? ch?p nh?n file .docx ho?c .pdf',
        });
      }

      const loaiDon = await LoaiDon.findById(loaiDonId);
      if (!loaiDon) {
        await cleanupTempFile(tempPath);
        return res.status(404).json({ success: false, message: 'Khùng tùm th?y m?u bi?u m?u' });
      }

      const buffer = await fs.promises.readFile(tempPath);
      const originalName = req.file.originalname || 'don-da-dien.docx';
      const saveDir = path.join(import.meta.dirname, '../../generated-files');
      if (!fs.existsSync(saveDir)) fs.mkdirSync(saveDir, { recursive: true });

      const storedName = `${Date.now()}_${originalName.replace(/[^\w.\-.\s]/gi, '_')}`;
      const filePath = path.join(saveDir, storedName);
      await fs.promises.writeFile(filePath, buffer);

      const sender =
        (typeof tenNguoiGui === 'string' && tenNguoiGui.trim()) ||
        req.user?.fullName ||
        'Ng\u01b0\u1eddi n\u1ed9p';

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
        message: 'N?p ??n thùnh cùng',
        data: file,
      });
    } catch (error) {
      await cleanupTempFile(tempPath);
      return next(error);
    }
  };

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
        return res.status(404).json({ success: false, message: 'Khùng tùm th?y file' });
      }

      const lower = fetchUrl.toLowerCase();
      const contentType = lower.endsWith('.pdf')
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      setDownloadHeaders(res, contentType, downloadName);
      return res.sendFile(path.resolve(fetchUrl));
    } catch (error) {
      return next(error);
    }
  };
}

export default new ConvertFileAndSubmitController();
