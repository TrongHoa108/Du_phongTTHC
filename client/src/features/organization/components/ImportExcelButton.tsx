import { Upload, Button, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import type { ImportResult } from '../types/organization.types';
import { showImportFeedback } from '../utils/formatImportFeedback';

interface ImportExcelButtonProps {
  onImport: (file: File) => Promise<{ data: { data: ImportResult } }>;
  onDone?: () => void;
}

export function ImportExcelButton({ onImport, onDone }: ImportExcelButtonProps) {
  return (
    <Upload
      accept=".xlsx,.xls,.csv"
      showUploadList={false}
      beforeUpload={(file) => {
        onImport(file)
          .then((res) => {
            const { success, errors } = res.data.data;
            showImportFeedback(success, errors);
            onDone?.();
          })
          .catch((err: { response?: { data?: { error?: { message?: string } } } }) => {
            const msg = err.response?.data?.error?.message;
            message.error(msg || 'Không thể upload file. Vui lòng thử lại.');
          });
        return false;
      }}
    >
      <Button icon={<UploadOutlined />}>Import Excel</Button>
    </Upload>
  );
}
