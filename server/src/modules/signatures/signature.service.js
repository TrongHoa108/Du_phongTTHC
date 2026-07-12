import crypto from 'crypto';
import Signature from './signature.model.js';
import GeneratedFile from '../convertFileAndSubmit/GeneratedFile.model.js';
import User from '../users/user.model.js';
import * as workflowRepository from '../workflows/workflow.repository.js';
import { getCurrentStepDef, canHandleStep } from '../workflows/engines/workflowEngine.js';
import { listProviders, requestSignature, verifySignatureValue } from './caAdapter.js';
import { stampAndSaveSignedDocument } from './pdfStamp.service.js';
import { NotFoundError, ForbiddenError, ValidationError } from '../../shared/errors/AppError.js';

export const getProviders = () => listProviders();

const resolveInstance = async (fileOrSubmissionId) => {
  let instance = await workflowRepository.findInstanceByGeneratedFile(fileOrSubmissionId);
  if (!instance) {
    instance = await workflowRepository.findInstanceById(fileOrSubmissionId);
  }
  if (!instance) throw new NotFoundError('Không tìm thấy quy trình cho hồ sơ này');
  return instance;
};

const isDataImage = (value) => /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(String(value || ''));

export const signSubmission = async (fileOrSubmissionId, user, payload = {}) => {
  const { provider, pin, smartCaUsername, comment, stampImageUrl, placement } = payload;

  if (!provider) {
    throw new ValidationError('Vui lòng chọn phương thức ký');
  }

  const isHandwritten = provider === 'handwritten';

  const instance = await resolveInstance(fileOrSubmissionId);
  const workflow = instance.workflowId || (await workflowRepository.findWorkflowById(instance.workflowId));
  if (!workflow) throw new NotFoundError('Không tìm thấy cấu hình quy trình');

  const currentStep = getCurrentStepDef(workflow, instance.currentStepOrder);
  if (!currentStep) {
    throw new ValidationError('Không xác định được bước quy trình hiện tại');
  }
  if (!canHandleStep(currentStep.role, user.role)) {
    throw new ForbiddenError('Bạn không có quyền ký bước này trong quy trình');
  }

  const fileId = instance.generatedFileId?._id || instance.generatedFileId;
  const file = await GeneratedFile.findById(fileId);
  if (!file) throw new NotFoundError('Không tìm thấy hồ sơ cần ký');

  const signer = await User.findById(user.id).select(
    'fullName email signatureImageUrl signatureImagePublicId',
  );
  if (!signer) throw new NotFoundError('Không tìm thấy người ký');

  let effectiveStamp = '';
  if (isHandwritten) {
    if (stampImageUrl && (isDataImage(stampImageUrl) || /^https?:\/\//i.test(stampImageUrl))) {
      effectiveStamp = stampImageUrl;
    } else if (signer.signatureImageUrl) {
      effectiveStamp = signer.signatureImageUrl;
    }
    if (!effectiveStamp) {
      throw new ValidationError(
        'Vui lòng vẽ chữ ký tay hoặc dùng ảnh chữ ký đã lưu trong Tài khoản.',
      );
    }
  } else {
    effectiveStamp = stampImageUrl || signer.signatureImageUrl || '';
    if (!effectiveStamp) {
      throw new ValidationError(
        'Bạn chưa có ảnh chữ ký. Vào Tài khoản & chữ ký số để tải ảnh chữ ký trước khi ký duyệt.',
      );
    }
  }

  const sourceBytesHash = crypto
    .createHash('sha256')
    .update(String(file.duongDanFile))
    .digest('hex');

  const caResult = await requestSignature({
    provider,
    pin,
    smartCaUsername,
    documentHash: sourceBytesHash,
    signer: { id: String(signer._id), fullName: signer.fullName, email: signer.email },
  });

  const stamped = await stampAndSaveSignedDocument({
    sourceFileUrl: file.duongDanFile,
    stampImageUrl: effectiveStamp,
    signerName: signer.fullName,
    providerLabel: caResult.providerLabel,
    certSerial: caResult.certSerial,
    signedAt: caResult.signedAt,
    signatureKind: isHandwritten ? 'handwritten' : 'digital',
    placement,
  });

  const signature = await Signature.create({
    generatedFileId: file._id,
    workflowInstanceId: instance._id,
    stepOrder: instance.currentStepOrder,
    signedBy: signer._id,
    provider,
    status: 'signed',
    certSerial: caResult.certSerial,
    certSubject: caResult.certSubject,
    documentHash: stamped.documentHash,
    signatureValue: caResult.signatureValue,
    signedFileUrl: stamped.signedFileUrl,
    stampImageUrl: isDataImage(effectiveStamp) ? '' : effectiveStamp,
    comment: comment || '',
    signedAt: caResult.signedAt,
    meta: {
      providerLabel: caResult.providerLabel,
      mode: caResult.mode,
      isMock: caResult.isMock,
      originalFileUrl: file.duongDanFile,
      signatureKind: isHandwritten ? 'handwritten' : 'digital',
    },
  });

  file.duongDanFile = stamped.signedFileUrl;
  file.fileMimeType = 'application/pdf';
  file.originalFileName = file.originalFileName
    ? file.originalFileName.replace(/\.[^.]+$/, '') + (isHandwritten ? '_hand_signed.pdf' : '_signed.pdf')
    : `${isHandwritten ? 'hand_signed' : 'signed'}_${file._id}.pdf`;
  await file.save();

  return {
    signature,
    signedFileUrl: stamped.signedFileUrl,
    documentHash: stamped.documentHash,
    provider: caResult.provider,
    providerLabel: caResult.providerLabel,
    certSerial: caResult.certSerial,
    isMock: caResult.isMock,
  };
};

export const verifySignature = async (signatureId) => {
  const signature = await Signature.findById(signatureId);
  if (!signature) throw new NotFoundError('Không tìm thấy chữ ký');

  const result = verifySignatureValue({
    documentHash: signature.documentHash,
    signatureValue: signature.signatureValue,
    certSerial: signature.certSerial,
  });

  if (result.valid && signature.status !== 'verified') {
    signature.status = 'verified';
    await signature.save();
  }

  return {
    signatureId: signature._id,
    ...result,
    provider: signature.provider,
    signedAt: signature.signedAt,
    signedFileUrl: signature.signedFileUrl,
  };
};

export const listSignaturesForFile = async (generatedFileId) =>
  Signature.find({ generatedFileId }).sort({ signedAt: -1 }).lean();

const resolveStudentStampImage = (stampImageUrl, signer) => {
  if (stampImageUrl && (isDataImage(stampImageUrl) || /^https?:\/\//i.test(stampImageUrl))) {
    return stampImageUrl;
  }
  if (signer.signatureImageUrl) return signer.signatureImageUrl;
  return '';
};

/** Sinh viên ký tay lên file PDF (trước khi nộp đơn) — không cần quyền bước workflow */
export const stampStudentHandwrittenOnSource = async ({
  sourceFileUrl,
  user,
  stampImageUrl,
  placement,
}) => {
  if (!user?.id) {
    throw new ValidationError('Cần đăng nhập để ký tay trên đơn');
  }

  const signer = await User.findById(user.id).select(
    'fullName email role signatureImageUrl signatureImagePublicId',
  );
  if (!signer) throw new NotFoundError('Không tìm thấy người ký');
  if (signer.role !== 'student') {
    throw new ForbiddenError('Chỉ sinh viên mới được ký tay trên đơn nộp');
  }

  const effectiveStamp = resolveStudentStampImage(stampImageUrl, signer);
  if (!effectiveStamp) {
    throw new ValidationError('Vui lòng vẽ chữ ký tay hoặc dùng ảnh chữ ký đã lưu');
  }

  const sourceBytesHash = crypto
    .createHash('sha256')
    .update(String(sourceFileUrl))
    .digest('hex');

  const caResult = await requestSignature({
    provider: 'handwritten',
    documentHash: sourceBytesHash,
    signer: { id: String(signer._id), fullName: signer.fullName, email: signer.email },
  });

  const stamped = await stampAndSaveSignedDocument({
    sourceFileUrl,
    stampImageUrl: effectiveStamp,
    signerName: signer.fullName,
    providerLabel: caResult.providerLabel,
    certSerial: caResult.certSerial,
    signedAt: caResult.signedAt,
    signatureKind: 'handwritten',
    placement,
  });

  return {
    signedFileUrl: stamped.signedFileUrl,
    documentHash: stamped.documentHash,
    effectiveStamp,
    caResult,
    signer,
  };
};

export const recordStudentHandwrittenSignature = async ({
  generatedFileId,
  workflowInstanceId,
  signedBy,
  stampMeta,
  originalFileUrl,
}) =>
  Signature.create({
    generatedFileId,
    workflowInstanceId,
    stepOrder: 0,
    signedBy,
    provider: 'handwritten',
    status: 'signed',
    certSerial: stampMeta.caResult.certSerial,
    certSubject: stampMeta.caResult.certSubject,
    documentHash: stampMeta.documentHash,
    signatureValue: stampMeta.caResult.signatureValue,
    signedFileUrl: stampMeta.signedFileUrl,
    stampImageUrl: isDataImage(stampMeta.effectiveStamp) ? '' : stampMeta.effectiveStamp,
    comment: 'Sinh viên ký tay khi nộp đơn',
    signedAt: stampMeta.caResult.signedAt,
    meta: {
      providerLabel: stampMeta.caResult.providerLabel,
      mode: stampMeta.caResult.mode,
      isMock: stampMeta.caResult.isMock,
      originalFileUrl,
      signatureKind: 'handwritten',
      signedByRole: 'student',
    },
  });
