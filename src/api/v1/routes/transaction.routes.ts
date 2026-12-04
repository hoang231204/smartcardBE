import { Router } from 'express';
import { deleteTransaction, listTransactions } from '../controllers/transaction.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', authorizeRoles('STUDENT', 'ADMIN', 'CANTEEN_STAFF'), listTransactions);
router.delete('/:id', authorizeRoles('ADMIN'), deleteTransaction);

export default router;
