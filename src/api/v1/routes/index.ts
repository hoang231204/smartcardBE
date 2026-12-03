import { Router } from 'express';
import adminRoutes from './admin.routes';
import authRoutes from './auth.routes';
import cardRoutes from './card.routes';
import healthRoutes from './health.routes';
import menuRoutes from './menu.routes';
import orderRoutes from './order.routes';
import paymentRoutes from './payment.routes';
import studentRoutes from './student.routes';
import transactionRoutes from './transaction.routes';
import walletRoutes from './wallet.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/cards', cardRoutes);
router.use('/students', studentRoutes);
router.use('/wallets', walletRoutes);
router.use('/admin', adminRoutes);
router.use('/menu-items', menuRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/transactions', transactionRoutes);

export default router;
