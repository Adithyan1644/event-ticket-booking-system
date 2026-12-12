import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validateBody } from '../middlewares/validate.middleware';
import { loginSchema, registerSchema } from '../validators/auth.validator';

const router = Router();
const authController = new AuthController();

router.post('/register', validateBody(registerSchema), (req, res, next) =>
  authController.register(req, res, next)
);
router.post('/login', validateBody(loginSchema), (req, res, next) =>
  authController.login(req, res, next)
);

export default router;
