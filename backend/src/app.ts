import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import authRoutes from './routes/auth.routes';
import eventRoutes from './routes/event.routes';
import bookingRoutes from './routes/booking.routes';
import { errorHandler } from './middlewares/error.middleware';

const app = express();

app.disable('x-powered-by');

// Allow frontend apps on another port (dev) to call this API
app.use(cors());

// Parse incoming JSON request bodies (e.g., { "tickets": 2 })
app.use(express.json({ limit: '1mb' }));

// Simple health-check route to verify the server is alive
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', database: 'postgresql' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// Clean JSON 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Serve built React frontend on the same single URL in production
if (process.env.NODE_ENV === 'production') {
  const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(frontendDistPath)) {
    app.use(express.static(frontendDistPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(frontendDistPath, 'index.html'));
    });
  }
}

// Centralized error handler (must be registered after all routes)
app.use(errorHandler);

export default app;
