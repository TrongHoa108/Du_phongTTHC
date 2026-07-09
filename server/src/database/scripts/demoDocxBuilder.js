import fs from 'fs';
import path from 'path';
import PizZip from 'pizzip';

/** @typedef {{ name: string, fileName: string, fields: string[], fieldLabels: Record<string, string>, lines: string[] }} DemoFormConfig */

export const DEMO_FORM_FIELDS = [
  'HO_TEN',
  'MSSV',
  'LOP',
  'KHOA',
  'LY_DO',
  'NGAY_SINH',
  'DIEN_THOAI',
  'NGAY_LAM_DON',
];

export const DEMO_FORM_NAME = 'Đơn xin xác nhận sinh viên';
export const DEMO_FILE_NAME = 'Don-xin-xac-nhan-sinh-vien.docx';

export const GIA_HAN_HP_FORM_FIELDS = [
  'HO_TEN',
  'MSSV',
  'LOP',
  'KHOA',
  'NAM_HOC',
  'HOC_KY',
  'SO_TIEN_HP',
  'HAN_NOP_HP',
  'XIN_GIA_HAN_DEN',
  'LY_DO',
  'DIEN_THOAI',
  'NGAY_LAM_DON',
];

export const GIA_HAN_HP_FORM_NAME = 'Đơn xin gia hạn học phí';
export const GIA_HAN_HP_FILE_NAME = 'Don-xin-gia-han-hoc-phi.docx';

const XAC_NHAN_SV_LINES = [
  'TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ',
  'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
  'Độc lập - Tự do - Hạnh phúc',
  '',
  'ĐƠN XIN XÁC NHẬN SINH VIÊN',
  '',
  'Kính gửi: Ban Giám hiệu / Phòng Đào tạo',
  '',
  'Tôi tên là: {HO_TEN}',
  'Mã số sinh viên: {MSSV}',
  'Lớp: {LOP}',
  'Khoa: {KHOA}',
  'Ngày sinh: {NGAY_SINH}',
  'Điện thoại: {DIEN_THOAI}',
  '',
  'Lý do xin xác nhận:',
  '{LY_DO}',
  '',
  'Ngày làm đơn: {NGAY_LAM_DON}',
  '',
  'Sinh viên làm đơn',
  '{HO_TEN}',
];

const GIA_HAN_HP_LINES = [
  'TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ',
  'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
  'Độc lập - Tự do - Hạnh phúc',
  '',
  'ĐƠN XIN GIA HẠN NỘP HỌC PHÍ',
  '',
  'Kính gửi: Ban Giám hiệu / Phòng Tài chính - Kế toán',
  '',
  'Tôi tên là: {HO_TEN}',
  'Mã số sinh viên: {MSSV}',
  'Lớp: {LOP}',
  'Khoa: {KHOA}',
  'Điện thoại liên hệ: {DIEN_THOAI}',
  '',
  'Năm học: {NAM_HOC}',
  'Học kỳ: {HOC_KY}',
  'Số tiền học phí: {SO_TIEN_HP} VNĐ',
  'Hạn nộp học phí theo quy định: {HAN_NOP_HP}',
  'Đề nghị được gia hạn nộp học phí đến ngày: {XIN_GIA_HAN_DEN}',
  '',
  'Lý do xin gia hạn:',
  '{LY_DO}',
  '',
  'Tôi cam kết sẽ nộp đủ học phí đúng thời hạn gia hạn đã đề nghị và chịu trách nhiệm trước quy chế của Nhà trường.',
  '',
  'Ngày làm đơn: {NGAY_LAM_DON}',
  '',
  'Sinh viên làm đơn',
  '{HO_TEN}',
];

export const DEMO_FORMS = [
  {
    name: DEMO_FORM_NAME,
    fileName: DEMO_FILE_NAME,
    fields: DEMO_FORM_FIELDS,
    fieldLabels: {
      HO_TEN: 'Họ và tên sinh viên',
      MSSV: 'Mã số sinh viên',
      LOP: 'Lớp',
      KHOA: 'Khoa',
      LY_DO: 'Lý do xin xác nhận',
      NGAY_SINH: 'Ngày sinh (dd/mm/yyyy)',
      DIEN_THOAI: 'Số điện thoại',
      NGAY_LAM_DON: 'Ngày làm đơn',
    },
    lines: XAC_NHAN_SV_LINES,
  },
  {
    name: GIA_HAN_HP_FORM_NAME,
    fileName: GIA_HAN_HP_FILE_NAME,
    fields: GIA_HAN_HP_FORM_FIELDS,
    fieldLabels: {
      HO_TEN: 'Họ và tên sinh viên',
      MSSV: 'Mã số sinh viên',
      LOP: 'Lớp',
      KHOA: 'Khoa',
      NAM_HOC: 'Năm học (VD: 2025-2026)',
      HOC_KY: 'Học kỳ (1 hoặc 2)',
      SO_TIEN_HP: 'Số tiền học phí (VNĐ)',
      HAN_NOP_HP: 'Hạn nộp học phí theo quy định',
      XIN_GIA_HAN_DEN: 'Xin gia hạn nộp đến ngày',
      LY_DO: 'Lý do xin gia hạn học phí',
      DIEN_THOAI: 'Số điện thoại',
      NGAY_LAM_DON: 'Ngày làm đơn',
    },
    lines: GIA_HAN_HP_LINES,
  },
];

/** Tạo file .docx với các placeholder {HO_TEN}, {MSSV}, ... */
export function createDocxFromLines(outputPath, lines) {
  const paragraphs = lines
    .map((line) => {
      const escaped = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<w:p><w:r><w:t xml:space="preserve">${escaped || ' '}</w:t></w:r></w:p>`;
    })
    .join('');

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${paragraphs}<w:sectPr/></w:body>
</w:document>`;

  const zip = new PizZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );
  zip.file('word/document.xml', documentXml);
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`,
  );

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(outputPath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
  return outputPath;
}

/** @param {DemoFormConfig} config */
export function createDemoDocxFromConfig(config, outputPath) {
  return createDocxFromLines(outputPath, config.lines);
}

/** Giữ tương thích script cũ */
export function createDemoDocx(outputPath) {
  const config = DEMO_FORMS.find((form) => form.fileName === DEMO_FILE_NAME);
  return createDemoDocxFromConfig(config, outputPath);
}
