import { Router } from 'express';
import {
  handleDeleteWallet,
  handleGetMyWallet,
  handleListWallets,
  handleUpdateWalletStatus,
} from '../controllers/wallet.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', authorizeRoles('ADMIN', 'CANTEEN_STAFF'), handleListWallets);
router.get('/me', authorizeRoles('STUDENT'), handleGetMyWallet);
router.patch('/:id/status', authorizeRoles('ADMIN'), handleUpdateWalletStatus);
router.delete('/:id', authorizeRoles('ADMIN'), handleDeleteWallet);

export default router;
