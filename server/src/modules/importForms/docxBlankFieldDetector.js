import PizZip from 'pizzip';
import mammoth from 'mammoth';

/**
 * Nhãn thường gặp → key hệ thống.
 * Nhãn lạ (ngắn, hợp lệ) vẫn nhận bằng slug từ tiếng Việt.
 */
const LABEL_KEY_ALIASES = [
  { key: 'HO_TEN', label: 'Họ và tên', match: /^(tên\s*tôi\s*là|tôi\s*tên(?:\s*là)?|họ\s*(?:và\s*)?tên|sinh\s*viên)$/iu },
  { key: 'MSSV', label: 'Mã số sinh viên', match: /^(mã\s*số\s*sinh\s*viên|mssv)$/iu },
  { key: 'CHUC_VU', label: 'Chức vụ / chức danh', match: /^(chức\s*vụ(?:\s*\(chức\s*danh\))?|chức\s*danh)$/iu },
  { key: 'DON_VI', label: 'Đơn vị công tác', match: /^(đơn\s*vị\s*công\s*tác|đơn\s*vị)$/iu },
  { key: 'NOI_NGHI_PHEP', label: 'Nơi nghỉ phép', match: /^nơi\s*nghỉ\s*phép$/iu },
  { key: 'LY_DO_NGHI_PHEP', label: 'Lý do nghỉ phép', match: /^lý\s*do\s*nghỉ\s*phép$/iu },
  { key: 'LY_DO', label: 'Lý do', match: /^lý\s*do$/iu },
  {
    key: 'DIEN_THOAI_DIA_CHI',
    label: 'Điện thoại và địa chỉ liên hệ',
    match: /^(?:điện\s*)?thoại\s*và\s*địa\s*chỉ\s*liên\s*hệ(?:\s*khi\s*cần)?$/iu,
  },
  {
    key: 'DON_VI_THUC_TAP',
    label: 'Đơn vị thực tập',
    match:
      /^(?:xin\s*thực\s*tập\s*tại|này\s*tôi\s*làm\s*đơn\s*này\s*để\s*xin\s*thực\s*tập\s*tại|(?:làm\s*)?đơn\s*này\s*để\s*xin\s*thực\s*tập\s*tại|được\s*cử\s*đến\s*quý\s*đơn\s*vị)$/iu,
  },
  { key: 'DIEN_THOAI', label: 'Số điện thoại', match: /^(số\s*điện\s*thoại(?:\s*liên\s*lạc)?|số\s*đt|điện\s*thoại|sđt)$/iu },
  { key: 'DIA_CHI', label: 'Địa chỉ liên hệ', match: /^địa\s*chỉ(?:\s*liên\s*hệ)?$/iu },
  { key: 'EMAIL', label: 'Email', match: /^e-?mail$/iu },
  { key: 'NGAY_SINH', label: 'Ngày sinh', match: /^ngày\s*sinh$/iu },
  { key: 'NOI_SINH', label: 'Nơi sinh', match: /^nơi\s*sinh$/iu },
  { key: 'HO_KHAU', label: 'Hộ khẩu thường trú', match: /^hộ\s*khẩu\s*thường\s*trú$/iu },
  { key: 'LOP', label: 'Lớp', match: /^(?:là\s*sinh\s*viên\s*)?lớp$/iu },
  { key: 'KHOA_HOC', label: 'Khóa', match: /^khóa$/iu },
  { key: 'KHOA', label: 'Khoa', match: /^khoa$/iu },
  { key: 'NGANH', label: 'Ngành', match: /^ngành$/iu },
  { key: 'HE_DAO_TAO', label: 'Hệ đào tạo', match: /^hệ\s*đào\s*tạo$/iu },
  { key: 'NAM_HOC', label: 'Năm học', match: /^(?:trong\s*)?năm\s*học$/iu },
  { key: 'THOI_GIAN_THUC_TAP', label: 'Thời gian thực tập', match: /^thời\s*gian\s*thực\s*tập$/iu },
  { key: 'NGAY_NHAP_HOC', label: 'Ngày nhập học', match: /^ngày\s*nhập\s*học$/iu },
  { key: 'THOI_GIAN_RA_TRUONG', label: 'Thời gian ra trường', match: /^thời\s*gian\s*ra\s*trường$/iu },
];

