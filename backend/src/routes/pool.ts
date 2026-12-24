import { Router, Request, Response } from 'express';
import { store } from '../store';

const router = Router();

function toBaseUnits(usdc: number): string {
  return Math.round(usdc * 1_000_000).toString();
}

/**
 * GET /api/pool/summary
 * Returns available liquidity, active loans, supplied funds, repayments, and pool status.
 */
router.get('/summary', (_req: Request, res: Response): void => {
  const summary = store.poolSummary;

  res.status(200).json({
    network: summary.network,
    chainId: summary.chainId,
    assetSymbol: summary.assetSymbol,
    assetDecimals: summary.assetDecimals,
    // 6-decimal base-unit fields (aligned with docs/interfaces.md & MockUSDC)
    availableLiquidity: toBaseUnits(summary.availableLiquidityUsdc),
    totalSupplied: toBaseUnits(summary.suppliedFundsUsdc),
    totalLocked: toBaseUnits(summary.lockedLiquidityUsdc),
    totalRepaid: toBaseUnits(summary.totalRepaymentsUsdc),
    protocolFees: toBaseUnits(summary.protocolFeesUsdc),
    // Human-readable USDC fields for direct UI rendering
    availableLiquidityUsdc: summary.availableLiquidityUsdc,
    suppliedFundsUsdc: summary.suppliedFundsUsdc,
    lockedLiquidityUsdc: summary.lockedLiquidityUsdc,
    totalRepaymentsUsdc: summary.totalRepaymentsUsdc,
    protocolFeesUsdc: summary.protocolFeesUsdc,
    activeLoansCount: summary.activeLoansCount,
    totalLoansIssued: summary.totalLoansIssued,
    utilizationRatePercent: summary.utilizationRatePercent,
    estimatedApyPercent: summary.estimatedApyPercent,
    poolStatus: summary.poolStatus,
    updatedAt: summary.updatedAt,
  });
});

export default router;
