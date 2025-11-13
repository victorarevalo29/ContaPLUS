import { Account } from '../models/account.model.js';
import { ensureValid } from '../utils/validation.js';

const normalizeId = (value) => (value ? value.toString() : null);

const mapAccount = (account) => ({
  id: normalizeId(account._id),
  code: account.code,
  name: account.name,
  type: account.type,
  parentId: normalizeId(account.parentAccount),
  parentAccount: normalizeId(account.parentAccount),
  level: account.level
});

const buildAccountTree = (accounts) => {
  const nodes = new Map();
  const roots = [];

  accounts.forEach((raw) => {
    const node = {
      id: normalizeId(raw._id),
      code: raw.code,
      name: raw.name,
      type: raw.type,
      parentId: normalizeId(raw.parentAccount),
      level: raw.level,
      open: raw.level <= 2,
      children: []
    };
    nodes.set(node.id, node);
  });

  const sortRecursive = (list) => {
    list.sort((a, b) => a.code.localeCompare(b.code));
    list.forEach((item) => sortRecursive(item.children));
  };

  nodes.forEach((node) => {
    if (node.parentId && nodes.has(node.parentId)) {
      nodes.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });

  sortRecursive(roots);
  return roots;
};

const resolveParent = async ({ companyId, parentId, accountId }) => {
  if (!parentId) {
    return { parent: null, level: 1 };
  }

  if (accountId && parentId === accountId) {
    const error = new Error('La cuenta no puede ser su propio padre');
    error.status = 400;
    throw error;
  }

  const parent = await Account.findOne({ _id: parentId, companyId }).select('_id parentAccount level');
  if (!parent) {
    const error = new Error('Cuenta padre no encontrada');
    error.status = 404;
    throw error;
  }

  if (accountId) {
    let cursor = parent;
    while (cursor) {
      if (normalizeId(cursor._id) === accountId) {
        const error = new Error('No se puede asignar una subcuenta como padre');
        error.status = 400;
        throw error;
      }

      if (!cursor.parentAccount) {
        break;
      }

      cursor = await Account.findOne({ _id: cursor.parentAccount, companyId }).select('_id parentAccount');
    }
  }

  return { parent, level: parent.level + 1 };
};

const propagateChildLevels = async ({ companyId, accountId, level }) => {
  const children = await Account.find({ companyId, parentAccount: accountId }).select('_id');
  for (const child of children) {
    const childId = normalizeId(child._id);
    const nextLevel = level + 1;
    await Account.updateOne({ _id: child._id }, { level: nextLevel });
    await propagateChildLevels({ companyId, accountId: childId, level: nextLevel });
  }
};

export const listAccounts = async (req, res, next) => {
  try {
    const accounts = await Account.find({ companyId: req.companyId }).sort({ code: 1 });
    res.json(accounts.map(mapAccount));
  } catch (error) {
    next(error);
  }
};

export const getAccountTree = async (req, res, next) => {
  try {
    const accounts = await Account.find({ companyId: req.companyId }).sort({ code: 1 }).lean();
    res.json(buildAccountTree(accounts));
  } catch (error) {
    next(error);
  }
};

export const createAccount = async (req, res, next) => {
  try {
    ensureValid(req);

    const { parentId, ...rest } = req.body;
    delete rest.companyId;

    const { parent, level } = await resolveParent({ companyId: req.companyId, parentId: parentId ? parentId.toString() : null });

    const account = await Account.create({
      ...rest,
      companyId: req.companyId,
      parentAccount: parent ? parent._id : null,
      level
    });
    res.status(201).json(mapAccount(account));
  } catch (error) {
    next(error);
  }
};

export const updateAccount = async (req, res, next) => {
  try {
    ensureValid(req);
    const { accountId } = req.params;
    const changes = { ...req.body };
    delete changes.companyId;

    const account = await Account.findOne({ _id: accountId, companyId: req.companyId });
    if (!account) {
      return res.status(404).json({ message: 'Cuenta no encontrada' });
    }

    if (Object.prototype.hasOwnProperty.call(changes, 'parentId')) {
      const parentId = changes.parentId ? changes.parentId.toString() : null;
      const { parent, level } = await resolveParent({
        companyId: req.companyId,
        parentId,
        accountId: accountId.toString()
      });
      account.parentAccount = parent ? parent._id : null;
      account.level = level;
      await propagateChildLevels({ companyId: req.companyId, accountId: accountId.toString(), level });
    }

    if (typeof changes.code === 'string') {
      account.code = changes.code;
    }
    if (typeof changes.name === 'string') {
      account.name = changes.name;
    }
    if (typeof changes.type === 'string') {
      account.type = changes.type;
    }

    await account.save();
    res.json(mapAccount(account));
  } catch (error) {
    next(error);
  }
};

export const getAccount = async (req, res, next) => {
  try {
    const { accountId } = req.params;
    const account = await Account.findOne({ _id: accountId, companyId: req.companyId });
    if (!account) {
      return res.status(404).json({ message: 'Cuenta no encontrada' });
    }
    res.json(mapAccount(account));
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (req, res, next) => {
  try {
    const { accountId } = req.params;
    const account = await Account.findOne({ _id: accountId, companyId: req.companyId });
    if (!account) {
      return res.status(404).json({ message: 'Cuenta no encontrada' });
    }

    const hasChildren = await Account.exists({ companyId: req.companyId, parentAccount: account._id });
    if (hasChildren) {
      return res.status(409).json({ message: 'No se puede eliminar una cuenta con subcuentas' });
    }

  await Account.deleteOne({ _id: accountId, companyId: req.companyId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const reorderAccounts = async (req, res, next) => {
  try {
    ensureValid(req);
    const { sourceId, targetId } = req.body;

    if (sourceId === targetId) {
      const account = await Account.findOne({ _id: sourceId, companyId: req.companyId });
      if (!account) {
        return res.status(404).json({ message: 'Cuenta no encontrada' });
      }
      return res.json(mapAccount(account));
    }

    const source = await Account.findOne({ _id: sourceId, companyId: req.companyId });
    if (!source) {
      return res.status(404).json({ message: 'Cuenta origen no encontrada' });
    }

    const { parent, level } = await resolveParent({
      companyId: req.companyId,
      parentId: targetId ? targetId.toString() : null,
      accountId: sourceId.toString()
    });

    source.parentAccount = parent ? parent._id : null;
    source.level = level;
    await source.save();

    await propagateChildLevels({ companyId: req.companyId, accountId: sourceId.toString(), level });

    res.json(mapAccount(source));
  } catch (error) {
    next(error);
  }
};
