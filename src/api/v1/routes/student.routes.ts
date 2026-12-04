import { Router } from 'express';
import {
  createStudent,
  deleteStudent,
  getStudentProfile,
  listStudents,
  updateStudent,
  updateStudentStatus,
} from '../controllers/student.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/', authorizeRoles('ADMIN', 'CANTEEN_STAFF'), listStudents);
router.post('/', authorizeRoles('ADMIN'), createStudent);
router.put('/:studentId', authorizeRoles('ADMIN'), updateStudent);
router.patch('/:studentId/status', authorizeRoles('ADMIN'), updateStudentStatus);
router.delete('/:studentId', authorizeRoles('ADMIN'), deleteStudent);
router.get(
  '/:studentId/profile',
  authorizeRoles('STUDENT', 'ADMIN'),
  getStudentProfile
);

export default router;
