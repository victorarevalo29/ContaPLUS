import { Account } from '../models/account.model.js';
import { InventoryItem } from '../models/inventoryItem.model.js';
import { Supplier } from '../models/supplier.model.js';
import { Purchase } from '../models/purchase.model.js';
import { Sale } from '../models/sale.model.js';
import { JournalEntry } from '../models/journalEntry.model.js';

const formatDate = (value) => {
  if (!value) return '';
  try {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium' }).format(date);
  } catch (error) {
    return '';
  }
};

const formatCurrency = (value, currency = 'PEN') => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '';
  }
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

const MODULES = {
  accounts: {
    label: 'Cuentas contables',
    model: Account,
  projection: { code: 1, name: 1, type: 1, updatedAt: 1, createdAt: 1 },
    map: (doc) => ({
      id: doc._id.toString(),
      module: 'accounts',
      moduleLabel: 'Cuentas contables',
      title: `${doc.code} · ${doc.name}`,
      subtitle: doc.type,
      href: `/accounts?focus=${doc._id}`,
      updatedAt: doc.updatedAt || doc.createdAt || null
    })
  },
  inventory: {
    label: 'Inventario',
    model: InventoryItem,
  projection: { sku: 1, name: 1, unit: 1, stockQty: 1, updatedAt: 1, createdAt: 1 },
    map: (doc) => ({
      id: doc._id.toString(),
      module: 'inventory',
      moduleLabel: 'Inventario',
      title: `${doc.sku} · ${doc.name}`,
      subtitle: `Stock ${doc.stockQty ?? 0} ${doc.unit || ''}`.trim(),
      href: `/inventory?item=${doc._id}`,
      updatedAt: doc.updatedAt || doc.createdAt || null
    })
  },
  suppliers: {
    label: 'Proveedores',
    model: Supplier,
  projection: { name: 1, taxId: 1, contactEmail: 1, phone: 1, updatedAt: 1, createdAt: 1 },
    map: (doc) => ({
      id: doc._id.toString(),
      module: 'suppliers',
      moduleLabel: 'Proveedores',
      title: doc.name,
      subtitle: [doc.taxId, doc.contactEmail, doc.phone].filter(Boolean).join(' · '),
      href: `/suppliers?focus=${doc._id}`,
      updatedAt: doc.updatedAt || doc.createdAt || null
    })
  },
  purchases: {
    label: 'Compras',
    model: Purchase,
  projection: { invoiceNumber: 1, supplierId: 1, date: 1, total: 1, currency: 1, updatedAt: 1, createdAt: 1 },
    populate: [{ path: 'supplierId', select: 'name taxId' }],
    map: (doc) => {
      const supplier = doc.supplierId;
      const supplierLabel = supplier?.name ? `${supplier.name}${supplier.taxId ? ` · ${supplier.taxId}` : ''}` : 'Proveedor no asignado';
      const dateLabel = formatDate(doc.date);
      const amount = formatCurrency(doc.total, doc.currency);
      const parts = [supplierLabel, dateLabel, amount].filter(Boolean);
      return {
        id: doc._id.toString(),
        module: 'purchases',
        moduleLabel: 'Compras',
        title: `${doc.invoiceNumber} · ${supplier?.name || 'Compra'}`,
        subtitle: parts.join(' · '),
        href: `/purchases?focus=${doc._id}`,
        updatedAt: doc.updatedAt || doc.createdAt || null
      };
    }
  },
  sales: {
    label: 'Ventas',
    model: Sale,
  projection: { documentNumber: 1, customerName: 1, date: 1, total: 1, currency: 1, status: 1, updatedAt: 1, createdAt: 1 },
    map: (doc) => {
      const dateLabel = formatDate(doc.date);
      const amount = formatCurrency(doc.total, doc.currency);
      const state = doc.status ? doc.status.charAt(0).toUpperCase() + doc.status.slice(1) : '';
      const parts = [dateLabel, amount, state].filter(Boolean);
      return {
        id: doc._id.toString(),
        module: 'sales',
        moduleLabel: 'Ventas',
        title: `${doc.documentNumber} · ${doc.customerName}`,
        subtitle: parts.join(' · '),
        href: `/sales?focus=${doc._id}`,
        updatedAt: doc.updatedAt || doc.createdAt || null
      };
    }
  },
  journal: {
    label: 'Asientos contables',
    model: JournalEntry,
  projection: { description: 1, date: 1, posted: 1, updatedAt: 1, createdAt: 1 },
    map: (doc) => {
      const state = doc.posted ? 'Publicado' : 'Borrador';
      const dateLabel = formatDate(doc.date);
      const description = doc.description?.trim() || 'Asiento contable';
      const subtitle = [dateLabel, state].filter(Boolean).join(' · ');
      return {
        id: doc._id.toString(),
        module: 'journal',
        moduleLabel: 'Asientos contables',
        title: description,
        subtitle,
        href: `/journal?entry=${doc._id}`,
        updatedAt: doc.updatedAt || doc.createdAt || null
      };
    }
  }
};

