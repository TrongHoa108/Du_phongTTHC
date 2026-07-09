import PizZip from 'pizzip';

const escapeXml = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const paragraph = (text) =>
  `<w:p><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;

const heading = (text) =>
  `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>${escapeXml(text)}</w:t></w:r></w:p>`;

/**
 * Sinh DOCX đơn giản từ FormTemplate + formData (biểu mẫu nhập tay).
 */
export const generateManualFormDocx = (template, formData = {}) => {
  const bodyParts = [];
  bodyParts.push(heading(template.name || 'Biểu mẫu'));
  if (template.description) {
    bodyParts.push(paragraph(template.description));
    bodyParts.push(paragraph(''));
  }

  for (const field of template.fields || []) {
    const raw = formData[field.name];
    const value =
      raw === undefined || raw === null || raw === ''
        ? '……………………'
        : Array.isArray(raw)
          ? raw.join(', ')
          : String(raw);
    bodyParts.push(paragraph(`${field.label}: ${value}`));
  }

  bodyParts.push(paragraph(''));
  bodyParts.push(
    paragraph(`Ngày lập: ${new Date().toLocaleDateString('vi-VN')}`),
  );

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join('\n    ')}
    <w:sectPr/>
  </w:body>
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
  zip.folder('_rels')?.file(
    '.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );
  zip.folder('word')?.file('document.xml', documentXml);
  zip.folder('word')?.folder('_rels')?.file(
    'document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`,
  );

  return zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' });
};
