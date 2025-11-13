import { Supplier } from '../models/supplier.model.js';
import { ensureValid } from '../utils/validation.js';

const mapSupplier = (supplier) => ({
  id: supplier._id,
  name: supplier.name,
  taxId: supplier.taxId,
  contactEmail: supplier.contactEmail,
  phone: supplier.phone,
  balance: supplier.balance
});

export const listSuppliers = async (req, res, next) => {
  try {
    const suppliers = await Supplier.find({ companyId: req.companyId }).sort({ name: 1 });
    res.json(suppliers.map(mapSupplier));
  } catch (error) {
    next(error);
  }
};

export const getSupplier = async (req, res, next) => {
  try {
    ensureValid(req);
    const { supplierId } = req.params;
    const supplier = await Supplier.findOne({ _id: supplierId, companyId: req.companyId });
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }
    res.json(mapSupplier(supplier));
  } catch (error) {
    next(error);
  }
};

export const createSupplier = async (req, res, next) => {
  try {
    ensureValid(req);
    const supplier = await Supplier.create({ ...req.body, companyId: req.companyId });
    res.status(201).json({ id: supplier._id });
  } catch (error) {
    next(error);
  }
};

export const updateSupplier = async (req, res, next) => {
  try {
    ensureValid(req);
    const { supplierId } = req.params;
    const update = { ...req.body };
    delete update.companyId;
    const supplier = await Supplier.findOneAndUpdate(
      { _id: supplierId, companyId: req.companyId },
      update,
      { new: true }
    );
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }
    res.json(mapSupplier(supplier));
  } catch (error) {
    next(error);
  }
};

export const deleteSupplier = async (req, res, next) => {
  try {
    ensureValid(req);
    const { supplierId } = req.params;
    const supplier = await Supplier.findOne({ _id: supplierId, companyId: req.companyId });
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }
    if (supplier.balance > 0) {
      return res.status(409).json({ message: 'No se puede eliminar un proveedor con saldo pendiente' });
    }
    await Supplier.deleteOne({ _id: supplierId, companyId: req.companyId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
