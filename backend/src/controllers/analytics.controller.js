import mongoose from 'mongoose';
import dayjs from 'dayjs';
import { Sale } from '../models/sale.model.js';
import { Purchase } from '../models/purchase.model.js';
import { InventoryItem } from '../models/inventoryItem.model.js';

const PERIOD_CONFIG = {
  week: { unit: 'day', amount: 7 },
  month: { unit: 'month', amount: 1 },
  quarter: { unit: 'month', amount: 3 }
};

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

const calcDelta = (current, previous) => {
  if (!Number.isFinite(previous) || previous === 0) {
    return null;
  }
  const delta = ((Number(current) || 0) - previous) / Math.abs(previous);
  return Math.round(delta * 1000) / 10;
};

const resolveRange = (periodKey) => {
  const config = PERIOD_CONFIG[periodKey] || PERIOD_CONFIG.month;
  const now = dayjs().endOf('day');
  const start = now.subtract(config.amount, config.unit).startOf('day');
  const previousEnd = start.subtract(1, 'day').endOf('day');
  const previousStart = previousEnd.subtract(config.amount, config.unit).startOf('day');

  return {
    current: { start, end: now },
    previous: { start: previousStart, end: previousEnd }
  };
};

const buildMatch = (companyId, range, statusField = 'status') => ({
  companyId,
  [statusField]: { $ne: 'draft' },
  date: {
    $gte: range.start.toDate(),
    $lte: range.end.toDate()
  }
});

const aggregateTotals = (Model, match) =>
  Model.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        total: { $sum: '$total' },
        count: { $sum: 1 }
      }
    }
  ]);

const aggregateSaleQuantities = (match) =>
  Sale.aggregate([
    { $match: match },
    { $unwind: '$lines' },
    {
      $group: {
        _id: null,
        quantity: { $sum: '$lines.quantity' }
      }
    }
  ]);

const aggregateInventorySnapshot = (companyId) =>
  InventoryItem.aggregate([
    { $match: { companyId } },
    {
      $group: {
        _id: null,
        totalStock: { $sum: '$stockQty' },
        itemCount: { $sum: 1 }
      }
    }
  ]);

export const getDashboardKpis = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;
    const { current, previous } = resolveRange(period);
    const companyId = new mongoose.Types.ObjectId(req.companyId);

    const saleMatchCurrent = buildMatch(companyId, current);
    const saleMatchPrevious = buildMatch(companyId, previous);
    const purchaseMatchCurrent = buildMatch(companyId, current);
    const purchaseMatchPrevious = buildMatch(companyId, previous);

    const [
      currentSales,
      previousSales,
      currentPurchases,
      previousPurchases,
      currentSaleQuantity,
      previousSaleQuantity,
      inventorySnapshot
    ] = await Promise.all([
      aggregateTotals(Sale, saleMatchCurrent),
      aggregateTotals(Sale, saleMatchPrevious),
      aggregateTotals(Purchase, purchaseMatchCurrent),
      aggregateTotals(Purchase, purchaseMatchPrevious),
      aggregateSaleQuantities(saleMatchCurrent),
      aggregateSaleQuantities(saleMatchPrevious),
      aggregateInventorySnapshot(companyId)
    ]);

    const revenue = round2(currentSales?.[0]?.total ?? 0);
    const previousRevenue = round2(previousSales?.[0]?.total ?? 0);
    const expenses = round2(currentPurchases?.[0]?.total ?? 0);
    const previousExpenses = round2(previousPurchases?.[0]?.total ?? 0);
    const salesCount = currentSales?.[0]?.count ?? 0;
    const purchaseCount = currentPurchases?.[0]?.count ?? 0;

    const currentQuantitySold = currentSaleQuantity?.[0]?.quantity ?? 0;
    const previousQuantitySold = previousSaleQuantity?.[0]?.quantity ?? 0;

    const inventoryStats = inventorySnapshot?.[0] ?? { totalStock: 0, itemCount: 0 };
    const averageStock = inventoryStats.itemCount > 0 ? inventoryStats.totalStock / inventoryStats.itemCount : 0;

    const margin = revenue > 0 ? round2(((revenue - expenses) / revenue) * 100) : 0;
    const previousMargin = previousRevenue > 0 ? round2(((previousRevenue - previousExpenses) / previousRevenue) * 100) : 0;
    const inventoryTurnover = averageStock > 0 ? currentQuantitySold / averageStock : 0;
    const previousInventoryTurnover = averageStock > 0 ? previousQuantitySold / averageStock : 0;

    res.json({
      period,
      range: {
        from: current.start.toISOString(),
        to: current.end.toISOString(),
        previousFrom: previous.start.toISOString(),
        previousTo: previous.end.toISOString()
      },
      revenue,
      revenueDelta: calcDelta(revenue, previousRevenue),
      expenses,
      expensesDelta: calcDelta(expenses, previousExpenses),
      margin: Math.round(margin * 10) / 10,
      marginDelta: calcDelta(margin, previousMargin),
      inventoryTurnover: Math.round((inventoryTurnover + Number.EPSILON) * 100) / 100,
      inventoryTurnoverDelta: calcDelta(inventoryTurnover, previousInventoryTurnover),
      salesCount,
      purchaseCount
    });
  } catch (error) {
    next(error);
  }
};
