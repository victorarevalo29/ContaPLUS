import mongoose from 'mongoose';
import { LedgerPosting } from '../models/ledgerPosting.model.js';
import { Account } from '../models/account.model.js';
import { InventoryItem } from '../models/inventoryItem.model.js';

const toObjectId = (value) => new mongoose.Types.ObjectId(value);

const round = (value) => Number(Number(value || 0).toFixed(2));
const isZero = (value) => Math.abs(Number(value) || 0) < 0.005;

const classifyAccount = (account) => {
  const code = (account?.code || '').trim();
  const prefix = code.charAt(0);
  const type = account?.type;

  if (type === 'Activo' || prefix === '1') return 'asset';
  if (type === 'Pasivo' || prefix === '2') return 'liability';
  if (type === 'Patrimonio' || prefix === '3') return 'equity';
  if (type === 'Ingreso' || prefix === '5') return 'income';
  if (type === 'Gasto' || prefix === '4') return 'expense';
  return 'other';
};

const fetchAggregatedLedger = async ({ companyId, match }) => {
  const pipeline = [
    { $match: { companyId: toObjectId(companyId), ...match } },
    {
      $group: {
        _id: '$accountId',
        debit: { $sum: '$debit' },
        credit: { $sum: '$credit' }
      }
    }
  ];

  return LedgerPosting.aggregate(pipeline);
};

const mapAccountsById = (accounts) => {
  const map = new Map();
  accounts.forEach((account) => {
    map.set(account._id.toString(), account);
  });
  return map;
};

const getInventorySummary = async (companyId) => {
  const items = await InventoryItem.find({ companyId }).lean();
  if (!items?.length) {
    return { totalValue: 0, totalQuantity: 0 };
  }

  const summary = items.reduce(
    (acc, item) => {
      const qty = Number(item.stockQty || 0);
      const unitCost = Number(item.cost || 0);
      acc.totalQuantity += qty;
      acc.totalValue += qty * unitCost;
      return acc;
    },
    { totalValue: 0, totalQuantity: 0 }
  );

  return {
    totalValue: round(summary.totalValue),
    totalQuantity: round(summary.totalQuantity)
  };
};

