import dayjs from 'dayjs';
import { User, userRoles } from '../models/user.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { ensureValid } from '../utils/validation.js';
import { hashPassword } from '../utils/password.js';
import { queueInviteEmail } from '../services/email.service.js';
import { Company } from '../models/company.model.js';

const buildFilters = (companyId, { role, active, q }) => {
  const filter = { companyId };
  if (role) filter.role = role;
  if (active !== undefined) {
    filter.isActive = active === 'true';
  }
  if (q) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [
      { name: regex },
      { email: regex }
    ];
  }
  return filter;
};

export const listUsers = async (req, res, next) => {
  try {
    const filter = buildFilters(req.companyId, req.query);
    const users = await User.find(filter).select('-passwordHash');
    res.json(users.map((user) => ({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastLogin: user.lastLogin
    })));
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    ensureValid(req);

    const { name, email, role, password } = req.body;

    if (!userRoles.includes(role)) {
      return res.status(400).json({ message: 'Rol inválido' });
    }

    const existing = await User.findOne({ email, companyId: req.companyId });
    if (existing) {
      return res.status(409).json({ message: 'El correo ya está registrado' });
    }

    const normalizedPassword = typeof password === 'string' ? password.trim() : '';
    if (!normalizedPassword) {
      return res.status(400).json({ message: 'Contraseña requerida' });
    }
  const passwordHash = await hashPassword(normalizedPassword);

    const user = await User.create({
      name,
      email,
      role,
      companyId: req.companyId,
      passwordHash
    });

    await ActivityLog.create({
      userId: req.user.id,
      companyId: req.companyId,
      action: 'CREATE_USER',
      module: 'admin',
      details: { createdUserId: user._id, role },
      ipAddress: req.ip
    });

    const company = await Company.findById(req.companyId);

    await queueInviteEmail({
      email,
      name,
      companyName: company?.name || 'Empresa',
      role
    });

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    ensureValid(req);
    const { id } = req.params;
    const { name, role } = req.body;

    if (id === req.user.id && role && role !== req.user.role) {
      return res.status(400).json({ message: 'No puedes cambiar tu propio rol' });
    }

    if (role && !userRoles.includes(role)) {
      return res.status(400).json({ message: 'Rol inválido' });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, companyId: req.companyId },
      { name, role },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    await ActivityLog.create({
      userId: req.user.id,
      companyId: req.companyId,
      action: 'UPDATE_USER',
      module: 'admin',
      details: { updatedUserId: user._id, role },
      ipAddress: req.ip
    });

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastLogin: user.lastLogin
    });
  } catch (error) {
    next(error);
  }
};

export const toggleUserActive = async (req, res, next) => {
  try {
    ensureValid(req);
    const { id } = req.params;
    const { isActive } = req.body;

    if (id === req.user.id && isActive === false) {
      return res.status(400).json({ message: 'No puedes desactivar tu propio usuario' });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, companyId: req.companyId },
      { isActive },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    await ActivityLog.create({
      userId: req.user.id,
      companyId: req.companyId,
      action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      module: 'admin',
      details: { userId: user._id },
      ipAddress: req.ip
    });

    res.json({
      id: user._id,
      isActive: user.isActive
    });
  } catch (error) {
    next(error);
  }
};

export const listActivity = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, userId, module, dateFrom, dateTo } = req.query;
    const filter = { companyId: req.companyId };
    if (userId) filter.userId = userId;
    if (module) filter.module = module;
    if (dateFrom || dateTo) {
      filter.timestamp = {};
      if (dateFrom) filter.timestamp.$gte = dayjs(dateFrom).startOf('day').toDate();
      if (dateTo) filter.timestamp.$lte = dayjs(dateTo).endOf('day').toDate();
    }

    const total = await ActivityLog.countDocuments(filter);
    const logs = await ActivityLog.find(filter)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('userId', 'name email');

    res.json({
      total,
      page: Number(page),
      limit: Number(limit),
      results: logs.map((log) => ({
        id: log._id,
        action: log.action,
        module: log.module,
        details: log.details,
        timestamp: log.timestamp,
        user: log.userId ? { id: log.userId._id, name: log.userId.name, email: log.userId.email } : null
      }))
    });
  } catch (error) {
    next(error);
  }
};