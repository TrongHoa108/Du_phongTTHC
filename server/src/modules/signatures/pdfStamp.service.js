import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import axios from 'axios';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { cloudinary, isCloudinaryConfigured } from '../../config/cloudinary.js';
import config from '../../config/index.js';
import { ValidationError } from '../../shared/errors/AppError.js';

const isRemoteUrl = (value) => /^https?:\/\//i.test(value || '');

const UNICODE_FONT_CANDIDATES = [
  'C:\\Windows\\Fonts\\arial.ttf',
  'C:\\Windows\\Fonts\\tahoma.ttf',
  'C:\\Windows\\Fonts\\times.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
];

const loadUnicodeFont = async (pdfDoc) => {
  pdfDoc.registerFontkit(fontkit);
  for (const fontPath of UNICODE_FONT_CANDIDATES) {
    try {
      const bytes = await fs.readFile(fontPath);
      return pdfDoc.embedFont(bytes, { subset: true });
    } catch {
      // try next candidate
    }
  }
  return pdfDoc.embedFont(StandardFonts.Helvetica);
};

/** Bỏ dấu tiếng Việt khi không nhúng được font Unicode */
const toAsciiFallback = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');

const toCloudinarySignedDownloadUrl = (source) => {
  if (!isRemoteUrl(source) || !source.includes('res.cloudinary.com') || !isCloudinaryConfigured()) {
    return source;
  }

  const parts = source.split('/upload/');
  if (parts.length !== 2) return source;

  const resourceType = parts[0].split('/').pop();
  const afterUpload = parts[1].split('/');
  if (afterUpload[0]?.startsWith('v')) afterUpload.shift();
  const publicIdWithExt = afterUpload.join('/');
  const format = publicIdWithExt.split('.').pop();
  const publicId =
    resourceType === 'raw' ? publicIdWithExt : publicIdWithExt.replace(/\.[^/.]+$/, '');

  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: resourceType,
    type: 'upload',
  });
};

const loadBytes = async (source) => {
  if (!source) throw new ValidationError('Không có nguồn file để ký');

  if (isRemoteUrl(source)) {
    const fetchUrl = toCloudinarySignedDownloadUrl(source);
    const response = await axios.get(fetchUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      validateStatus: (status) => status >= 200 && status < 400,
    });
    return Buffer.from(response.data);
  }

  const absolute = path.isAbsolute(source) ? source : path.resolve(process.cwd(), source);
  return fs.readFile(absolute);
};

const loadImageBytes = async (imageUrl) => {
  if (!imageUrl) return null;
  try {
    if (String(imageUrl).startsWith('data:image/')) {
      const base64 = String(imageUrl).split(',')[1];
      if (!base64) return null;
      return Buffer.from(base64, 'base64');
    }
    return await loadBytes(imageUrl);
  } catch {
    return null;
  }
};

const ensureSignaturesDir = async () => {
  const dir = path.resolve(process.cwd(), config.upload.dir || './uploads', 'signatures');
  await fs.mkdir(dir, { recursive: true });
  return dir;
};

const uploadSignedPdf = async (pdfBytes, fileName) => {
  const dir = await ensureSignaturesDir();
  const localPath = path.join(dir, fileName);
  await fs.writeFile(localPath, pdfBytes);

  if (isCloudinaryConfigured()) {
    const result = await cloudinary.uploader.upload(localPath, {
      folder: 'pm_tthc/signatures',
      resource_type: 'raw',
      use_filename: true,
      unique_filename: true,
    });
    return result.secure_url;
  }

  return localPath.replace(/\\/g, '/');
};

const embedSignatureImage = async (pdfDoc, stampImageUrl) => {
  const imageBytes = await loadImageBytes(stampImageUrl);
  if (!imageBytes) return null;
  try {
    return await pdfDoc.embedPng(imageBytes);
  } catch {
    try {
      return await pdfDoc.embedJpg(imageBytes);
    } catch {
      return null;
    }
  }
};

const clamp01 = (value, fallback) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, 0), 1);
};

/** Chuẩn hoá placement do người dùng chọn trên FE (gốc toạ độ góc trên-trái, theo tỉ lệ trang) */
const normalizePlacement = (placement) => {
  if (!placement || typeof placement !== 'object') return null;
  const widthRatio = clamp01(placement.widthRatio, 0);
  const heightRatio = clamp01(placement.heightRatio, 0);
  if (widthRatio <= 0 || heightRatio <= 0) return null;
  return {
    page: Math.max(1, Math.floor(Number(placement.page) || 1)),
    xRatio: clamp01(placement.xRatio, 0),
    yRatio: clamp01(placement.yRatio, 0),
    widthRatio,
    heightRatio,
  };
};