export const trialBalance = async (req, res, next) => {
  try {
    const { date } = req.query;
    const match = {};
    if (date) {
      match.date = { $lte: new Date(date) };
    }

    const ledger = await fetchAggregatedLedger({ companyId: req.companyId, match });
    const accountIds = ledger.map((row) => row._id);
    const accounts = await Account.find({ _id: { $in: accountIds } }).lean();
    const accountIndex = mapAccountsById(accounts);

    const rows = ledger
      .map((row) => {
      const account = accountIndex.get(row._id.toString());
        if (!account) return null;
        const debit = round(row.debit);
        const credit = round(row.credit);
        const balanceRaw = round(debit - credit);
        if (isZero(balanceRaw) && isZero(debit) && isZero(credit)) {
          return null;
        }
        const balanceType = balanceRaw >= 0 ? 'deudor' : 'acreedor';
        const balance = round(Math.abs(balanceRaw));
      return {
        accountId: row._id,
        code: account?.code,
        name: account?.name,
        type: account?.type,
          debit,
          credit,
          balance,
          balanceType
      };
      })
      .filter(Boolean);

    const totals = rows.reduce(
      (acc, row) => {
        acc.debit += row.debit;
        acc.credit += row.credit;
        if (row.balanceType === 'deudor') {
          acc.balanceDebit += row.balance;
        } else {
          acc.balanceCredit += row.balance;
        }
        return acc;
      },
      { debit: 0, credit: 0, balanceDebit: 0, balanceCredit: 0 }
    );

    res.json({
      rows,
      totals: {
        debit: round(totals.debit),
        credit: round(totals.credit),
        balanceDebit: round(totals.balanceDebit),
        balanceCredit: round(totals.balanceCredit)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const incomeStatement = async (req, res, next) => {
  try {
    const { start, end } = req.query;
    const match = {};
    if (start || end) {
      match.date = {};
      if (start) match.date.$gte = new Date(start);
      if (end) match.date.$lte = new Date(end);
    }

    const ledger = await fetchAggregatedLedger({ companyId: req.companyId, match });
  const accountIds = ledger.map((row) => row._id);
  const accounts = await Account.find({ _id: { $in: accountIds } }).lean();
  const accountIndex = mapAccountsById(accounts);
  const ledgerMap = new Map(ledger.map((row) => [row._id.toString(), row]));

    const income = [];
    const expenses = [];

    ledger.forEach((row) => {
      const account = accountIndex.get(row._id.toString());
      if (!account) return;
      const classification = classifyAccount(account);
      if (classification === 'income') {
        const amount = round(row.credit - row.debit);
        if (!isZero(amount)) {
          income.push({ accountId: row._id, code: account.code, name: account.name, amount });
        }
      } else if (classification === 'expense') {
        const amount = round(row.debit - row.credit);
        if (!isZero(amount)) {
          expenses.push({ accountId: row._id, code: account.code, name: account.name, amount });
        }
      }
    });

    const totalIncome = income.reduce((acc, item) => acc + item.amount, 0);
    const totalExpense = expenses.reduce((acc, item) => acc + item.amount, 0);
    const netIncome = round(totalIncome - totalExpense);

    const inventory = await getInventorySummary(req.companyId);
    const grossMargin = totalIncome !== 0 ? round((netIncome / totalIncome) * 100) : null;
    const expenseRatio = totalIncome !== 0 ? round((totalExpense / totalIncome) * 100) : null;

    const accountsList = Array.from(accountIndex.values());
    const findAccount = (predicate) => accountsList.find(predicate) || null;

    const inventoryAccount = findAccount((acc) => classifyAccount(acc) === 'asset' && /invent/i.test((acc.name || '').toLowerCase()));
    const costAccount = findAccount((acc) => classifyAccount(acc) === 'expense' && (/compra/i.test((acc.name || '').toLowerCase()) || /costo/i.test((acc.name || '').toLowerCase())));

    const inventoryLedgerRow = inventoryAccount ? ledgerMap.get(inventoryAccount._id.toString()) : null;
    const costLedgerRow = costAccount ? ledgerMap.get(costAccount._id.toString()) : null;

    const inventoryLedgerBalance = inventoryLedgerRow
      ? round(inventoryLedgerRow.debit - inventoryLedgerRow.credit)
      : null;
    const costLedgerBalance = costLedgerRow ? round(costLedgerRow.debit - costLedgerRow.credit) : null;

    const inventoryAdjustments = {
      finalInventoryValue: inventory.totalValue,
      inventoryAccount: inventoryAccount
        ? { id: inventoryAccount._id, code: inventoryAccount.code, name: inventoryAccount.name }
        : null,
      costAccount: costAccount
        ? { id: costAccount._id, code: costAccount.code, name: costAccount.name }
        : null,
      inventoryLedgerBalance,
      costLedgerBalance,
      suggestedEntries:
        inventoryAccount && costAccount && !isZero(inventory.totalValue)
          ? [
              {
                reference: 'Asiento C - Inventario final',
                debitAccount: { code: inventoryAccount.code, name: inventoryAccount.name },
                creditAccount: { code: costAccount.code, name: costAccount.name },
                amount: inventory.totalValue
              }
            ]
          : []
    };

    res.json({
      income,
      expenses,
      totalIncome: round(totalIncome),
      totalExpense: round(totalExpense),
      netIncome,
      supplementary: {
        endingInventory: inventory,
        grossMarginPercent: grossMargin,
        expenseToIncomePercent: expenseRatio,
        inventoryAdjustments,
        generatedAt: new Date()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const balanceSheet = async (req, res, next) => {
  try {
    const { date } = req.query;
    const match = {};
    if (date) {
      match.date = { $lte: new Date(date) };
    }

    const ledger = await fetchAggregatedLedger({ companyId: req.companyId, match });
    const accountIds = ledger.map((row) => row._id);
    const accounts = await Account.find({ _id: { $in: accountIds } }).lean();
    const accountIndex = mapAccountsById(accounts);

    const assets = [];
    const liabilities = [];
    const equity = [];
    let totalIncome = 0;
    let totalExpense = 0;

    ledger.forEach((row) => {
      const account = accountIndex.get(row._id.toString());
      if (!account) return;

      const debit = round(row.debit);
      const credit = round(row.credit);
      const classification = classifyAccount(account);

      if (classification === 'income') {
        totalIncome += round(credit - debit);
      } else if (classification === 'expense') {
        totalExpense += round(debit - credit);
      }

      if (classification === 'asset') {
        assets.push({
          accountId: row._id,
          code: account.code,
          name: account.name,
          balance: round(debit - credit)
        });
      }

      if (classification === 'liability') {
        liabilities.push({
          accountId: row._id,
          code: account.code,
          name: account.name,
          balance: round(credit - debit)
        });
      }

      if (classification === 'equity') {
        equity.push({
          accountId: row._id,
          code: account.code,
          name: account.name,
          balance: round(credit - debit)
        });
      }
    });

    const sum = (arr) => arr.reduce((acc, item) => acc + item.balance, 0);

    const totalAssets = round(sum(assets));
    const totalLiabilities = round(sum(liabilities));
    let totalEquity = round(sum(equity));

    const netIncome = round(totalIncome - totalExpense);
    if (!isZero(netIncome)) {
      equity.push({
        accountId: 'net-income',
        code: '',
        name: 'Resultado del ejercicio',
        balance: netIncome
      });
      totalEquity = round(totalEquity + netIncome);
    }

    const inventory = await getInventorySummary(req.companyId);
    const workingCapital = round(totalAssets - totalLiabilities);
    const liabilitiesPlusEquity = round(totalLiabilities + totalEquity);
    const difference = round(totalAssets - liabilitiesPlusEquity);
    const currentRatio = totalLiabilities !== 0 ? round(totalAssets / totalLiabilities) : null;
    const quickRatio = totalLiabilities !== 0
      ? round((totalAssets - (inventory.totalValue || 0)) / totalLiabilities)
      : null;

    res.json({
      assets,
      liabilities,
      equity,
      totalAssets,
      totalLiabilities,
      totalEquity,
      checks: {
        liabilitiesPlusEquity,
        difference,
        balanced: isZero(difference)
      },
      supplementary: {
        netIncome,
        workingCapital,
        currentRatio,
        quickRatio,
        endingInventory: inventory,
        generatedAt: new Date()
      }
    });
  } catch (error) {
    next(error);
  }
};