const SKIP_LABEL =
  /^(kính\s*gửi|nơi\s*nhận|ý\s*kiến|cộng\s*hoà|cộng\s*hòa|độc\s*lập|hiệu\s*trưởng|trưởng\s*phòng|người\s*làm\s*đơn|cam\s*kết|đơn\s*xin|xin\s*thực\s*tập\s*tốt)/iu;

const BLANK_CHARS = String.raw`\.…‧_\u2026\u00b7·`;
const BLANK_RUN = new RegExp(`[${BLANK_CHARS}]{2,}`, 'u');
const ONLY_BLANK_OR_SPACE = new RegExp(`^[\\s\\u00a0${BLANK_CHARS}]*$`, 'u');

const VI_CHAR_MAP = {
  à: 'a', á: 'a', ả: 'a', ã: 'a', ạ: 'a', ă: 'a', ằ: 'a', ắ: 'a', ẳ: 'a', ẵ: 'a', ặ: 'a',
  â: 'a', ầ: 'a', ấ: 'a', ẩ: 'a', ẫ: 'a', ậ: 'a', è: 'e', é: 'e', ẻ: 'e', ẽ: 'e', ẹ: 'e',
  ê: 'e', ề: 'e', ế: 'e', ể: 'e', ễ: 'e', ệ: 'e', ì: 'i', í: 'i', ỉ: 'i', ĩ: 'i', ị: 'i',
  ò: 'o', ó: 'o', ỏ: 'o', õ: 'o', ọ: 'o', ô: 'o', ồ: 'o', ố: 'o', ổ: 'o', ỗ: 'o', ộ: 'o',
  ơ: 'o', ờ: 'o', ớ: 'o', ở: 'o', ỡ: 'o', ợ: 'o', ù: 'u', ú: 'u', ủ: 'u', ũ: 'u', ụ: 'u',
  ư: 'u', ừ: 'u', ứ: 'u', ử: 'u', ữ: 'u', ự: 'u', ỳ: 'y', ý: 'y', ỷ: 'y', ỹ: 'y', ỵ: 'y', đ: 'd',
};

const slugifyKey = (label) => {
  const ascii = String(label || '')
    .toLowerCase()
    .split('')
    .map((ch) => VI_CHAR_MAP[ch] || ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_')
    .toUpperCase();
  return ascii.slice(0, 48) || 'TRUONG';
};

const normalizeLabel = (raw) =>
  String(raw || '')
    .replace(/\s+/g, ' ')
    .replace(/^[\-\–•*\d.)\s]+/, '')
    .trim();

const isJunkLabel = (label) => {
  if (!label || label.length < 2 || label.length > 70) return true;
  if (SKIP_LABEL.test(label)) return true;
  if (/[{}]/.test(label)) return true;
  if ((label.match(/[.…]/g) || []).length >= 3) return true;
  if (/\b(trường đại học|ban giám hiệu|kính mong|cộng ho|nội dung sau)\b/iu.test(label)) return true;
  return false;
};

const resolveAlias = (label) => {
  for (const rule of LABEL_KEY_ALIASES) {
    if (rule.match.test(label)) return { key: rule.key, label: rule.label };
  }
  return null;
};

const resolveFieldMeta = (rawLabel) => {
  const label = normalizeLabel(rawLabel);
  if (!label) return null;

  // Thử nhãn đầy đủ + hậu tố (khi bị cắt mất chữ đầu: "thoại và địa chỉ...")
  const words = label.split(/\s+/);
  for (let i = 0; i < Math.min(words.length, 6); i += 1) {
    const candidate = words.slice(i).join(' ');
    const alias = resolveAlias(candidate);
    if (alias) return alias;
  }

  if (isJunkLabel(label)) return null;
  // Chỉ giữ nhãn "tự do" khi trông giống tên trường ngắn
  if (words.length > 6) return null;
  return { key: slugifyKey(label), label };
};

