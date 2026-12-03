import { Router } from 'express';
import {
  createStudent,
  getStudentProfile,
  listStudents,
  updateStudent,
} from '../controllers/student.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', authorizeRoles('ADMIN', 'CANTEEN_STAFF'), listStudents);
router.post('/', authorizeRoles('ADMIN'), createStudent);
router.put('/:studentId', authorizeRoles('ADMIN'), updateStudent);
router.get(
  '/:studentId/profile',
  authorizeRoles('STUDENT', 'ADMIN'),
  getStudentProfile
);

export default router;
