import express from 'express';
import cors from 'cors';

const app = express();

// Allow frontend apps on another port to call this API
app.use(cors());

// Parse incoming JSON request bodies (e.g., { "tickets": 2 })
app.use(express.json());

// Simple health-check route to verify the server is alive
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', database: 'postgresql' });
});

export default app;
