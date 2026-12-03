import { Router } from 'express';
import {
  handleConfirmPayment,
  handleInitiatePayment,
} from '../controllers/payment.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.post('/initiate', authorizeRoles('CANTEEN_STAFF', 'ADMIN', 'STUDENT'), handleInitiatePayment);
router.post('/confirm', authorizeRoles('CANTEEN_STAFF', 'ADMIN', 'STUDENT'), handleConfirmPayment);

export default router;
