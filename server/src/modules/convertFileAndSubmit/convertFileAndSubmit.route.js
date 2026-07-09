import { Router } from 'express';
import multer from 'multer';
import convertFileAndSubmitController from './convertFileAndSubmit.controller.js';
import { authenticate } from '../../shared/middlewares/authenticate.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();
const upload = multer({ dest: 'uploads/' });

router.get('/view-file', authenticate, asyncHandler(convertFileAndSubmitController.viewFile));
router.post(
  '/submit-filled',
  authenticate,
  upload.single('file'),
  asyncHandler(convertFileAndSubmitController.submitFilled),
);
router.get('/', authenticate, asyncHandler(convertFileAndSubmitController.getAll));

export default router;