const decodeXmlText = (value) =>
  String(value || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

const encodeXmlText = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const mapDocxTextRuns = (xml) => {
  const runs = [];
  let flat = '';
  const re = /<w:t([^>]*)>([^<]*)<\/w:t>/g;
  let match;
  while ((match = re.exec(xml)) !== null) {
    const attrs = match[1] || '';
    const raw = match[2] || '';
    const text = decodeXmlText(raw);
    const openTag = `<w:t${attrs}>`;
    const textXmlStart = match.index + openTag.length;
    runs.push({
      flatStart: flat.length,
      flatEnd: flat.length + text.length,
      text,
      textXmlStart,
      textXmlEnd: textXmlStart + raw.length,
    });
    flat += text;
  }
  return { flat, runs };
};

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Tìm vị trí `Nhãn:` + chỗ trống trong XML flat (để điền lúc generate). */
const locateLabelBlankInFlat = (flat, labelText) => {
  if (!labelText) return null;
  const candidates = [labelText];
  // alias phổ biến không nằm trong label hiển thị
  if (/họ và tên/i.test(labelText)) candidates.push('Tôi tên', 'Tên tôi là', 'Sinh viên');
  if (/mã số sinh viên/i.test(labelText)) candidates.push('MSSV', 'Mã số sinh viên');

  for (const cand of candidates) {
    const compact = (s) => String(s || '').replace(/\s+/g, '\\s*');
    const re = new RegExp(`${compact(escapeRegExp(cand))}\\s*:`, 'iu');
    const m = re.exec(flat);
    if (!m) continue;
    const labelEnd = m.index + m[0].length;
    let i = labelEnd;
    while (i < flat.length && /[\s\u00a0\t]/.test(flat[i])) i += 1;

    const slice = flat.slice(i);
    const blankMatch = slice.match(new RegExp(`^[${BLANK_CHARS}\\s\\u00a0{]{0,}|^[${BLANK_CHARS}]{2,}`, 'u'));
    // ưu tiên đoạn chấm / ngoặc nhọn placeholder
    const dots = slice.match(new RegExp(`^[${BLANK_CHARS}\\s\\u00a0]{2,}`, 'u'));
    const brace = slice.match(/^\{[^{}]+\}/);
    if (brace) {
      return {
        labelStart: m.index,
        labelEnd,
        blankStart: i,
        blankEnd: i + brace[0].length,
      };
    }
    if (dots) {
      let blankStart = i;
      let blankEnd = i + dots[0].length;
      while (blankStart < blankEnd && /[\s\u00a0]/.test(flat[blankStart])) blankStart += 1;
      while (blankEnd > blankStart && /[\s\u00a0]/.test(flat[blankEnd - 1])) blankEnd -= 1;
      return {
        labelStart: m.index,
        labelEnd,
        blankStart,
        blankEnd: Math.max(blankEnd, blankStart),
      };
    }
    return {
      labelStart: m.index,
      labelEnd,
      blankStart: i,
      blankEnd: i,
    };
  }
  return null;
};

/**
 * Tách nhãn từ 1 dòng Mammoth.
 * Hỗ trợ cả dạng "Nhãn:\t" và "Nhãn: ...... Nhãn2: ......" trên cùng dòng.
 */
const extractLabelsFromLine = (line) => {
  const cleaned = String(line || '').replace(/\u00a0/g, ' ').trim();
  if (!cleaned || !cleaned.includes(':')) return [];

  const results = [];
  const used = new Set();

  // Quét mọi đoạn kết thúc bằng `:`, ưu tiên khớp alias đã biết
  const re = /([^:\n\r]{2,70}?)\s*:/gu;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    // chỉ lấy phần nhãn gần dấu : (không kéo cả câu dài phía trước)
    let raw = m[1].trim();
    // cắt từ sau dấu câu / gạch đầu dòng gần nhất
    const cut = Math.max(
      raw.lastIndexOf(';'),
      raw.lastIndexOf('.'),
      raw.lastIndexOf('!'),
      raw.lastIndexOf('?'),
      raw.lastIndexOf('- '),
    );
    if (cut >= 0 && cut < raw.length - 2) {
      raw = raw.slice(cut + 1).trim();
    }
    // lấy tối đa ~8 từ cuối (nhãn thường ngắn)
    const words = raw.split(/\s+/);
    if (words.length > 8) {
      raw = words.slice(-8).join(' ');
    }

    const meta = resolveFieldMeta(raw);
    if (!meta || used.has(meta.key)) continue;

    const after = cleaned.slice(m.index + m[0].length);
    // Sau `:` phải trống / chấm / tab / hết dòng / hoặc tới nhãn kế ("Xxx:")
    const okBlank =
      /^[\s\u00a0]*$/.test(after) ||
      new RegExp(`^[${BLANK_CHARS}\\s\\u00a0]+`).test(after) ||
      /^[\s\u00a0]*[A-Za-zÀ-ỹĐđ(]/.test(after) === false ||
      /^[\s\u00a0{]/.test(after);
    // Nếu ngay sau là chữ thường của câu văn (không phải nhãn mới) thì bỏ
    const afterTrim = after.trimStart();
    if (afterTrim && /^[a-zăâáàảãạ]/iu.test(afterTrim) && !BLANK_RUN.test(afterTrim.slice(0, 8))) {
      // VD: "Kính gửi: Trường..." — nội dung cố định
      if (!new RegExp(`^[${BLANK_CHARS}\\s\\u00a0{]`).test(afterTrim) && !/^[A-ZÀ-ỸĐ]/.test(afterTrim)) {
        continue;
      }
    }
    if (!okBlank && afterTrim && !BLANK_RUN.test(afterTrim) && !/^\{/.test(afterTrim)) {
      // cho phép nếu phần còn lại bắt đầu bằng nhãn kế ("Mã số...")
      if (!/^[A-Za-zÀ-ỹĐđ(][^:]{1,40}:/.test(afterTrim)) continue;
    }

    used.add(meta.key);
    results.push(meta);
  }

  return results;
};

const detectInlineExtraFields = (flat) => {
  const extras = [];

  const ngay = /Cần\s*Thơ,\s*ngày([\s\u00a0.…‧_\u2026\dthángnăm]{2,60})/iu.exec(flat);
  if (ngay && (BLANK_RUN.test(ngay[1]) || /\s{2,}/.test(ngay[1]))) {
    extras.push({
      key: 'NGAY_LAM_DON',
      label: 'Ngày làm đơn',
      labelStart: ngay.index,
      labelEnd: ngay.index + 'Cần Thơ, ngày'.length,
      blankStart: ngay.index + ngay[0].length - ngay[1].length,
      blankEnd: ngay.index + ngay[0].length,
    });
  }

  const nam = /nghỉ\s*phép\s*năm\s*([.…‧_\u2026]{2,})/iu.exec(flat);
  if (nam) {
    const blankStart = nam.index + nam[0].length - nam[1].length;
    extras.push({
      key: 'NAM_NGHI_PHEP',
      label: 'Năm nghỉ phép',
      labelStart: nam.index,
      labelEnd: blankStart,
      blankStart,
      blankEnd: nam.index + nam[0].length,
    });
  }

  const soNgay = /,\s*([.…‧_\u2026]{2,})\s*ngày\s*\(\s*từ\s*ngày/iu.exec(flat);
  if (soNgay) {
    const blankStart = soNgay.index + soNgay[0].indexOf(soNgay[1]);
    extras.push({
      key: 'SO_NGAY_NGHI',
      label: 'Số ngày nghỉ',
      labelStart: soNgay.index,
      labelEnd: blankStart,
      blankStart,
      blankEnd: blankStart + soNgay[1].length,
    });
  }

  return extras;
};

/**
 * Nhận diện chỗ điền từ file DOCX:
 * - Ưu tiên dòng Mammoth (ổn định với mọi kiểu bố cục)
 * - Map vị trí trên XML để điền lúc generate
 * - Không sửa nội dung file mẫu
 */
export const detectFieldsFromBlankDocx = async (buffer) => {
  let mammothText = '';
  try {
    const result = await mammoth.extractRawText({ buffer });
    mammothText = result.value || '';
  } catch {
    // ignore
  }

  const zip = new PizZip(buffer);
  const xml = zip.file('word/document.xml')?.asText() || '';
  const { flat } = mapDocxTextRuns(xml);

  const ordered = [];
  const usedKeys = new Set();

  const add = (meta, positions = null) => {
    if (!meta?.key || usedKeys.has(meta.key)) return;
    usedKeys.add(meta.key);
    ordered.push({
      key: meta.key,
      label: meta.label,
      labelStart: positions?.labelStart ?? -1,
      labelEnd: positions?.labelEnd ?? -1,
      blankStart: positions?.blankStart ?? -1,
      blankEnd: positions?.blankEnd ?? -1,
    });
  };

  // A) Theo dòng Mammoth — đọc được hầu hết mẫu hành chính
  for (const line of mammothText.split(/\n+/)) {
    for (const meta of extractLabelsFromLine(line)) {
      const positions = locateLabelBlankInFlat(flat, meta.label) ||
        locateLabelBlankInFlat(flat, normalizeLabel(line.split(':')[0]));
      add(meta, positions);
    }
  }

  // B) Thêm pattern inline không theo dòng
  for (const extra of detectInlineExtraFields(flat)) {
    add({ key: extra.key, label: extra.label }, extra);
  }

  // C) Fallback: nếu Mammoth kém, quét nhãn đã biết trên flat XML
  if (ordered.length === 0) {
    for (const rule of LABEL_KEY_ALIASES) {
      const sampleLabels = [rule.label];
      // thử tìm theo chính pattern nguồn bằng cách scan `:` gần các từ khóa
      const keyword = rule.label.split('/')[0].trim();
      const pos = locateLabelBlankInFlat(flat, keyword);
      if (pos) add({ key: rule.key, label: rule.label }, pos);
      else {
        for (const l of sampleLabels) {
          const p = locateLabelBlankInFlat(flat, l);
          if (p) {
            add({ key: rule.key, label: rule.label }, p);
            break;
          }
        }
      }
    }
  }

  return ordered;
};

/** Sync helper dùng khi đã có plain text (tests/cũ). */
export const detectBlankFieldsFromText = (text) => {
  const ordered = [];
  const usedKeys = new Set();
  for (const line of String(text || '').split(/\n+/)) {
    for (const meta of extractLabelsFromLine(line)) {
      if (usedKeys.has(meta.key)) continue;
      usedKeys.add(meta.key);
      ordered.push({
        key: meta.key,
        label: meta.label,
        labelStart: -1,
        labelEnd: -1,
        blankStart: -1,
        blankEnd: -1,
      });
    }
  }
  for (const extra of detectInlineExtraFields(text)) {
    if (usedKeys.has(extra.key)) continue;
    usedKeys.add(extra.key);
    ordered.push(extra);
  }
  return ordered;
};

const replaceFlatRangeInXml = (xml, runs, start, end, replacement) => {
  if (end < start || start < 0) return xml;

  if (end === start) {
    const run =
      runs.find((r) => r.flatStart <= start && start <= r.flatEnd) ||
      runs.find((r) => r.flatStart >= start);
    if (!run) return xml;
    const offset = Math.max(0, Math.min(run.text.length, start - run.flatStart));
    const nextText = run.text.slice(0, offset) + replacement + run.text.slice(offset);
    return (
      xml.slice(0, run.textXmlStart) + encodeXmlText(nextText) + xml.slice(run.textXmlEnd)
    );
  }

  const touched = runs.filter((r) => r.flatEnd > start && r.flatStart < end);
  if (touched.length === 0) return xml;

  let nextXml = xml;
  for (let i = touched.length - 1; i >= 0; i -= 1) {
    const run = touched[i];
    const localStart = Math.max(0, start - run.flatStart);
    const localEnd = Math.min(run.text.length, end - run.flatStart);
    const nextText =
      i === 0
        ? run.text.slice(0, localStart) + replacement + run.text.slice(localEnd)
        : run.text.slice(0, localStart) + run.text.slice(localEnd);
    nextXml =
      nextXml.slice(0, run.textXmlStart) +
      encodeXmlText(nextText) +
      nextXml.slice(run.textXmlEnd);
  }
  return nextXml;
};

/** Điền chỗ trống lúc preview/generate — không sửa file mẫu lưu trữ. */
export const fillBlankFieldsInDocx = async (buffer, data = {}) => {
  const detected = await detectFieldsFromBlankDocx(buffer);
  const fillable = detected.filter((f) => f.blankStart >= 0);
  if (!fillable.length) return buffer;

  const zip = new PizZip(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) return buffer;

  let xml = docFile.asText();
  const ordered = [...fillable].sort((a, b) => b.blankStart - a.blankStart);

  for (const field of ordered) {
    const raw = data[field.key];
    if (raw === undefined || raw === null || raw === '') continue;
    const value = String(raw);
    const { runs } = mapDocxTextRuns(xml);
    const blankLen = Math.max(0, field.blankEnd - field.blankStart);
    let replacement = value;
    if (blankLen > 0 && value.length < blankLen) {
      replacement = value + ' '.repeat(blankLen - value.length);
    }
    xml = replaceFlatRangeInXml(xml, runs, field.blankStart, field.blankEnd, replacement);
  }

  zip.file('word/document.xml', xml);
  return zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' });
};

export const prepareDocxTemplateFromBlanks = async (buffer) => {
  const fields = (await detectFieldsFromBlankDocx(buffer)).map((f) => ({
    key: f.key,
    label: f.label,
  }));
  return { buffer, fields, injected: false, detected: fields.length > 0 };
};
