import { InventoryItem } from '../models/inventoryItem.model.js';

const METHODS = ['PEPS', 'UEPS', 'PROMEDIO'];

const round4 = (value) => Number(Number(value ?? 0).toFixed(4));
const clampZero = (value) => (Math.abs(value) < 1e-6 ? 0 : value);

const asNumber = (value) => Number(value ?? 0);

const buildError = (message, status = 400) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

export const registerInventoryMovement = async ({
  companyId,
  itemId,
  type,
  quantityIn = 0,
  quantityOut = 0,
  unitCost = 0,
  reference,
  date = new Date(),
  journalEntryId = null
}) => {
  const qtyIn = round4(asNumber(quantityIn));
  const qtyOut = round4(asNumber(quantityOut));
  const normalizedUnitCost = round4(asNumber(unitCost));

  if (qtyIn <= 0 && qtyOut <= 0) {
    throw buildError('Debe especificar cantidades de entrada o salida');
  }

  const item = await InventoryItem.findOne({ _id: itemId, companyId });
  if (!item) {
    throw buildError('Producto no encontrado', 404);
  }

  const currentStock = round4(asNumber(item.stockQty));
  const currentCost = round4(asNumber(item.cost));
  const currentValuation = round4(currentStock * currentCost);

  if (qtyOut > 0 && qtyOut > currentStock) {
    throw buildError('Stock insuficiente para el movimiento solicitado');
  }

  let newStock = round4(currentStock + qtyIn - qtyOut);
  let newValuation = round4(currentValuation + (qtyIn * normalizedUnitCost) - (qtyOut * currentCost));

  newStock = clampZero(newStock);
  newValuation = clampZero(newValuation);

  const movement = {
    date,
    type,
    reference,
    quantityIn: qtyIn,
    quantityOut: qtyOut,
    unitCost: normalizedUnitCost,
    balanceQty: round4(newStock),
    balanceCost: round4(newValuation),
    journalEntryId
  };

  item.stockQty = round4(newStock);
  if (newStock === 0) {
    item.cost = 0;
  } else {
    item.cost = round4(newValuation / newStock || 0);
  }

  if (typeof reference === 'string') {
    movement.reference = reference;
  }

  item.kardexMovements.push(movement);
  await item.save();

  return movement;
};

const normaliseMovements = (movements = [], { fromDate, toDate } = {}) => {
  const fromTs = fromDate ? new Date(fromDate).getTime() : null;
  const toTs = toDate ? new Date(toDate).getTime() : null;

  return movements
    .filter((movement) => {
      const ts = new Date(movement.date).getTime();
      if (fromTs && ts < fromTs) return false;
      if (toTs && ts > toTs) return false;
      return true;
    })
    .map((movement) => ({
      date: new Date(movement.date),
      createdAt: movement.createdAt ? new Date(movement.createdAt) : new Date(movement.date),
      type: movement.type,
      reference: movement.reference || null,
      quantityIn: round4(asNumber(movement.quantityIn)),
      quantityOut: round4(asNumber(movement.quantityOut)),
      unitCost: round4(asNumber(movement.unitCost))
    }))
    .sort((a, b) => {
      const dateDiff = a.date.getTime() - b.date.getTime();
      if (dateDiff !== 0) return dateDiff;
      const createdDiff = a.createdAt.getTime() - b.createdAt.getTime();
      if (createdDiff !== 0) return createdDiff;
      return String(a.reference || '').localeCompare(String(b.reference || ''));
    });
};

