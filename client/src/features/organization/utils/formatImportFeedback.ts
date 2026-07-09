import { message } from 'antd';
import type { ImportError } from '../types/organization.types';

const uniqueValues = (errors: ImportError[], key: keyof NonNullable<ImportError['detail']>) =>
  [...new Set(errors.map((e) => e.detail?.[key]).filter(Boolean) as string[])];

const hintByCode = (code: string, errors: ImportError[]): string | null => {
  switch (code) {
    case 'MISSING_BOMON': {
      const names = uniqueValues(errors, 'name');
      if (names.length === 0) {
        return 'Hãy chọn Khoa và Bộ môn ở bộ lọc phía trên trước khi import.';
      }
      const list = names.slice(0, 3).join(', ');
      return `Chưa có bộ môn trong hệ thống: ${list}${names.length > 3 ? '…' : ''}.`;
    }
    case 'MISSING_KHOA': {
      const names = uniqueValues(errors, 'name');
      if (names.length === 0) {
        return 'Hãy chọn Khoa bên trái trước khi import bộ môn.';
      }
      return `Chưa có khoa trong hệ thống: ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}.`;
    }
    case 'MISSING_LOP': {
      const names = uniqueValues(errors, 'name');
      if (names.length === 0) {
        return 'Hãy chọn Lớp ở danh sách bên trái trước khi import sinh viên.';
      }
      const list = names.slice(0, 3).join(', ');
      return `Chưa có lớp trong hệ thống: ${list}${names.length > 3 ? '…' : ''}.`;
    }
    case 'MISSING_FIELDS':
      return 'Kiểm tra lại các cột bắt buộc trong file Excel.';
    case 'WRONG_FILE':
      return 'File không đúng loại dữ liệu cho trang này.';
    default:
      return null;
  }
};

const buildSkippedHint = (errors: ImportError[]): string => {
  const grouped = new Map<string, ImportError[]>();
  for (const err of errors) {
    const code = err.code || 'OTHER';
    const list = grouped.get(code) ?? [];
    list.push(err);
    grouped.set(code, list);
  }

  const hints: string[] = [];
  for (const [code, list] of grouped) {
    const hint = hintByCode(code, list);
    if (hint) hints.push(hint);
  }

  if (hints.length === 0) {
    const rows = errors.slice(0, 3).map((e) => e.row).join(', ');
    return `Xem lại dòng ${rows}${errors.length > 3 ? '…' : ''} trong file.`;
  }

  return hints[0];
};

export const showImportFeedback = (success: number, errors: ImportError[]) => {
  const skipped = errors.length;

  if (success > 0 && skipped === 0) {
    message.success(`Đã import ${success} dòng.`);
    return;
  }

  if (success > 0 && skipped > 0) {
    message.success(`Đã import ${success} dòng.`);
    message.info(`${skipped} dòng chưa import — ${buildSkippedHint(errors)}`, 5);
    return;
  }

  if (skipped > 0) {
    message.info(`Chưa import được dòng nào. ${buildSkippedHint(errors)}`, 5);
    return;
  }

  message.info('File không có dữ liệu để import.', 4);
};
