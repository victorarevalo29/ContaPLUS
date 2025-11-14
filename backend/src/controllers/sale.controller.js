import { Sale } from '../models/sale.model.js';
import { InventoryItem } from '../models/inventoryItem.model.js';
import { Company } from '../models/company.model.js';
import { registerInventoryMovement } from '../services/inventory.service.js';
import { normaliseSaleLines, createSaleJournal, roundMoney } from '../services/accounting.service.js';
import { ensureValid } from '../utils/validation.js';

const mapSale = (sale) => ({
  id: sale._id,
  customerName: sale.customerName,
  customer: sale.customerName,
  documentNumber: sale.documentNumber,
  date: sale.date,
  total: sale.total,
  status: sale.status,
  currency: sale.currency,
  totalExpenses: sale.totalExpenses ?? 0
});

const ensureItemsBelongToCompany = async (lines, companyId) => {
  const itemIds = lines.map((line) => line.itemId);
  const items = await InventoryItem.find({ _id: { $in: itemIds }, companyId }).select('_id').lean();
  if (items.length !== itemIds.length) {
    throw Object.assign(new Error('Producto no pertenece a la empresa'), { status: 404 });
  }
};

export const listSales = async (req, res, next) => {
  try {
    const sales = await Sale.find({ companyId: req.companyId }).sort({ date: -1 });
    res.json(sales.map(mapSale));
  } catch (error) {
    next(error);
  }
};

export const getSale = async (req, res, next) => {
  try {
    ensureValid(req);
    const { saleId } = req.params;
    const sale = await Sale.findOne({ _id: saleId, companyId: req.companyId });
    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }
    res.json(sale);
  } catch (error) {
    next(error);
  }
};

export const createSale = async (req, res, next) => {
  try {
    ensureValid(req);

    const {
      customerName,
      documentNumber,
      date,
      lines,
      status = 'issued',
      currency = 'PEN',
      autoJournal = true,
      expenses = []
    } = req.body;

    await ensureItemsBelongToCompany(lines, req.companyId);

    const company = await Company.findById(req.companyId).lean();
    if (!company) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    const { lines: normalisedLines, totals } = normaliseSaleLines(lines, company.vatPercentage);

    const cleanedExpenses = Array.isArray(expenses)
      ? expenses
          .filter((item) => item && typeof item === 'object' && item.concept && Number(item.amount) >= 0)
          .map((item) => ({
            concept: item.concept,
            amount: roundMoney(item.amount),
            accountId: item.accountId || null
          }))
      : [];
    const totalExpenses = cleanedExpenses.reduce((acc, item) => acc + Number(item.amount || 0), 0);

    const sale = await Sale.create({
      companyId: req.companyId,
      customerName,
      documentNumber,
      date,
      currency,
      lines: normalisedLines,
      subtotal: totals.subtotal,
      vatAmount: totals.vatAmount,
      total: totals.total,
      status,
      expenses: cleanedExpenses,
      totalExpenses: roundMoney(totalExpenses)
    });

    if (status !== 'draft') {
      for (const line of normalisedLines) {
        await registerInventoryMovement({
          companyId: req.companyId,
          itemId: line.itemId,
          type: 'sale',
          quantityOut: line.quantity,
          unitCost: 0,
          reference: `FAC ${documentNumber}`,
          date
        });
      }

      if (autoJournal) {
        const journal = await createSaleJournal({ sale, companyId: req.companyId, userId: req.user.id });
        sale.journalEntryId = journal._id;
        await sale.save();
      }
    }

    res.status(201).json({ id: sale._id });
  } catch (error) {
    next(error);
  }
};

export const updateSale = async (req, res, next) => {
  try {
    ensureValid(req);
    const { saleId } = req.params;
    const {
      lines,
      date,
      documentNumber,
      status,
      customerName,
      currency,
      autoJournal = true,
      expenses
    } = req.body;

    const sale = await Sale.findOne({ _id: saleId, companyId: req.companyId });
    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    if (sale.status !== 'draft') {
      return res.status(409).json({ message: 'Solo se pueden modificar ventas en borrador' });
    }

    if (Array.isArray(lines)) {
      await ensureItemsBelongToCompany(lines, req.companyId);
      const company = await Company.findById(req.companyId).lean();
      if (!company) {
        return res.status(404).json({ message: 'Empresa no encontrada' });
      }
      const { lines: normalisedLines, totals } = normaliseSaleLines(lines, company.vatPercentage);
      sale.lines = normalisedLines;
      sale.subtotal = totals.subtotal;
      sale.vatAmount = totals.vatAmount;
      sale.total = totals.total;
    }

    if (Array.isArray(expenses)) {
      const cleanedExpenses = expenses
        .filter((item) => item && typeof item === 'object' && item.concept && Number(item.amount) >= 0)
        .map((item) => ({
          concept: item.concept,
          amount: roundMoney(item.amount),
          accountId: item.accountId || null
        }));
      sale.expenses = cleanedExpenses;
      sale.totalExpenses = roundMoney(cleanedExpenses.reduce((acc, item) => acc + Number(item.amount || 0), 0));
    }

    if (date) sale.date = date;
    if (documentNumber) sale.documentNumber = documentNumber;
    if (status) sale.status = status;
    if (customerName) sale.customerName = customerName;
    if (currency) sale.currency = currency;

    await sale.save();

    if (sale.status !== 'draft') {
      for (const line of sale.lines) {
        await registerInventoryMovement({
          companyId: req.companyId,
          itemId: line.itemId,
          type: 'sale',
          quantityOut: line.quantity,
          unitCost: 0,
          reference: `FAC ${sale.documentNumber}`,
          date: sale.date
        });
      }

      if (!sale.journalEntryId && autoJournal) {
        const journal = await createSaleJournal({ sale, companyId: req.companyId, userId: req.user.id });
        sale.journalEntryId = journal._id;
        await sale.save();
      }
    }

    res.json(mapSale(sale));
  } catch (error) {
    next(error);
  }
};

export const deleteSale = async (req, res, next) => {
  try {
    ensureValid(req);
    const { saleId } = req.params;
    const sale = await Sale.findOne({ _id: saleId, companyId: req.companyId });
    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    if (sale.status !== 'draft') {
      return res.status(409).json({ message: 'Solo se pueden eliminar ventas en borrador' });
    }

    await Sale.deleteOne({ _id: saleId, companyId: req.companyId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
