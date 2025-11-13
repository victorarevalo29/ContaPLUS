import { Account } from '../models/account.model.js';

const baseAccounts = [
  { code: '1-001', name: 'Caja', type: 'Activo', level: 1 },
  { code: '1-002', name: 'Bancos', type: 'Activo', level: 1 },
  { code: '1-003', name: 'Cuentas por Cobrar', type: 'Activo', level: 1 },
  { code: '1-004', name: 'Inventario de Mercaderías', type: 'Activo', level: 1 },
  { code: '1-005', name: 'IVA Crédito Fiscal', type: 'Activo', level: 1 },
  { code: '2-001', name: 'Cuentas por Pagar', type: 'Pasivo', level: 1 },
  { code: '2-002', name: 'IVA por Pagar', type: 'Pasivo', level: 1 },
  { code: '3-001', name: 'Capital Social', type: 'Patrimonio', level: 1 },
  { code: '4-001', name: 'Ventas', type: 'Ingreso', level: 1 },
  { code: '5-001', name: 'Costo de Ventas', type: 'Gasto', level: 1 }
];

export const bootstrapCompany = async (companyId) => {
  const existingCodes = await Account.find({ companyId }).select('code').lean();
  const existingSet = new Set(existingCodes.map((item) => item.code));

  const missingAccounts = baseAccounts
    .filter((account) => !existingSet.has(account.code))
    .map((account) => ({ ...account, companyId }));

  if (missingAccounts.length === 0) {
    return;
  }

  await Account.insertMany(missingAccounts);
};
