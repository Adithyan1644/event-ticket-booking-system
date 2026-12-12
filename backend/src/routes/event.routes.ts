import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createEventSchema, updateEventSchema } from '../validators/event.validator';

const router = Router();
const eventController = new EventController();

// All /api/events routes require a valid JWT
router.use(authenticate);

// Static /search route must come before /:id
router.get('/search', (req, res, next) => eventController.search(req, res, next));
router.get('/', (req, res, next) => eventController.getAll(req, res, next));

// Admin-only event management routes
router.post('/', requireAdmin, validateBody(createEventSchema), (req, res, next) =>
  eventController.create(req, res, next)
);
router.put('/:id', requireAdmin, validateBody(updateEventSchema), (req, res, next) =>
  eventController.update(req, res, next)
);
router.delete('/:id', requireAdmin, (req, res, next) =>
  eventController.remove(req, res, next)
);

export default router;
