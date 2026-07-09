import fs from 'fs';
import path from 'path';
import libre from 'libreoffice-convert';
import * as formRepository from './form.repository.js';
import { generateManualFormDocx } from './manualFormDocxGenerator.js';
import { generateManualFormPdf } from './manualFormPdfGenerator.js';
import { NotFoundError, ValidationError } from '../../shared/errors/AppError.js';
import { SUBMISSION_STATUS } from '../../shared/constants/submissionStatus.js';
import * as workflowService from '../workflows/workflow.service.js';

const generateSubmissionCode = async () => {
  const count = await formRepository.countSubmissions();
  const year = new Date().getFullYear();
  return `HS-${year}-${String(count + 1).padStart(5, '0')}`;
};

const validateFormData = (template, formData) => {
  const errors = [];
  for (const field of template.fields || []) {
    if (!field.required) continue;
    const val = formData?.[field.name];
    if (val === undefined || val === null || val === '') {
      errors.push(`Thiếu trường bắt buộc: ${field.label}`);
    }
  }
  if (errors.length) throw new ValidationError(errors.join('; '));
};

const saveExportBuffer = (buffer, fileName) => {
  const saveDir = path.join(import.meta.dirname, '../../generated-files');
  if (!fs.existsSync(saveDir)) fs.mkdirSync(saveDir, { recursive: true });
  const stored = `${Date.now()}_${fileName}`;
  const filePath = path.join(saveDir, stored);
  fs.writeFileSync(filePath, buffer);
  return { filePath, stored };
};

const convertDocxToPdf = (buffer) =>
  new Promise((resolve, reject) => {
    libre.convert(buffer, '.pdf', undefined, (err, done) => {
      if (err) return reject(err);
      resolve(done);
    });
  });

const buildSubmissionExport = async (template, formData = {}, format = 'docx') => {
  const docxBuffer = generateManualFormDocx(template, formData);

  if (format !== 'pdf') {
    return {
      buffer: docxBuffer,
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileName: `${template.code}.docx`,
      actualFormat: 'docx',
    };
  }

  try {
    const pdfBuffer = await generateManualFormPdf(template, formData);
    return {
      buffer: pdfBuffer,
      contentType: 'application/pdf',
      fileName: `${template.code}.pdf`,
      actualFormat: 'pdf',
    };
  } catch {
    try {
      const pdfBuffer = await convertDocxToPdf(docxBuffer);
      return {
        buffer: pdfBuffer,
        contentType: 'application/pdf',
        fileName: `${template.code}.pdf`,
        actualFormat: 'pdf',
      };
    } catch {
      throw new ValidationError('Không xuất được PDF. Vui lòng thử lại hoặc xuất DOCX.');
    }
  }
};

export const getTemplates = (admin = false) =>
  admin ? formRepository.findAllTemplates() : formRepository.findActiveTemplates();

export const getTemplate = async (id) => {
  const template = await formRepository.findTemplateById(id);
  if (!template) throw new NotFoundError('Form template not found');
  return template;
};

export const createTemplate = async (data, userId) => {
  if (!data.code || !data.name) {
    throw new ValidationError('Thiếu mã hoặc tên biểu mẫu');
  }
  const existing = await formRepository.findTemplateByCode(data.code);
  if (existing) throw new ValidationError('Mã biểu mẫu đã tồn tại');
  return formRepository.createTemplate({ ...data, createdBy: userId });
};

export const updateTemplate = async (id, data) => {
  const template = await formRepository.updateTemplate(id, data);
  if (!template) throw new NotFoundError('Form template not found');
  return template;
};

export const deleteTemplate = async (id) => {
  const template = await formRepository.deleteTemplate(id);
  if (!template) throw new NotFoundError('Form template not found');
  return template;
};

export const getSubmissions = (query) => formRepository.findSubmissions(query);

export const getMySubmissions = (userId) => formRepository.findSubmissionsByUser(userId);

export const getSubmission = async (id) => {
  const submission = await formRepository.findSubmissionById(id);
  if (!submission) throw new NotFoundError('Submission not found');
  return submission;
};

export const createSubmission = async (data, userId) => {
  const template = await formRepository.findTemplateById(data.formId);
  if (!template || !template.isActive) {
    throw new NotFoundError('Biểu mẫu không tồn tại hoặc đã tắt');
  }
  const code = await generateSubmissionCode();
  return formRepository.createSubmission({
    formId: data.formId,
    submissionCode: code,
    submittedBy: userId,
    formData: data.formData || {},
    status: SUBMISSION_STATUS.DRAFT,
  });
};

export const updateSubmission = async (id, data, userId) => {
  const submission = await formRepository.findSubmissionById(id);
  if (!submission) throw new NotFoundError('Submission not found');
  if (submission.submittedBy._id?.toString() !== userId && submission.submittedBy.toString() !== userId) {
    throw new ValidationError('Not authorized');
  }
  if (submission.status !== SUBMISSION_STATUS.DRAFT) {
    throw new ValidationError('Chỉ sửa được hồ sơ nháp');
  }
  if (data.formData) {
    const template = submission.formId;
    validateFormData(template, data.formData);
  }
  return formRepository.updateSubmission(id, {
    formData: data.formData ?? submission.formData,
    notes: data.notes ?? submission.notes,
  });
};

export const exportSubmission = async (id, format = 'docx', userId) => {
  const submission = await formRepository.findSubmissionById(id);
  if (!submission) throw new NotFoundError('Submission not found');
  if (
    submission.submittedBy._id?.toString() !== userId &&
    submission.submittedBy.toString() !== userId
  ) {
    throw new ValidationError('Not authorized');
  }

  const template = submission.formId;
  return buildSubmissionExport(template, submission.formData || {}, format);
};

export const submitForm = async (id, userId, exportFormat = 'docx') => {
  const submission = await formRepository.findSubmissionById(id);
  if (!submission) throw new NotFoundError('Submission not found');
  if (submission.submittedBy._id?.toString() !== userId && submission.submittedBy.toString() !== userId) {
    throw new ValidationError('Not authorized to submit this form');
  }
  if (submission.status !== SUBMISSION_STATUS.DRAFT) {
    throw new ValidationError('Submission already submitted');
  }

  const template = submission.formId;
  validateFormData(template, submission.formData || {});
  const exported = await buildSubmissionExport(template, submission.formData || {}, exportFormat);
  const { filePath, stored } = saveExportBuffer(exported.buffer, exported.fileName);

  await workflowService.startWorkflowForSubmission(id, template);

  return formRepository.updateSubmission(id, {
    status: SUBMISSION_STATUS.IN_REVIEW,
    submittedAt: new Date(),
    currentStepOrder: 1,
    exportedFilePath: filePath,
    exportedFileName: stored,
    exportedFileMimeType: exported.contentType,
  });
};
