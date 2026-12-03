import { Router } from 'express';
import { getStudentProfile } from '../controllers/student.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get(
  '/:studentId/profile',
  authorizeRoles('STUDENT', 'ADMIN'),
  getStudentProfile
);

export default router;
