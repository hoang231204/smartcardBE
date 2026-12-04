import { Router } from 'express';
import {
  createAdminUser,
  deleteAdminUser,
  listAdminUsers,
  updateAdminUser,
  updateAdminUserStatus,
} from '../controllers/adminUser.controller';
import { handleAdminTopUp } from '../controllers/wallet.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { ApduLog } from '../models';

const router = Router();

router.use(authenticateJWT, authorizeRoles('ADMIN'));

router.post('/wallets/top-up', handleAdminTopUp);

router.get('/users', listAdminUsers);
router.post('/users', createAdminUser);
router.put('/users/:id', updateAdminUser);
router.patch('/users/:id/status', updateAdminUserStatus);
router.delete('/users/:id', deleteAdminUser);

router.get('/apdu-logs', async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const where: Record<string, unknown> = {};
  if (req.query.cardId) {
    where.cardId = String(req.query.cardId);
  }
  const logs = await ApduLog.findAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
  });
  res.status(200).json({
    success: true,
    data: logs.map((l) => ({
      id: Number(l.id),
      sessionId: l.sessionId,
      cardId: l.cardId,
      commandName: l.commandName,
      commandHexMasked: l.commandHexMasked,
      statusWord: l.statusWord,
      executionTimeMs: l.executionTimeMs,
      createdAt: l.createdAt,
    })),
  });
});

export default router;
