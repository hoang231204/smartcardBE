import { Router } from 'express';
import { handleGetMyWallet, handleListWallets } from '../controllers/wallet.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', authorizeRoles('ADMIN', 'CANTEEN_STAFF'), handleListWallets);
router.get('/me', authorizeRoles('STUDENT'), handleGetMyWallet);

export default router;
