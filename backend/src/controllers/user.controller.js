import { User, userRoles } from '../models/user.model.js';
import { hashPassword } from '../utils/password.js';
import { ensureValid } from '../utils/validation.js';

export const listUsers = async (req, res, next) => {
  try {
    ensureValid(req);

    const {
      page = 1,
      pageSize = 10,
      sortBy = 'name',
      direction = 'asc',
      search
    } = req.query;

    const limit = Math.min(Number(pageSize) || 10, 100);
    const currentPage = Math.max(Number(page) || 1, 1);
    const skip = (currentPage - 1) * limit;

    const sortField = ['email', 'role', 'lastLogin', 'createdAt'].includes(sortBy) ? sortBy : 'name';
    const sortDir = direction === 'desc' ? -1 : 1;

    const filters = { companyId: req.companyId };
    if (typeof search === 'string' && search.trim().length > 0) {
      const regex = new RegExp(search.trim(), 'i');
      filters.$or = [{ name: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filters)
        .select('-passwordHash')
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filters)
    ]);

    res.json({
      users: users.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        lastLogin: user.lastLogin
      })),
      total,
      page: currentPage,
      pageSize: limit
    });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    ensureValid(req);

    const { name, email, password, role } = req.body;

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

    const user = await User.create({
      name,
      email,
      passwordHash: await hashPassword(normalizedPassword),
      role,
      companyId: req.companyId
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

    const { userId } = req.params;
    const { name, role, isActive } = req.body;

    const user = await User.findOneAndUpdate(
      { _id: userId, companyId: req.companyId },
      { name, role, isActive },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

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

export const resetPassword = async (req, res, next) => {
  try {
    ensureValid(req);
    const { userId } = req.params;
    const { password } = req.body;

    const user = await User.findOne({ _id: userId, companyId: req.companyId });
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    user.passwordHash = await hashPassword(password);
    await user.save();

    res.json({ message: 'Contraseña actualizada' });
  } catch (error) {
    next(error);
  }
};
