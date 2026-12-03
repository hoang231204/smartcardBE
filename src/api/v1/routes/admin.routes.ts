import { Router } from 'express';
import { handleAdminTopUp } from '../controllers/wallet.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT, authorizeRoles('ADMIN'));

router.post('/wallets/top-up', handleAdminTopUp);

export default router;
