import * as formService from './form.service.js';
import { successResponse } from '../../shared/utils/apiResponse.js';
import { HTTP_STATUS } from '../../shared/constants/httpStatus.js';
import { ForbiddenError } from '../../shared/errors/AppError.js';
import { ROLES } from '../../config/roles.js';

export const getTemplates = async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const templates = await formService.getTemplates(isAdmin);
  return successResponse(res, templates);
};

export const getTemplate = async (req, res) => {
  const template = await formService.getTemplate(req.params.id);
  return successResponse(res, template);
};

export const createTemplate = async (req, res) => {
  const template = await formService.createTemplate(req.body, req.user.id);
  return successResponse(res, template, 'Tạo biểu mẫu thành công', HTTP_STATUS.CREATED);
};

export const updateTemplate = async (req, res) => {
  const template = await formService.updateTemplate(req.params.id, req.body);
  return successResponse(res, template, 'Cập nhật biểu mẫu thành công');
};

export const deleteTemplate = async (req, res) => {
  await formService.deleteTemplate(req.params.id);
  return successResponse(res, null, 'Xóa biểu mẫu thành công');
};

export const getSubmissions = async (req, res) => {
  if (req.user?.role === ROLES.STUDENT) {
    throw new ForbiddenError('Sinh viên chỉ xem được hồ sơ của mình');
  }
  const submissions = await formService.getSubmissions(req.query);
  return successResponse(res, submissions);
};

export const getMySubmissions = async (req, res) => {
  const submissions = await formService.getMySubmissions(req.user.id);
  return successResponse(res, submissions);
};

export const getSubmission = async (req, res) => {
  const submission = await formService.getSubmission(req.params.id);
  return successResponse(res, submission);
};

export const createSubmission = async (req, res) => {
  const submission = await formService.createSubmission(req.body, req.user.id);
  return successResponse(res, submission, 'Tạo hồ sơ nháp thành công', HTTP_STATUS.CREATED);
};

export const updateSubmission = async (req, res) => {
  const submission = await formService.updateSubmission(req.params.id, req.body, req.user.id);
  return successResponse(res, submission, 'Cập nhật hồ sơ thành công');
};

export const exportSubmission = async (req, res) => {
  const format = req.query.format === 'pdf' ? 'pdf' : 'docx';
  const result = await formService.exportSubmission(req.params.id, format, req.user.id);
  res.setHeader('Content-Type', result.contentType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${result.fileName}"; filename*=UTF-8''${encodeURIComponent(result.fileName)}`,
  );
  return res.send(result.buffer);
};

export const submitForm = async (req, res) => {
  const format = req.body?.exportFormat === 'pdf' ? 'pdf' : 'docx';
  const submission = await formService.submitForm(req.params.id, req.user.id, format);
  return successResponse(res, submission, 'Nộp biểu mẫu thành công');
};
