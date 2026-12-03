import { Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { Wallet } from '../models';
import { getWalletByStudentId, topUpWallet } from '../services/wallet.service';

export async function handleListWallets(req: Request, res: Response): Promise<void> {
  const where: Record<string, unknown> = {};
  if (req.query.studentId) {
    where.studentId = String(req.query.studentId);
  }

  const wallets = await Wallet.findAll({
    where,
    order: [['id', 'ASC']],
  });

  res.status(200).json({
    success: true,
    data: wallets.map((w) => ({
      id: Number(w.id),
      studentId: w.studentId,
      balance: Number(w.balance),
      currency: 'VND',
      status: 'ACTIVE',
      updatedAt: w.updatedAt,
    })),
  });
}

export async function handleGetMyWallet(req: Request, res: Response): Promise<void> {
  const studentId = req.user?.studentId;
  if (!studentId) {
    throw new AppError('Only student accounts have a personal wallet', 403, 'FORBIDDEN');
  }

  const wallet = await getWalletByStudentId(studentId);
  res.status(200).json({ success: true, data: wallet });
}

export async function handleAdminTopUp(req: Request, res: Response): Promise<void> {
  const { studentId, amount } = req.body as { studentId?: string; amount?: number };

  if (!studentId || amount === undefined) {
    throw new AppError('studentId and amount are required', 400, 'INVALID_REQUEST');
  }

  const result = await topUpWallet({
    studentId,
    amount: Number(amount),
    actorUserId: req.user!.userId,
  });

  res.status(200).json({ success: true, data: result });
}
