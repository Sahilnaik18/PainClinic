import { Router } from 'express';
import { createAppointment, getAppointmentById, getAvailableSlots } from '../controllers/appointmentController.js';
import { appointmentLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.get('/slots', getAvailableSlots);
router.post('/', appointmentLimiter, createAppointment);
router.get('/:id', getAppointmentById);

export default router;
