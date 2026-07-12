// [SHARED-BE] Routes convert/preview/generate — student FE + admin portal
import { Router } from 'express';
import multer from 'multer';
import convertFileAndSubmitController from './convertFileAndSubmit.controller.js';
import { authenticate } from '../../shared/middlewares/authenticate.js';
import { optionalAuthenticate } from '../../shared/middlewares/optionalAuthenticate.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();
const upload = multer({ dest: 'uploads/' });

router.get('/view-file', authenticate, asyncHandler(convertFileAndSubmitController.viewFile));

// [STUDENT-FE] Preview/generate: JWT nếu có; không bắt buộc để tương thích FE hiện tại
router.post(
  '/preview',
  optionalAuthenticate,
  upload.single('ANH_THE'),
  asyncHandler(convertFileAndSubmitController.previewFile),
);
router.post(
  '/generate',
  optionalAuthenticate,
  upload.single('ANH_THE'),
  asyncHandler(convertFileAndSubmitController.generateFile),
);

router.post(
  '/submit-filled',
  authenticate,
  upload.single('file'),
  asyncHandler(convertFileAndSubmitController.submitFilled),
);

router.get('/', authenticate, asyncHandler(convertFileAndSubmitController.getAll));
router.get('/:id', authenticate, asyncHandler(convertFileAndSubmitController.getById));

export default router;
