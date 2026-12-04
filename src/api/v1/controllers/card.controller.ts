import { Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { ApduLog, Card, PaymentChallenge, sequelize, Transaction } from '../models';
import { CardStatus } from '../models/Card';
import {
  changeCardPin,
  findCardOrThrow,
  getCardPinStatus,
  issueCard,
  resetCard,
  scanCard,
  terminateCardSession,
  verifyCardPin,
} from '../services/card.service';
import { ResetMode, simulatorClient } from '../services/simulator.client';

function assertCardOwnershipIfStudent(req: Request, cardStudentId: string): void {
  if (req.user?.role === 'STUDENT' && req.user.studentId !== cardStudentId) {
    throw new AppError('You can only access your own smart card', 403, 'FORBIDDEN');
  }
}

function serializeCard(card: Card) {
  return {
    cardId: card.cardId,
    studentId: card.studentId,
    appletAid: card.appletAid,
    publicKeyHex: card.publicKeyHex,
    lastCounter: Number(card.lastCounter),
    cardStatus: card.cardStatus,
    pinBlocked: card.pinBlocked,
    pinAttemptsRemaining: Number(card.pinAttemptsRemaining),
    simulatorSessionId: card.simulatorSessionId,
    simulatorStatus: card.simulatorStatus,
    sessionExpiresAt: card.sessionExpiresAt,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

export async function handleListCards(req: Request, res: Response): Promise<void> {
  const where: Record<string, unknown> = {};
  if (req.user?.role === 'STUDENT') {
    if (!req.user.studentId) {
      throw new AppError('Student profile not linked to this account', 403, 'FORBIDDEN');
    }
    where.studentId = req.user.studentId;
  } else if (req.query.studentId) {
    where.studentId = String(req.query.studentId);
  }

  const cards = await Card.findAll({
    where,
    order: [['createdAt', 'DESC']],
  });

  res.status(200).json({
    success: true,
    data: cards.map(serializeCard),
  });
}

export async function handleGetCardById(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);
  assertCardOwnershipIfStudent(req, card.studentId);

  res.status(200).json({
    success: true,
    data: serializeCard(card),
  });
}

export async function handleUpdateCardStatus(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);
  const { status, action } = req.body as {
    status?: CardStatus;
    action?: 'SUSPEND' | 'REACTIVATE' | 'REVOKE';
  };

  let nextStatus: CardStatus | undefined = status;
  if (!nextStatus && action) {
    if (action === 'SUSPEND') nextStatus = 'BLOCKED';
    else if (action === 'REACTIVATE') nextStatus = 'ACTIVE';
    else if (action === 'REVOKE') nextStatus = 'REVOKED';
  }

  if (!nextStatus || !['ACTIVE', 'BLOCKED', 'REVOKED'].includes(nextStatus)) {
    throw new AppError('status must be ACTIVE, BLOCKED, or REVOKED', 400, 'INVALID_REQUEST');
  }
  if (card.cardStatus === 'REVOKED' && nextStatus !== 'REVOKED') {
    throw new AppError('Revoked card cannot be reactivated', 409, 'CARD_REVOKED');
  }

  if (nextStatus === 'REVOKED' && card.simulatorSessionId) {
    await simulatorClient.terminateSession(card.simulatorSessionId).catch(() => undefined);
    await card.update({ cardStatus: 'REVOKED', simulatorStatus: 'TERMINATED' });
  } else {
    await card.update({ cardStatus: nextStatus });
  }

  res.status(200).json({
    success: true,
    data: serializeCard(card),
  });
}

export async function handleDeleteCard(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);

  if (card.simulatorSessionId) {
    await simulatorClient.terminateSession(card.simulatorSessionId).catch(() => undefined);
  }

  await sequelize.transaction(async (t) => {
    await Transaction.update({ cardId: null }, { where: { cardId }, transaction: t });
    await PaymentChallenge.destroy({ where: { cardId }, transaction: t });
    await ApduLog.destroy({ where: { cardId }, transaction: t });
    await card.destroy({ transaction: t });
  });

  res.status(200).json({
    success: true,
    data: { deleted: true },
  });
}

export async function handleIssueCard(req: Request, res: Response): Promise<void> {
  const { studentId, initialPin, profile, appletAid } = req.body as {
    studentId?: string;
    initialPin?: string;
    profile?: string;
    appletAid?: string;
  };

  if (!studentId || !initialPin) {
    throw new AppError('studentId and initialPin are required', 400, 'INVALID_REQUEST');
  }

  const result = await issueCard({ studentId, initialPin, profile, appletAid });
  res.status(201).json({ success: true, data: result });
}

export async function handleScanCard(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);
  assertCardOwnershipIfStudent(req, card.studentId);

  const result = await scanCard(cardId);
  res.status(200).json({ success: true, data: result });
}

export async function handleResetCard(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);
  assertCardOwnershipIfStudent(req, card.studentId);

  const mode = ((req.body as { mode?: ResetMode })?.mode ?? 'RESET_CARD') as ResetMode;
  if (mode !== 'RESET_CARD' && mode !== 'RECREATE') {
    throw new AppError('mode must be RESET_CARD or RECREATE', 400, 'INVALID_REQUEST');
  }
  if (mode === 'RECREATE' && req.user?.role !== 'ADMIN') {
    throw new AppError('Only ADMIN can perform RECREATE reset', 403, 'FORBIDDEN');
  }

  const result = await resetCard(cardId, mode);
  res.status(200).json({ success: true, data: result });
}

export async function handleTerminateSession(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const result = await terminateCardSession(cardId);
  res.status(200).json({ success: true, data: result });
}

export async function handleVerifyPin(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);
  assertCardOwnershipIfStudent(req, card.studentId);

  const { pin } = req.body as { pin?: string };
  if (!pin) {
    throw new AppError('pin is required', 400, 'INVALID_REQUEST');
  }

  const result = await verifyCardPin(cardId, pin);
  res.status(200).json({ success: true, data: result });
}

export async function handleChangePin(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);
  assertCardOwnershipIfStudent(req, card.studentId);

  const { oldPin, newPin } = req.body as { oldPin?: string; newPin?: string };
  if (!oldPin || !newPin) {
    throw new AppError('oldPin and newPin are required', 400, 'INVALID_REQUEST');
  }

  const result = await changeCardPin(cardId, oldPin, newPin);
  res.status(200).json({ success: true, data: result });
}

export async function handleGetPinStatus(req: Request, res: Response): Promise<void> {
  const cardId = String(req.params.id);
  const card = await findCardOrThrow(cardId);
  assertCardOwnershipIfStudent(req, card.studentId);

  const result = await getCardPinStatus(cardId);
  res.status(200).json({ success: true, data: result });
}
