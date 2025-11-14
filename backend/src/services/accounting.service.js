import mongoose from 'mongoose';
import { Account } from '../models/account.model.js';
import { JournalEntry } from '../models/journalEntry.model.js';
import { isBalanced, postJournal } from './journal.service.js';

const { ObjectId } = mongoose.Types;

export const roundMoney = (value) => Number(Number(value ?? 0).toFixed(2));
const toNumber = (value) => Number(value ?? 0);

const REQUIRED_ACCOUNTS = {
  cash: { code: '1-001', name: 'Caja', type: 'Activo', level: 1 },
  bank: { code: '1-002', name: 'Bancos', type: 'Activo', level: 1 },
  accountsReceivable: { code: '1-003', name: 'Cuentas por Cobrar', type: 'Activo', level: 1 },
  inventory: { code: '1-004', name: 'Inventario de Mercaderías', type: 'Activo', level: 1 },
  vatCredit: { code: '1-005', name: 'IVA Crédito Fiscal', type: 'Activo', level: 1 },
  accountsPayable: { code: '2-001', name: 'Cuentas por Pagar', type: 'Pasivo', level: 1 },
  vatPayable: { code: '2-002', name: 'IVA por Pagar', type: 'Pasivo', level: 1 },
  sales: { code: '4-001', name: 'Ventas', type: 'Ingreso', level: 1 },
  costOfSales: { code: '5-001', name: 'Costo de Ventas', type: 'Gasto', level: 1 },
  salesExpense: { code: '6-001', name: 'Gastos de Venta', type: 'Gasto', level: 1 }
};

const ensureAccount = async (companyId, accountDefinition) => {
  const account = await Account.findOne({ companyId, code: accountDefinition.code });
  if (account) {
    return account;
  }

  return Account.create({
    ...accountDefinition,
    companyId
  });
};

export const ensureAccountingAccounts = async (companyId, keysNeeded) => {
  const allKeys = keysNeeded?.length ? keysNeeded : Object.keys(REQUIRED_ACCOUNTS);
  const entries = await Promise.all(
    allKeys.map(async (key) => {
      const account = await ensureAccount(companyId, REQUIRED_ACCOUNTS[key]);
      return [key, account];
    })
  );

  return Object.fromEntries(entries);
};

const normaliseVatRate = (lineRate, companyVat, isExempt) => {
  if (isExempt) return 0;
  if (typeof lineRate === 'number' && !Number.isNaN(lineRate)) {
    return lineRate;
  }
  return companyVat ?? 0;
};

const detectExemption = (line) => {
  if (typeof line.isVatExempt === 'boolean') {
    return line.isVatExempt;
  }
  if (typeof line.applyVat === 'boolean') {
    return !line.applyVat;
  }
  return false;
};

export const normalisePurchaseLines = (rawLines, companyVat) => {
  const lines = (rawLines || []).map((line) => {
    const quantity = toNumber(line.quantity || 0);
    const unitCost = roundMoney(line.unitCost || 0);
    const netAmount = roundMoney(quantity * unitCost);
    const isVatExempt = detectExemption(line);
    const vatRate = normaliseVatRate(line.vatRate, companyVat, isVatExempt);
    const vatAmount = isVatExempt ? 0 : roundMoney(netAmount * (vatRate / 100));
    const total = roundMoney(netAmount + vatAmount);

    return {
      ...line,
      itemId: typeof line.itemId === 'string' ? line.itemId : line.itemId?.toString(),
      quantity,
      unitCost,
      isVatExempt,
      vatRate,
      netAmount,
      vatAmount,
      total
    };
  });

  const totals = lines.reduce((acc, line) => {
    acc.subtotal += toNumber(line.netAmount);
    acc.vatAmount += toNumber(line.vatAmount);
    acc.total += toNumber(line.total);
    return acc;
  }, { subtotal: 0, vatAmount: 0, total: 0 });

  return {
    lines,
    totals: {
      subtotal: roundMoney(totals.subtotal),
      vatAmount: roundMoney(totals.vatAmount),
      total: roundMoney(totals.total)
    }
  };
};

