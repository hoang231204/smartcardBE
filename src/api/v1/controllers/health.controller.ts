import { Request, Response } from 'express';
import { sequelize } from '../../../config/database';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  let dbStatus = 'disconnected';
  try {
    await sequelize.authenticate();
    dbStatus = 'connected';
  } catch {
    dbStatus = 'disconnected';
  }

  res.status(200).json({
    success: true,
    status: 'ok',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
}
