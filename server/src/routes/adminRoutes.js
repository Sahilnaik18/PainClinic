import { Router } from 'express';
import {
  acceptAppointment,
  createOfflineAppointment,
  createFollowUp,
  createHolidayBlock,
  createSlot,
  deleteHolidayBlock,
  deleteSlot,
  completeAppointment,
  deleteAppointment,
  getCalendarAppointments,
  getAppointments,
  getAppointmentDetails,
  getFollowUps,
  getPendingAppointments,
  getHolidayBlocks,
  getPatientById,
  getPatients,
  getRecentAuditLogs,
  getSettings,
  getSlots,
  getStats,
  getTodayAppointments,
  rejectAppointment,
  rescheduleAppointment,
  saveSettings,
  triggerReminders,
  updatePatientNotes,
  updateFollowUp,
  updateSlot,
  moveAppointment,
} from '../controllers/adminController.js';
import { requireAdminOrReception, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireAdminOrReception);

router.get('/appointments', getAppointments);
router.get('/appointments/:id', getAppointmentDetails);
router.post('/appointments/offline', createOfflineAppointment);
router.get('/appointments/today', getTodayAppointments);
router.get('/appointments/pending', getPendingAppointments);
router.get('/appointments/calendar', getCalendarAppointments);
router.patch('/appointments/:id/accept', acceptAppointment);
router.patch('/appointments/:id/reject', rejectAppointment);
router.patch('/appointments/:id/reschedule', rescheduleAppointment);
router.patch('/appointments/:id/move', moveAppointment);
router.patch('/appointments/:id/complete', completeAppointment);
router.delete('/appointments/:id', deleteAppointment);
router.get('/stats', getStats);
router.get('/patients', getPatients);
router.get('/patients/:id', getPatientById);
router.patch('/patients/:id', updatePatientNotes);
router.get('/follow-ups', getFollowUps);
router.post('/follow-ups', createFollowUp);
router.patch('/follow-ups/:id', updateFollowUp);
router.get('/holidays', getHolidayBlocks);
router.post('/holidays', createHolidayBlock);
router.delete('/holidays/:id', deleteHolidayBlock);
router.get('/slots', getSlots);
router.post('/slots', createSlot);
router.put('/slots/:id', updateSlot);
router.delete('/slots/:id', deleteSlot);
router.get('/audit-logs', getRecentAuditLogs);
router.post('/reminders/run', triggerReminders);
router.get('/settings', getSettings);
router.put('/settings', saveSettings);

export default router;