export const normaliseSaleLines = (rawLines, companyVat) => {
  const lines = (rawLines || []).map((line) => {
    const quantity = toNumber(line.quantity || 0);
    const unitPrice = roundMoney(line.unitPrice || 0);
    const netAmount = roundMoney(quantity * unitPrice);
    const isVatExempt = detectExemption(line);
    const vatRate = normaliseVatRate(line.vatRate, companyVat, isVatExempt);
    const vatAmount = isVatExempt ? 0 : roundMoney(netAmount * (vatRate / 100));
    const total = roundMoney(netAmount + vatAmount);

    return {
      ...line,
      itemId: typeof line.itemId === 'string' ? line.itemId : line.itemId?.toString(),
      quantity,
      unitPrice,
      isVatExempt,
      vatRate,
      netAmount,
      vatAmount,
      total
    };
  });

  const totals = lines.reduce((acc, line) => {
    acc.subtotal += toNumber(line.netAmount);
    acc.vatAmount += toNumber(line.vatAmount);
    acc.total += toNumber(line.total);
    return acc;
  }, { subtotal: 0, vatAmount: 0, total: 0 });

  return {
    lines,
    totals: {
      subtotal: roundMoney(totals.subtotal),
      vatAmount: roundMoney(totals.vatAmount),
      total: roundMoney(totals.total)
    }
  };
};

const mapLineToJournal = ({ accountId, description, debit = 0, credit = 0 }) => ({
  accountId: typeof accountId === 'string' ? new ObjectId(accountId) : accountId,
  description,
  debit: roundMoney(debit),
  credit: roundMoney(credit)
});

export const buildPurchaseJournalLines = ({ purchase, accounts }) => {
  const lines = [];
  const description = `Compra ${purchase.invoiceNumber}`;

  if (roundMoney(purchase.subtotal) > 0) {
    lines.push(mapLineToJournal({
      accountId: accounts.inventory._id,
      description,
      debit: purchase.subtotal
    }));
  }

  if (roundMoney(purchase.vatAmount) > 0) {
    lines.push(mapLineToJournal({
      accountId: accounts.vatCredit._id,
      description: 'IVA crédito fiscal',
      debit: purchase.vatAmount
    }));
  }

  lines.push(mapLineToJournal({
    accountId: accounts.accountsPayable._id,
    description,
    credit: purchase.total
  }));

  return lines;
};

export const buildSaleJournalLines = ({ sale, accounts, expenseAccountIndex = {} }) => {
  const lines = [];
  const description = `Venta ${sale.documentNumber}`;

  if (roundMoney(sale.total) > 0) {
    lines.push(mapLineToJournal({
      accountId: accounts.accountsReceivable._id,
      description,
      debit: sale.total
    }));
  }

  if (roundMoney(sale.subtotal) > 0) {
    lines.push(mapLineToJournal({
      accountId: accounts.sales._id,
      description,
      credit: sale.subtotal
    }));
  }

  if (roundMoney(sale.vatAmount) > 0) {
    lines.push(mapLineToJournal({
      accountId: accounts.vatPayable._id,
      description: 'IVA por pagar',
      credit: sale.vatAmount
    }));
  }

  if (Array.isArray(sale.expenses) && sale.expenses.length > 0) {
    const expenseTotal = roundMoney(
      sale.expenses.reduce((acc, item) => acc + Number(item?.amount || 0), 0)
    );

    sale.expenses.forEach((expense, index) => {
      const amount = roundMoney(expense?.amount || 0);
      if (amount <= 0) return;
      const fallbackAccount = accounts.salesExpense?._id || accounts.costOfSales?._id;
      const accountKey = expense?.accountId ? expense.accountId.toString() : null;
      const expenseAccountDoc = accountKey ? expenseAccountIndex[accountKey] : null;
      const accountId = expenseAccountDoc?._id || expense?.accountId || fallbackAccount;
      if (!accountId) {
        return;
      }

      lines.push(
        mapLineToJournal({
          accountId,
          description: expense.concept || `Gasto de venta ${index + 1}`,
          debit: amount
        })
      );
    });

    if (expenseTotal > 0) {
      const creditAccount = accounts.accountsPayable?._id || accounts.cash?._id || accounts.bank?._id || accounts.accountsReceivable._id;
      lines.push(
        mapLineToJournal({
          accountId: creditAccount,
          description: 'Gastos de venta por pagar',
          credit: expenseTotal
        })
      );
    }
  }

  return lines;
};

