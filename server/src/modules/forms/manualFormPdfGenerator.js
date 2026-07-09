import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const FONT_CANDIDATES = [
  process.env.PM_TTHC2_PDF_FONT,
  'C:/Windows/Fonts/arial.ttf',
  'C:/Windows/Fonts/tahoma.ttf',
  '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf',
].filter(Boolean);

const pickFontPath = () => FONT_CANDIDATES.find((fontPath) => fs.existsSync(path.resolve(fontPath)));

const formatValue = (value) => {
  if (value === undefined || value === null || value === '') return '....................';
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
};

export const generateManualFormPdf = (template, formData = {}) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      info: {
        Title: template?.name || 'Bieu mau',
        Author: 'PM_TTHC2',
      },
    });

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fontPath = pickFontPath();
    if (fontPath) {
      doc.font(fontPath);
    }

    doc.fontSize(18).text(template?.name || 'Bieu mau', { align: 'center' });
    doc.moveDown(0.75);

    if (template?.description) {
      doc.fontSize(11).text(template.description, { align: 'left' });
      doc.moveDown();
    }

    for (const field of template?.fields || []) {
      doc.fontSize(12).text(`${field.label}: ${formatValue(formData?.[field.name])}`, {
        align: 'left',
      });
      doc.moveDown(0.5);
    }

    doc.moveDown();
    doc.fontSize(11).text(`Ngay lap: ${new Date().toLocaleDateString('vi-VN')}`, { align: 'right' });
    doc.end();
  });
