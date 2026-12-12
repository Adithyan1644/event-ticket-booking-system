import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();
const bookingController = new BookingController();

router.use(authenticate);

router.get('/me', (req, res, next) => bookingController.getMyBookings(req, res, next));
router.post('/:id/cancel', (req, res, next) => bookingController.cancel(req, res, next));

export default router;
