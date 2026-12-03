import { Router } from 'express';
import { createOrder, getOrderById } from '../controllers/order.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.post('/', authorizeRoles('CANTEEN_STAFF', 'ADMIN', 'STUDENT'), createOrder);
router.get('/:id', authorizeRoles('CANTEEN_STAFF', 'ADMIN', 'STUDENT'), getOrderById);

export default router;