/** Dán ảnh chữ ký (tiêu đề + ảnh + tên/thời gian) trực tiếp lên vị trí người dùng chọn */
const stampSignatureAtPlacement = async ({
  pdfDoc,
  placement,
  embedded,
  boxTitle,
  signerName,
  signedAtText,
  drawSafeTextOnPage,
}) => {
  const pages = pdfDoc.getPages();
  if (!pages.length) return false;
  const pageIndex = Math.min(placement.page - 1, pages.length - 1);
  const targetPage = pages[pageIndex];
  const { width: pw, height: ph } = targetPage.getSize();

  const boxW = placement.widthRatio * pw;
  const boxH = placement.heightRatio * ph;
  const boxLeft = placement.xRatio * pw;
  const boxTop = placement.yRatio * ph; // tính từ mép trên
  const boxBottom = ph - boxTop - boxH; // đổi sang gốc dưới-trái của pdf-lib

  const titleH = Math.min(Math.max(boxH * 0.2, 14), 22);
  const captionH = Math.min(Math.max(boxH * 0.24, 14), 24);
  const imageAreaH = Math.max(boxH - titleH - captionH, boxH * 0.35);

  const titleSize = Math.min(Math.max(titleH * 0.45, 7), 11);
  drawSafeTextOnPage(targetPage, boxTitle, {
    x: boxLeft + 8,
    y: boxBottom + boxH - titleH / 2 - titleSize / 2,
    size: titleSize,
    color: rgb(0.1, 0.25, 0.55),
  });

  if (embedded) {
    const scale = Math.min(boxW / embedded.width, imageAreaH / embedded.height);
    const imgW = embedded.width * scale;
    const imgH = embedded.height * scale;
    const imgX = boxLeft + (boxW - imgW) / 2;
    const imgY = boxBottom + captionH + (imageAreaH - imgH) / 2;
    targetPage.drawImage(embedded, { x: imgX, y: imgY, width: imgW, height: imgH });
  }

  const captionSize = Math.min(Math.max(captionH * 0.38, 6), 9);
  const caption = `${signerName || ''} · ${signedAtText}`.trim();
  drawSafeTextOnPage(targetPage, caption, {
    x: boxLeft + 8,
    y: boxBottom + captionH / 2 - captionSize / 2,
    size: captionSize,
    color: rgb(0.2, 0.2, 0.28),
  });

  return true;
};

/** Trang xác nhận riêng ở cuối PDF (bằng chứng ký, dùng khi không chọn vị trí hoặc ký số) */
const appendConfirmationPage = async ({
  pdfDoc,
  isHandwritten,
  signerName,
  providerLabel,
  signedAtText,
  hasSignatureImage,
  embedded,
  drawSafeTextOnPage,
}) => {
  const pageTitle = isHandwritten ? 'TRANG XÁC NHẬN CHỮ KÝ TAY' : 'TRANG XÁC NHẬN CHỮ KÝ SỐ';
  const pageHint = isHandwritten
    ? 'Tài liệu đã được ký tay trên hệ thống. Thông tin bên dưới là bằng chứng ký duyệt.'
    : 'Tài liệu đã được ký số điện tử. Thông tin bên dưới là bằng chứng ký duyệt.';
  const boxTitle = isHandwritten ? 'CHỮ KÝ TAY' : 'CHỮ KÝ SỐ';

  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const draw = (text, options) => drawSafeTextOnPage(page, text, options);

  const boxX = 60;
  const boxY = height / 2 - 90;
  const boxW = width - 120;
  const boxH = 200;

  page.drawRectangle({
    x: 36,
    y: 36,
    width: width - 72,
    height: height - 72,
    borderColor: rgb(0.75, 0.8, 0.88),
    borderWidth: 1,
  });

  draw(pageTitle, { x: boxX, y: height - 80, size: 18, color: rgb(0.08, 0.22, 0.5) });
  draw(pageHint, { x: boxX, y: height - 110, size: 11, color: rgb(0.25, 0.25, 0.25) });

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    borderColor: rgb(0.12, 0.35, 0.65),
    borderWidth: 2,
    color: rgb(0.95, 0.97, 1),
  });

  draw(boxTitle, { x: boxX + 20, y: boxY + boxH - 28, size: 14, color: rgb(0.1, 0.25, 0.55) });

  const leftPad = 20;
  const leftColW = 200;
  const rightColX = boxX + leftPad + leftColW + 24;
  const contentTop = boxY + boxH - 55;

  if (embedded) {
    const imgW = 180;
    const imgH = Math.min((embedded.height / embedded.width) * imgW, 110);
    page.drawImage(embedded, { x: boxX + leftPad, y: boxY + 28, width: imgW, height: imgH });
  } else if (!hasSignatureImage) {
    draw('(Chưa có ảnh chữ ký)', {
      x: boxX + leftPad,
      y: boxY + 70,
      size: 10,
      color: rgb(0.55, 0.2, 0.2),
    });
  }

  draw('Người ký', { x: rightColX, y: contentTop, size: 10, color: rgb(0.4, 0.45, 0.55) });
  draw(String(signerName || ''), {
    x: rightColX,
    y: contentTop - 22,
    size: 14,
    color: rgb(0.1, 0.12, 0.18),
  });

  draw('Thời gian ký', { x: rightColX, y: contentTop - 58, size: 10, color: rgb(0.4, 0.45, 0.55) });
  draw(signedAtText, { x: rightColX, y: contentTop - 80, size: 12, color: rgb(0.12, 0.12, 0.12) });

  draw(`Phương thức: ${providerLabel}`, {
    x: rightColX,
    y: boxY + 36,
    size: 9,
    color: rgb(0.45, 0.45, 0.5),
  });
};