const defaultLimit = 5;

export const supportedModules = Object.freeze(
  Object.entries(MODULES).map(([key, value]) => ({ key, label: value.label }))
);

const buildQuery = ({ companyId, term }) => {
  const base = { companyId };
  if (term) {
    base.$text = { $search: term };
  }
  return base;
};

const runModuleSearch = async ({ moduleKey, companyId, term, limit }) => {
  const config = MODULES[moduleKey];
  if (!config) return { module: moduleKey, items: [] };

  const query = buildQuery({ companyId, term });

  const projection = term
    ? { ...config.projection, score: { $meta: 'textScore' } }
    : config.projection;

  const sort = term ? { score: { $meta: 'textScore' }, updatedAt: -1 } : { updatedAt: -1 };

  let cursor = config.model.find(query, projection).sort(sort).limit(limit);

  if (Array.isArray(config.populate) && config.populate.length) {
    config.populate.forEach((populateConfig) => {
      cursor = cursor.populate(populateConfig);
    });
  }

  const documents = await cursor.lean();
  return {
    module: moduleKey,
    items: documents.map((doc) => {
      const mapped = config.map(doc);
      if (typeof doc.score === 'number') {
        mapped.score = doc.score;
      }
      return mapped;
    })
  };
};

export const searchAcrossModules = async ({ companyId, term, modules, limit = defaultLimit }) => {
  const normalizedTerm = typeof term === 'string' ? term.trim() : '';
  const resolvedModules = Array.isArray(modules) && modules.length
    ? modules.filter((moduleKey) => MODULES[moduleKey])
    : Object.keys(MODULES);

  const perModuleLimit = Math.min(Math.max(Number(limit) || defaultLimit, 1), 10);

  const results = await Promise.all(
    resolvedModules.map((moduleKey) => runModuleSearch({ moduleKey, companyId, term: normalizedTerm, limit: perModuleLimit }))
  );

  const flattened = results.flatMap((entry) => entry.items.map((item) => ({ ...item, orderModule: entry.module })));

  const summary = Object.keys(MODULES).reduce((acc, key) => {
    acc[key] = 0;
    return acc;
  }, {});

  results.forEach(({ module, items }) => {
    summary[module] = items.length;
  });

  const sorted = flattened.sort((a, b) => {
    const scoreA = typeof a.score === 'number' ? a.score : null;
    const scoreB = typeof b.score === 'number' ? b.score : null;
    if (scoreA !== null || scoreB !== null) {
      return (scoreB ?? -Infinity) - (scoreA ?? -Infinity);
    }
    const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
    const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
    return dateB - dateA;
  });

  return {
    query: normalizedTerm,
    total: sorted.length,
    results: sorted,
    modules: Object.keys(MODULES).map((key) => ({
      key,
      label: MODULES[key].label,
      count: summary[key]
    }))
  };
};
