import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import studentsRouter from './routes/students';
import loansRouter from './routes/loans';
import poolRouter from './routes/pool';
import transactionsRouter from './routes/transactions';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()) : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json());

app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'campuscred-backend',
    network: 'testnet',
    endpoints: [
      '/api/health',
      '/api/pool/summary',
      '/api/transactions',
      '/api/students/register',
      '/api/students/verify',
      '/api/loans/eligibility',
      '/api/loans/:walletAddress',
    ],
  });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'campuscred-backend',
    network: 'testnet',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/students', studentsRouter);
app.use('/api/loans', loansRouter);
app.use('/api/pool', poolRouter);
app.use('/api/transactions', transactionsRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ error: err.message || 'Internal server error' });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`CampusCred backend API listening on http://localhost:${PORT} (testnet-only)`);
  });
}

export default app;