const computeKardexEntries = ({ movements, method }) => {
  const normalizedMethod = (method || 'PROMEDIO').toUpperCase();
  if (!METHODS.includes(normalizedMethod)) {
    throw buildError('Método de valoración no soportado');
  }

  const entries = [];
  let runningQty = 0;
  let runningValuation = 0;
  let averageCost = 0;
  let lastCost = 0;
  const layers = [];

  const consumeFromLayers = (quantityNeeded) => {
    let remaining = quantityNeeded;
    let totalCost = 0;
    let costReference = lastCost;

    while (remaining > 0 && layers.length > 0) {
      const index = normalizedMethod === 'PEPS' ? 0 : layers.length - 1;
      const layer = layers[index];
      const take = Math.min(layer.qty, remaining);

      totalCost += take * layer.cost;
      layer.qty = round4(layer.qty - take);
      remaining = round4(remaining - take);
      runningQty = round4(runningQty - take);
      runningValuation = round4(runningValuation - (take * layer.cost));
      costReference = layer.cost;

      if (layer.qty <= 1e-8) {
        layers.splice(index, 1);
      }
    }

    return { remaining, totalCost, costReference };
  };

  for (const movement of movements) {
    const qtyIn = round4(movement.quantityIn || 0);
    const qtyOut = round4(movement.quantityOut || 0);

    if (qtyIn === 0 && qtyOut === 0) {
      continue;
    }

    const row = {
      date: movement.date,
      type: movement.type,
      docRef: movement.reference,
      qtyIn,
      qtyOut,
      unitCost: 0,
      totalCost: 0,
      runningQty: 0,
      runningValuation: 0
    };

    let shortage = false;

    if (qtyIn > 0) {
      const inboundCost = movement.unitCost;
      const inboundTotal = round4(qtyIn * inboundCost);

      runningQty = round4(runningQty + qtyIn);
      runningValuation = round4(runningValuation + inboundTotal);
      lastCost = inboundCost || lastCost;

      if (normalizedMethod === 'PROMEDIO') {
        averageCost = runningQty === 0 ? 0 : round4(runningValuation / runningQty);
      } else if (qtyIn > 0) {
        layers.push({ qty: qtyIn, cost: inboundCost || 0 });
      }

      row.unitCost = round4(inboundCost);
      row.totalCost = inboundTotal;
    }

    if (qtyOut > 0) {
      if (normalizedMethod === 'PROMEDIO') {
        let baseCost = averageCost;
        if (!Number.isFinite(baseCost) || baseCost === 0) {
          baseCost = lastCost || (runningQty !== 0 ? runningValuation / runningQty : movement.unitCost || 0);
        }

        const outboundTotal = round4(qtyOut * baseCost);
        runningQty = round4(runningQty - qtyOut);
        runningValuation = round4(runningValuation - outboundTotal);

        if (runningQty < 0) {
          shortage = true;
        }

        runningQty = clampZero(runningQty);
        runningValuation = clampZero(runningValuation);

        if (runningQty > 0) {
          averageCost = round4(runningValuation / runningQty);
        }

        lastCost = baseCost;
        row.unitCost = round4(baseCost);
        row.totalCost = outboundTotal;
      } else {
        const { remaining, totalCost, costReference } = consumeFromLayers(qtyOut);
        let outboundTotal = round4(totalCost);
        let unitCostApplied = qtyOut === 0 ? 0 : round4(outboundTotal / qtyOut);
        let costToUse = costReference;

        if (remaining > 0) {
          const fallback = costReference || lastCost || movement.unitCost || (runningQty !== 0 ? runningValuation / runningQty : 0);
          const fallbackCost = round4(remaining * fallback);
          outboundTotal = round4(outboundTotal + fallbackCost);
          runningQty = round4(runningQty - remaining);
          runningValuation = round4(runningValuation - fallbackCost);
          costToUse = fallback;
          shortage = true;
          unitCostApplied = round4(outboundTotal / qtyOut);
        }

        runningQty = clampZero(runningQty);
        runningValuation = clampZero(runningValuation);
        lastCost = costToUse;
        row.unitCost = unitCostApplied;
        row.totalCost = outboundTotal;
      }
    }

    row.runningQty = round4(runningQty);
    row.runningValuation = round4(runningValuation);

    if (shortage) {
      row.warning = 'Saldo negativo';
    }

    entries.push(row);
  }

  return entries;
};

export const calculateKardex = async ({ companyId, itemId, fromDate, toDate, method = 'PROMEDIO' }) => {
  const item = await InventoryItem.findOne({ _id: itemId, companyId }).lean();
  if (!item) {
    throw buildError('Producto no encontrado', 404);
  }

  const movements = normaliseMovements(item.kardexMovements, { fromDate, toDate });
  return computeKardexEntries({ movements, method });
};

export const getKardex = async ({ companyId, itemId, method = 'PROMEDIO', from, to }) => {
  const item = await InventoryItem.findOne({ _id: itemId, companyId }).lean();
  if (!item) {
    throw buildError('Producto no encontrado', 404);
  }

  const movements = normaliseMovements(item.kardexMovements, { fromDate: from, toDate: to });
  const entries = computeKardexEntries({ movements, method });

  return {
    item: {
      id: item._id,
      sku: item.sku,
      name: item.name,
      unit: item.unit
    },
    movements: entries.map((entry) => ({
      date: entry.date,
      type: entry.type,
      reference: entry.docRef,
      quantityIn: entry.qtyIn,
      quantityOut: entry.qtyOut,
      unitCost: entry.unitCost,
      totalCost: entry.totalCost,
      runningQty: entry.runningQty,
      runningValuation: entry.runningValuation,
      warning: entry.warning
    }))
  };
};
