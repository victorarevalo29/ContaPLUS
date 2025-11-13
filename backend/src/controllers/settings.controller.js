import { Company } from '../models/company.model.js';
import { ensureValid } from '../utils/validation.js';

export const updateVatPercentage = async (req, res, next) => {
  try {
    ensureValid(req);
    const { vatPercentage } = req.body;
    const company = await Company.findByIdAndUpdate(
      req.companyId,
      { vatPercentage },
      { new: true }
    );
    res.json({ vatPercentage: company.vatPercentage });
  } catch (error) {
    next(error);
  }
};
