import { InventoryItem } from '../models/inventoryItem.model.js';
import { registerInventoryMovement, getKardex } from '../services/inventory.service.js';
import { ensureValid } from '../utils/validation.js';
import { markOnboardingStep } from '../services/onboarding.service.js';

const roundNumber = (value) => Number(Number(value || 0).toFixed(2));

const mapItem = (item) => ({
  id: item._id,
  sku: item.sku,
  name: item.name,
  unit: item.unit,
  cost: item.cost,
  price: item.price,
  stockQty: item.stockQty
});

export const listInventoryItems = async (req, res, next) => {
  try {
    ensureValid(req);

    const {
      page = 1,
      pageSize = 25,
      sortBy = 'name',
      direction = 'asc',
      search
    } = req.query;

    const limit = Math.min(Number(pageSize) || 25, 100);
    const currentPage = Math.max(Number(page) || 1, 1);
    const skip = (currentPage - 1) * limit;

    const allowedSorts = ['name', 'sku', 'unit', 'stockQty', 'cost', 'price', 'createdAt'];
    const sortField = allowedSorts.includes(sortBy) ? sortBy : 'name';
    const sortDirection = direction === 'desc' ? -1 : 1;

    const filters = { companyId: req.companyId };
    if (typeof search === 'string' && search.trim().length > 0) {
      const regex = new RegExp(search.trim(), 'i');
      filters.$or = [{ name: regex }, { sku: regex }];
    }

    const [items, total] = await Promise.all([
      InventoryItem.find(filters)
        .sort({ [sortField]: sortDirection })
        .skip(skip)
        .limit(limit),
      InventoryItem.countDocuments(filters)
    ]);

    res.json({
      items: items.map(mapItem),
      total,
      page: currentPage,
      pageSize: limit
    });
  } catch (error) {
    next(error);
  }
};

export const getInventoryItem = async (req, res, next) => {
  try {
    ensureValid(req);
    const { itemId } = req.params;
    const item = await InventoryItem.findOne({ _id: itemId, companyId: req.companyId });
    if (!item) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }
    res.json(mapItem(item));
  } catch (error) {
    next(error);
  }
};

export const createInventoryItem = async (req, res, next) => {
  try {
    ensureValid(req);

    const { stockQty = 0, cost = 0, ...rest } = req.body;
    delete rest.companyId;

    const item = await InventoryItem.create({
      ...rest,
      companyId: req.companyId,
      cost: cost || 0,
      price: rest.price || 0,
      stockQty: 0,
      kardexMovements: []
    });

    if (stockQty > 0) {
      await registerInventoryMovement({
        companyId: req.companyId,
        itemId: item._id,
        type: 'adjustment',
        quantityIn: stockQty,
        unitCost: cost || 0,
        reference: 'Saldo inicial'
      });
    }

  const freshItem = await InventoryItem.findById(item._id);

  await markOnboardingStep({ userId: req.user.id, companyId: req.companyId, step: 'inventoryItemCreated' });

  res.status(201).json(mapItem(freshItem));
  } catch (error) {
    next(error);
  }
};

export const updateInventoryItem = async (req, res, next) => {
  try {
    ensureValid(req);
    const { itemId } = req.params;
    const { stockQty, cost, ...rest } = req.body;
    delete rest.companyId;

    const item = await InventoryItem.findOne({ _id: itemId, companyId: req.companyId });
    if (!item) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    if (typeof stockQty === 'number' && stockQty !== item.stockQty) {
      const difference = roundNumber(stockQty - item.stockQty);
      if (difference > 0) {
        await registerInventoryMovement({
          companyId: req.companyId,
          itemId: item._id,
          type: 'adjustment',
          quantityIn: difference,
          unitCost: typeof cost === 'number' ? cost : item.cost,
          reference: 'Ajuste de inventario'
        });
      } else {
        await registerInventoryMovement({
          companyId: req.companyId,
          itemId: item._id,
          type: 'adjustment',
          quantityOut: Math.abs(difference),
          unitCost: item.cost,
          reference: 'Ajuste de inventario'
        });
      }
    }

    if (typeof cost === 'number') {
      item.cost = cost;
    }
    Object.assign(item, rest);
    await item.save();

    const refreshedItem = await InventoryItem.findOne({ _id: itemId, companyId: req.companyId });
    res.json(mapItem(refreshedItem));
  } catch (error) {
    next(error);
  }
};

export const deleteInventoryItem = async (req, res, next) => {
  try {
    ensureValid(req);
    const { itemId } = req.params;
    const item = await InventoryItem.findOne({ _id: itemId, companyId: req.companyId });
    if (!item) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    if (item.stockQty > 0) {
      return res.status(409).json({ message: 'No se puede eliminar un producto con stock disponible' });
    }

    await InventoryItem.deleteOne({ _id: itemId, companyId: req.companyId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const kardex = async (req, res, next) => {
  try {
    ensureValid(req);

    const paramItemId = req.params.itemId;
    const queryItemId = req.query.itemId;
    const itemId = paramItemId || queryItemId;

    if (!itemId) {
      return res.status(400).json({ message: 'Producto requerido' });
    }

    const { method = 'PROMEDIO', from, to } = req.query;
    const normalizedMethod = typeof method === 'string' ? method.toUpperCase() : 'PROMEDIO';
    const response = await getKardex({ itemId, companyId: req.companyId, method: normalizedMethod, from, to });
    res.json(response);
  } catch (error) {
    next(error);
  }
};
