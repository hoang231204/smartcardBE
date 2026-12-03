import { Router } from 'express';
import {
  createMenuItem,
  deleteMenuItem,
  getMenuItem,
  listMenuItems,
  updateMenuItem,
} from '../controllers/menu.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', listMenuItems);
router.get('/:id', getMenuItem);

router.post('/', authenticateJWT, authorizeRoles('ADMIN', 'CANTEEN_STAFF'), createMenuItem);
router.put('/:id', authenticateJWT, authorizeRoles('ADMIN', 'CANTEEN_STAFF'), updateMenuItem);
router.delete('/:id', authenticateJWT, authorizeRoles('ADMIN'), deleteMenuItem);

export default router;
