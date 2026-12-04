import { Router } from 'express';
import {
  handleChangePin,
  handleDeleteCard,
  handleGetCardById,
  handleGetPinStatus,
  handleIssueCard,
  handleListCards,
  handleResetCard,
  handleScanCard,
  handleTerminateSession,
  handleUpdateCardStatus,
  handleVerifyPin,
} from '../controllers/card.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

// Card listing & detail
router.get('/', authorizeRoles('ADMIN', 'CANTEEN_STAFF', 'STUDENT'), handleListCards);
router.get('/:id', authorizeRoles('ADMIN', 'CANTEEN_STAFF', 'STUDENT'), handleGetCardById);

// Admin card management
router.post('/issue', authorizeRoles('ADMIN'), handleIssueCard);
router.patch('/:id/status', authorizeRoles('ADMIN'), handleUpdateCardStatus);
router.delete('/:id', authorizeRoles('ADMIN'), handleDeleteCard);
router.delete('/:id/session', authorizeRoles('ADMIN'), handleTerminateSession);

// Card scanning & session reset
router.post('/:id/scan', authorizeRoles('ADMIN', 'CANTEEN_STAFF', 'STUDENT'), handleScanCard);
router.post('/:id/reset', authorizeRoles('ADMIN', 'CANTEEN_STAFF', 'STUDENT'), handleResetCard);

// Card PIN & security
router.post('/:id/verify-pin', authorizeRoles('STUDENT', 'ADMIN', 'CANTEEN_STAFF'), handleVerifyPin);
router.post('/:id/change-pin', authorizeRoles('STUDENT', 'ADMIN'), handleChangePin);
router.get('/:id/pin-status', authorizeRoles('STUDENT', 'ADMIN', 'CANTEEN_STAFF'), handleGetPinStatus);

export default router;