const createAndPostJournal = async ({ companyId, date, description, lines, userId }) => {
  if (!isBalanced(lines)) {
    throw new Error('Las líneas generadas no están balanceadas');
  }

  const journalEntry = await JournalEntry.create({
    companyId,
    date,
    description,
    lines,
    createdBy: userId,
    posted: false,
    postedAt: null
  });

  await postJournal(journalEntry);
  return journalEntry;
};

export const createPurchaseJournal = async ({ purchase, companyId, userId }) => {
  const accounts = await ensureAccountingAccounts(companyId, ['inventory', 'vatCredit', 'accountsPayable']);
  const lines = buildPurchaseJournalLines({ purchase, accounts });
  const journal = await createAndPostJournal({
    companyId,
    date: purchase.date,
    description: `Compra ${purchase.invoiceNumber}`,
    lines,
    userId
  });
  return journal;
};

export const createSaleJournal = async ({ sale, companyId, userId }) => {
  const needsExpenseAccounts = Array.isArray(sale.expenses) && sale.expenses.length > 0;
  const requiredKeys = ['accountsReceivable', 'sales', 'vatPayable'];
  if (needsExpenseAccounts) {
    requiredKeys.push('salesExpense', 'accountsPayable');
  }
  const accounts = await ensureAccountingAccounts(companyId, [...new Set(requiredKeys)]);

  let expenseAccountIndex = {};
  if (needsExpenseAccounts) {
    const expenseAccountIds = [...new Set(
      sale.expenses
        .map((expense) => expense?.accountId)
        .filter((id) => Boolean(id))
        .map((id) => id.toString())
    )];
    if (expenseAccountIds.length > 0) {
      const docs = await Account.find({
        _id: { $in: expenseAccountIds.map((id) => new ObjectId(id)) },
        companyId
      }).lean();
      expenseAccountIndex = docs.reduce((acc, doc) => {
        acc[doc._id.toString()] = doc;
        return acc;
      }, {});
    }
  }

  const lines = buildSaleJournalLines({ sale, accounts, expenseAccountIndex });
  const journal = await createAndPostJournal({
    companyId,
    date: sale.date,
    description: `Venta ${sale.documentNumber}`,
    lines,
    userId
  });
  return journal;
};

const enrichPreviewLines = (lines, accounts) => {
  return lines.map((line) => {
    const accountEntry = Object.values(accounts).find((account) => account._id.toString() === line.accountId.toString());
    return {
      accountId: line.accountId.toString(),
      accountName: accountEntry?.name,
      accountCode: accountEntry?.code,
      description: line.description,
      debit: roundMoney(line.debit),
      credit: roundMoney(line.credit)
    };
  });
};

export const previewPurchaseJournal = async ({ purchase, companyId }) => {
  const accounts = await ensureAccountingAccounts(companyId, ['inventory', 'vatCredit', 'accountsPayable']);
  const lines = buildPurchaseJournalLines({ purchase, accounts });
  const balanced = isBalanced(lines);
  const totals = lines.reduce((acc, line) => {
    acc.debit += line.debit;
    acc.credit += line.credit;
    return acc;
  }, { debit: 0, credit: 0 });

  return {
    lines: enrichPreviewLines(lines, accounts),
    totals: {
      debit: roundMoney(totals.debit),
      credit: roundMoney(totals.credit),
      balanced
    }
  };
};

export const previewSaleJournal = async ({ sale, companyId }) => {
  const accounts = await ensureAccountingAccounts(companyId, ['accountsReceivable', 'sales', 'vatPayable']);
  const lines = buildSaleJournalLines({ sale, accounts });
  const balanced = isBalanced(lines);
  const totals = lines.reduce((acc, line) => {
    acc.debit += line.debit;
    acc.credit += line.credit;
    return acc;
  }, { debit: 0, credit: 0 });

  return {
    lines: enrichPreviewLines(lines, accounts),
    totals: {
      debit: roundMoney(totals.debit),
      credit: roundMoney(totals.credit),
      balanced
    }
  };
};
