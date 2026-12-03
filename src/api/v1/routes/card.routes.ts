import { Router } from 'express';
import {
  handleChangePin,
  handleGetPinStatus,
  handleIssueCard,
  handleResetCard,
  handleScanCard,
  handleTerminateSession,
  handleVerifyPin,
} from '../controllers/card.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

// Admin card management
router.post('/issue', authorizeRoles('ADMIN'), handleIssueCard);
router.delete('/:id/session', authorizeRoles('ADMIN'), handleTerminateSession);

// Card scanning & session reset
router.post('/:id/scan', authorizeRoles('ADMIN', 'CANTEEN_STAFF', 'STUDENT'), handleScanCard);
router.post('/:id/reset', authorizeRoles('ADMIN', 'CANTEEN_STAFF', 'STUDENT'), handleResetCard);

// Card PIN & security
router.post('/:id/verify-pin', authorizeRoles('STUDENT', 'ADMIN', 'CANTEEN_STAFF'), handleVerifyPin);
router.post('/:id/change-pin', authorizeRoles('STUDENT', 'ADMIN'), handleChangePin);
router.get('/:id/pin-status', authorizeRoles('STUDENT', 'ADMIN', 'CANTEEN_STAFF'), handleGetPinStatus);

export default router;
