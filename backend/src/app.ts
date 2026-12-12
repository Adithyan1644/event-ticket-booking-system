import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import { authenticate } from './middlewares/auth.middleware';
import { errorHandler } from './middlewares/error.middleware';

const app = express();

// Allow frontend apps on another port to call this API
app.use(cors());

// Parse incoming JSON request bodies (e.g., { "tickets": 2 })
app.use(express.json());

// Simple health-check route to verify the server is alive
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', database: 'postgresql' });
});

app.use('/api/auth', authRoutes);

// Protected events route placeholder until Events module is implemented in Step 3
app.get('/api/events', authenticate, (_req, res) => {
  res.status(200).json([]);
});

// Centralized error handler (must be registered after all routes)
app.use(errorHandler);

export default app;
