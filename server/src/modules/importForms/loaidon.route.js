// [SHARED-BE] Import mẫu Word — admin upload; student FE đọc danh sách/chi tiết
import { Router } from 'express';
import multer from 'multer';
import loaiDonController from './loaidon.controller.js';
import { authenticate } from '../../shared/middlewares/authenticate.js';
import { authorize } from '../../shared/middlewares/authorize.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { ROLES } from '../../config/roles.js';

const router = Router();
const upload = multer({ dest: 'uploads/' });
const adminOnly = [authenticate, authorize(ROLES.ADMIN)];

router.get('/', asyncHandler(loaiDonController.getAll.bind(loaiDonController)));

router.post(
  '/preview',
  authenticate,
  asyncHandler(loaiDonController.previewFile.bind(loaiDonController)),
);

router.get(
  '/:id/download',
  authenticate,
  asyncHandler(loaiDonController.downloadTemplate.bind(loaiDonController)),
);

router.get('/:id', asyncHandler(loaiDonController.getById.bind(loaiDonController)));

router.post(
  '/',
  ...adminOnly,
  upload.single('file'),
  asyncHandler(loaiDonController.import.bind(loaiDonController)),
);
router.put('/:id', ...adminOnly, asyncHandler(loaiDonController.update.bind(loaiDonController)));
router.delete('/:id', ...adminOnly, asyncHandler(loaiDonController.delete.bind(loaiDonController)));

export default router;
