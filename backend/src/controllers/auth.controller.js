import { Company } from '../models/company.model.js';
import { User } from '../models/user.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import { bootstrapCompany } from '../services/bootstrap.service.js';
import { env } from '../config/env.js';
import { ensureValid } from '../utils/validation.js';

const buildAuthResponse = (user, token, company) => ({
  token,
  user,
  company
});

export const listCompaniesForLogin = async (req, res, next) => {
  try {
    ensureValid(req);

    const { email } = req.body;
    const users = await User.find({ email }).populate('companyId', 'name vatPercentage logoUrl settings');

    if (!users.length) {
      return res.json({ companies: [] });
    }

    const companiesMap = new Map();

    users.forEach((user) => {
      if (!user.companyId) return;
      const key = user.companyId._id.toString();
      if (!companiesMap.has(key)) {
        companiesMap.set(key, {
          id: user.companyId._id,
          name: user.companyId.name,
          vatPercentage: user.companyId.vatPercentage,
          logoUrl: user.companyId.logoUrl,
          settings: user.companyId.settings
        });
      }
    });

    res.json({ companies: Array.from(companiesMap.values()) });
  } catch (error) {
    next(error);
  }
};

export const register = async (req, res, next) => {
  try {
    ensureValid(req);

    const { name, email, password, companyName } = req.body;

    const company = await Company.create({
      name: companyName,
      vatPercentage: env.defaultVatPercentage
    });

    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash: hashedPassword,
      role: 'Administrador',
      companyId: company._id
    });

    await bootstrapCompany(company._id);

    const tokenPayload = {
      userId: user._id.toString(),
      companyId: company._id.toString(),
      role: user.role,
      name: user.name
    };

    const token = signToken(tokenPayload);

    await ActivityLog.create({
      userId: user._id,
      companyId: company._id,
      action: 'REGISTER',
      module: 'auth',
      details: {
        email,
        companyName
      }
    });

    res.status(201).json(buildAuthResponse({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }, token, {
      id: company._id,
      name: company.name,
      vatPercentage: company.vatPercentage,
      logoUrl: company.logoUrl,
      settings: company.settings
    }));
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    ensureValid(req);

    const { email, password, companyId } = req.body;
    let user;

    if (companyId) {
      user = await User.findOne({ email, companyId }).populate('companyId');
    } else {
      const users = await User.find({ email }).select('_id companyId');
      if (users.length === 0) {
        return res.status(401).json({ message: 'Credenciales inválidas' });
      }
      if (users.length > 1) {
        return res.status(400).json({ message: 'Empresa requerida para ingresar' });
      }
      user = await User.findById(users[0]._id).populate('companyId');
    }

    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Usuario inactivo' });
    }

    const passwordMatches = await comparePassword(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    user.lastLogin = new Date();
    await user.save();

    const tokenPayload = {
      userId: user._id.toString(),
      companyId: user.companyId._id.toString(),
      role: user.role,
      name: user.name
    };

    const token = signToken(tokenPayload);

    await ActivityLog.create({
      userId: user._id,
      companyId: user.companyId._id,
      action: 'LOGIN',
      module: 'auth',
      details: {
        email,
        companyId: user.companyId._id.toString()
      }
    });

    res.json(buildAuthResponse({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }, token, {
      id: user.companyId._id,
      name: user.companyId.name,
      vatPercentage: user.companyId.vatPercentage,
      logoUrl: user.companyId.logoUrl,
      settings: user.companyId.settings
    }));
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const company = await Company.findById(req.companyId);
    res.json({
      user: {
        id: req.user.id || req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
      },
      company: company ? {
        id: company._id,
        name: company.name,
        vatPercentage: company.vatPercentage,
        logoUrl: company.logoUrl,
        settings: company.settings
      } : null
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    ensureValid(req);

    const { name, currentPassword, newPassword } = req.body;
    const user = await User.findOne({ _id: req.user.id, companyId: req.companyId });

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    if (newPassword) {
      const matches = await comparePassword(currentPassword, user.passwordHash);
      if (!matches) {
        return res.status(401).json({ message: 'La contraseña actual no coincide' });
      }
      user.passwordHash = await hashPassword(newPassword);
    }

    if (name) {
      user.name = name.trim();
    }

    await user.save();

    const tokenPayload = {
      userId: user._id.toString(),
      companyId: req.companyId,
      role: user.role,
      name: user.name
    };

    const token = signToken(tokenPayload);

    await ActivityLog.create({
      userId: user._id,
      companyId: req.companyId,
      action: 'UPDATE_PROFILE',
      module: 'auth',
      details: { nameChanged: Boolean(name), passwordChanged: Boolean(newPassword) },
      ipAddress: req.ip
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};