/**
 * Dán ảnh chữ ký + metadata người ký lên PDF.
 * - Nếu có `placement`: dán trực tiếp lên vị trí/kích thước người dùng chọn.
 * - Ký số luôn kèm trang xác nhận (bằng chứng chứng thư); ký tay có placement thì không cần.
 * - Nếu file không phải PDF, tạo trang PDF bao bọc thông tin ký.
 */
export const stampAndSaveSignedDocument = async ({
  sourceFileUrl,
  stampImageUrl,
  signerName,
  providerLabel,
  certSerial,
  signedAt,
  signatureKind = 'digital',
  placement: rawPlacement,
}) => {
  const isHandwritten = signatureKind === 'handwritten';
  const sourceBytes = await loadBytes(sourceFileUrl);
  const documentHash = crypto.createHash('sha256').update(sourceBytes).digest('hex');

  let pdfDoc;
  const looksLikePdf =
    sourceBytes.slice(0, 4).toString() === '%PDF' ||
    String(sourceFileUrl).toLowerCase().includes('.pdf');

  if (looksLikePdf) {
    try {
      pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
    } catch {
      pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595, 842]);
      const font = await loadUnicodeFont(pdfDoc);
      page.drawText('Tai lieu goc khong doc duoc dang PDF. Ban ky so duoc tao kem metadata.', {
        x: 50,
        y: 780,
        size: 11,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
    }
  } else {
    pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]);
    const font = await loadUnicodeFont(pdfDoc);
    page.drawText('Ban ky so (nguon khong phai PDF).', {
      x: 50,
      y: 780,
      size: 12,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });
    page.drawText(`Nguon: ${String(sourceFileUrl).slice(0, 80)}`, {
      x: 50,
      y: 760,
      size: 9,
      font,
      color: rgb(0.35, 0.35, 0.35),
    });
  }

  let font;
  let useAscii = false;
  try {
    font = await loadUnicodeFont(pdfDoc);
  } catch {
    font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    useAscii = true;
  }

  const drawSafeTextOnPage = (page, text, { x, y, size, color }) => {
    const value = useAscii ? toAsciiFallback(text) : String(text || '');
    try {
      page.drawText(value, { x, y, size, font, color });
    } catch {
      page.drawText(toAsciiFallback(value), { x, y, size, font, color });
    }
  };

  const signedAtText = new Date(signedAt).toLocaleString('vi-VN');
  const embedded = await embedSignatureImage(pdfDoc, stampImageUrl);
  const placement = looksLikePdf ? normalizePlacement(rawPlacement) : null;
  const boxTitle = isHandwritten ? 'CHỮ KÝ TAY' : 'CHỮ KÝ SỐ';

  let placedInline = false;
  if (placement) {
    placedInline = await stampSignatureAtPlacement({
      pdfDoc,
      placement,
      embedded,
      boxTitle,
      signerName,
      signedAtText,
      drawSafeTextOnPage,
    });
  }

  // Chỉ thêm trang xác nhận khi không dán được chữ ký lên vị trí người dùng chọn
  if (!placedInline) {
    await appendConfirmationPage({
      pdfDoc,
      isHandwritten,
      signerName,
      providerLabel,
      signedAtText,
      hasSignatureImage: Boolean(stampImageUrl),
      embedded,
      drawSafeTextOnPage,
    });
  }

  const pdfBytes = await pdfDoc.save();
  const fileName = `signed_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.pdf`;
  const signedFileUrl = await uploadSignedPdf(Buffer.from(pdfBytes), fileName);

  return { signedFileUrl, documentHash, pdfBytes: Buffer.from(pdfBytes) };
};
