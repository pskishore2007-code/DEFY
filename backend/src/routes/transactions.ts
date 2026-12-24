import { Router, Request, Response } from 'express';
import { store } from '../store';

const router = Router();

/**
 * GET /api/transactions
 * Returns recent protocol transactions (filterable by ?type=, ?wallet=, ?limit=).
 */
router.get('/', (req: Request, res: Response): void => {
  const { type, wallet, limit } = req.query;

  let results = [...store.transactions];

  if (typeof type === 'string' && type.trim() && type !== 'all') {
    const normalizedType = type.trim().toLowerCase();
    results = results.filter((tx) => tx.type.toLowerCase() === normalizedType);
  }

  if (typeof wallet === 'string' && wallet.trim()) {
    const normalizedWallet = wallet.trim().toLowerCase();
    results = results.filter((tx) => tx.walletAddress.toLowerCase() === normalizedWallet);
  }

  const parsedLimit = typeof limit === 'string' ? Number(limit) : 50;
  const maxItems = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 50;

  results = results
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, maxItems);

  res.status(200).json({
    count: results.length,
    transactions: results,
  });
});

export default router;
