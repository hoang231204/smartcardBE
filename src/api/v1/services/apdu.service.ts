import { AppError } from '../middlewares/errorHandler';
import { ApduLog, Card } from '../models';
import {
  ApduCommandName,
  DEFAULT_APPLET_AID,
  encodeSelect,
  maskSensitiveApdu,
  ParsedStatusWord,
  parseStatusWord,
} from '../utils/apduCodec';
import { sessionLock } from './sessionLock.service';
import { simulatorClient, SimulatorError, TransmitApduResponse } from './simulator.client';

export interface ApduExecutionResult {
  raw: TransmitApduResponse;
  sw: ParsedStatusWord;
}

/**
 * Sends a single APDU command through the per-session lock,
 * logs the masked command into `apdu_logs`, and handles 404 SESSION_NOT_FOUND
 * by marking the card's simulatorStatus as TERMINATED.
 */
export async function sendApduCommand(params: {
  sessionId: string;
  cardId?: string | null;
  commandName: ApduCommandName;
  commandHex: string;
  throwOnCardError?: boolean;
}): Promise<ApduExecutionResult> {
  const { sessionId, cardId = null, commandName, commandHex, throwOnCardError = true } = params;

  return sessionLock.runExclusive(sessionId, async () => {
    try {
      const raw = await simulatorClient.transmitApdu(sessionId, commandHex);
      const sw = parseStatusWord(raw.statusWord);

      await ApduLog.create({
        sessionId,
        cardId,
        commandName,
        commandHexMasked: maskSensitiveApdu(commandName, commandHex),
        statusWord: raw.statusWord.toUpperCase().slice(0, 4),
        executionTimeMs: raw.executionTimeMs ?? null,
      });

      if (throwOnCardError && !sw.ok) {
        throw new AppError(sw.message, sw.httpStatus, sw.code, {
          statusWord: sw.statusWord,
          ...(sw.attemptsRemaining !== undefined
            ? { attemptsRemaining: sw.attemptsRemaining }
            : {}),
        });
      }

      return { raw, sw };
    } catch (err) {
      if (err instanceof SimulatorError && err.code === 'SESSION_NOT_FOUND' && cardId) {
        await Card.update(
          { simulatorStatus: 'TERMINATED' },
          { where: { cardId } }
        );
        throw new AppError(
          'Simulator session expired or was reset. Please re-issue or recreate session.',
          404,
          'CARD_SESSION_EXPIRED'
        );
      }
      throw err;
    }
  });
}

/**
 * Ensures the card's simulator session is alive and the StudentCardApplet is selected.
 */
export async function ensureAppletSelected(card: Card): Promise<string> {
  if (!card.simulatorSessionId) {
    throw new AppError('Card has no active simulator session', 409, 'NO_SIMULATOR_SESSION');
  }
  const sessionId = card.simulatorSessionId;

  let status;
  try {
    status = await simulatorClient.getSessionStatus(sessionId);
  } catch (err) {
    if (err instanceof SimulatorError && err.code === 'SESSION_NOT_FOUND') {
      await card.update({ simulatorStatus: 'TERMINATED' });
      throw new AppError(
        'Simulator session expired or simulator was restarted.',
        404,
        'CARD_SESSION_EXPIRED'
      );
    }
    throw err;
  }

  if (status.status === 'TERMINATED') {
    await card.update({ simulatorStatus: 'TERMINATED' });
    throw new AppError('Simulator session is terminated', 409, 'CARD_SESSION_TERMINATED');
  }

  if (!status.applet?.installed) {
    throw new AppError('Applet is not installed on this simulator session', 409, 'APPLET_NOT_INSTALLED');
  }

  if (!status.applet.selected) {
    await sendApduCommand({
      sessionId,
      cardId: card.cardId,
      commandName: 'SELECT',
      commandHex: encodeSelect(card.appletAid || DEFAULT_APPLET_AID),
    });
  }

  if (card.simulatorStatus !== 'ACTIVE' || status.expiresAt) {
    await card.update({
      simulatorStatus: 'ACTIVE',
      sessionExpiresAt: status.expiresAt ? new Date(status.expiresAt) : card.sessionExpiresAt,
    });
  }

  return sessionId;
}
