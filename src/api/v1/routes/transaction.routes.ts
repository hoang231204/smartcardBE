import { Router } from 'express';
import { listTransactions } from '../controllers/transaction.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', authorizeRoles('STUDENT', 'ADMIN', 'CANTEEN_STAFF'), listTransactions);

export default router;
