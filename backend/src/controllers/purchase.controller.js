import { Purchase } from '../models/purchase.model.js';
import { Supplier } from '../models/supplier.model.js';
import { InventoryItem } from '../models/inventoryItem.model.js';
import { Company } from '../models/company.model.js';
import { registerInventoryMovement } from '../services/inventory.service.js';
import { normalisePurchaseLines, createPurchaseJournal, roundMoney } from '../services/accounting.service.js';
import { ensureValid } from '../utils/validation.js';

const mapPurchase = (purchase) => ({
  id: purchase._id,
  supplierId: purchase.supplierId,
  invoiceNumber: purchase.invoiceNumber,
  date: purchase.date,
  total: purchase.total,
  status: purchase.status,
  currency: purchase.currency
});

export const listPurchases = async (req, res, next) => {
  try {
    const purchases = await Purchase.find({ companyId: req.companyId }).sort({ date: -1 });
    res.json(purchases.map(mapPurchase));
  } catch (error) {
    next(error);
  }
};

export const getPurchase = async (req, res, next) => {
  try {
    ensureValid(req);
    const { purchaseId } = req.params;
    const purchase = await Purchase.findOne({ _id: purchaseId, companyId: req.companyId });
    if (!purchase) {
      return res.status(404).json({ message: 'Compra no encontrada' });
    }
    res.json(purchase);
  } catch (error) {
    next(error);
  }
};

const ensureItemsBelongToCompany = async (lines, companyId) => {
  const itemIds = lines.map((line) => line.itemId);
  const items = await InventoryItem.find({ _id: { $in: itemIds }, companyId }).select('_id').lean();
  if (items.length !== itemIds.length) {
    throw Object.assign(new Error('Producto no pertenece a la empresa'), { status: 404 });
  }
};

export const createPurchase = async (req, res, next) => {
  try {
    ensureValid(req);
    const {
      supplierId,
      lines,
      date,
      invoiceNumber,
      status = 'approved',
      currency = 'PEN',
      autoJournal = true
    } = req.body;

    const supplier = await Supplier.findOne({ _id: supplierId, companyId: req.companyId });
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }

    await ensureItemsBelongToCompany(lines, req.companyId);

    const company = await Company.findById(req.companyId).lean();
    if (!company) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    const { lines: normalisedLines, totals } = normalisePurchaseLines(lines, company.vatPercentage);

    const purchase = await Purchase.create({
      companyId: req.companyId,
      supplierId,
      invoiceNumber,
      date,
      currency,
      lines: normalisedLines,
      subtotal: totals.subtotal,
      vatAmount: totals.vatAmount,
      total: totals.total,
      status
    });

    if (status !== 'draft') {
      for (const line of normalisedLines) {
        await registerInventoryMovement({
          companyId: req.companyId,
          itemId: line.itemId,
          type: 'purchase',
          quantityIn: line.quantity,
          unitCost: line.unitCost,
          reference: `OC ${invoiceNumber}`,
          date
        });
      }

  supplier.balance = roundMoney((supplier.balance ?? 0) + totals.total);
      await supplier.save();

      if (autoJournal) {
        const journal = await createPurchaseJournal({ purchase, companyId: req.companyId, userId: req.user.id });
        purchase.journalEntryId = journal._id;
        await purchase.save();
      }
    }

    res.status(201).json({ id: purchase._id });
  } catch (error) {
    next(error);
  }
};

export const updatePurchase = async (req, res, next) => {
  try {
    ensureValid(req);
    const { purchaseId } = req.params;
    const {
      status,
      lines,
      date,
      invoiceNumber,
      supplierId,
      currency,
      autoJournal = true
    } = req.body;

    const purchase = await Purchase.findOne({ _id: purchaseId, companyId: req.companyId });
    if (!purchase) {
      return res.status(404).json({ message: 'Compra no encontrada' });
    }

    if (purchase.status !== 'draft') {
      return res.status(409).json({ message: 'Solo se pueden modificar compras en borrador' });
    }

    if (Array.isArray(lines)) {
      await ensureItemsBelongToCompany(lines, req.companyId);
      const company = await Company.findById(req.companyId).lean();
      if (!company) {
        return res.status(404).json({ message: 'Empresa no encontrada' });
      }
      const { lines: normalisedLines, totals } = normalisePurchaseLines(lines, company.vatPercentage);
      purchase.lines = normalisedLines;
      purchase.subtotal = totals.subtotal;
      purchase.vatAmount = totals.vatAmount;
      purchase.total = totals.total;
    }

    if (date) purchase.date = date;
    if (invoiceNumber) purchase.invoiceNumber = invoiceNumber;
    if (currency) purchase.currency = currency;
    if (status) purchase.status = status;
    if (supplierId && supplierId !== purchase.supplierId.toString()) {
      const supplier = await Supplier.findOne({ _id: supplierId, companyId: req.companyId });
      if (!supplier) {
        return res.status(404).json({ message: 'Proveedor no encontrado' });
      }
      purchase.supplierId = supplierId;
    }

    await purchase.save();

    if (purchase.status !== 'draft') {
      const supplier = await Supplier.findOne({ _id: purchase.supplierId, companyId: req.companyId });
      if (supplier) {
  supplier.balance = roundMoney((supplier.balance ?? 0) + purchase.total);
        await supplier.save();
      }

      for (const line of purchase.lines) {
        await registerInventoryMovement({
          companyId: req.companyId,
          itemId: line.itemId,
          type: 'purchase',
          quantityIn: line.quantity,
          unitCost: line.unitCost,
          reference: `OC ${purchase.invoiceNumber}`,
          date: purchase.date
        });
      }

      if (!purchase.journalEntryId && autoJournal) {
        const journal = await createPurchaseJournal({ purchase, companyId: req.companyId, userId: req.user.id });
        purchase.journalEntryId = journal._id;
        await purchase.save();
      }
    }

    res.json(mapPurchase(purchase));
  } catch (error) {
    next(error);
  }
};

export const deletePurchase = async (req, res, next) => {
  try {
    ensureValid(req);
    const { purchaseId } = req.params;
    const purchase = await Purchase.findOne({ _id: purchaseId, companyId: req.companyId });
    if (!purchase) {
      return res.status(404).json({ message: 'Compra no encontrada' });
    }

    if (purchase.status !== 'draft') {
      return res.status(409).json({ message: 'Solo se pueden eliminar compras en borrador' });
    }

    await Purchase.deleteOne({ _id: purchaseId, companyId: req.companyId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
