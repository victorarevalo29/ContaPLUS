import { Company } from '../models/company.model.js';
import { ensureValid } from '../utils/validation.js';
import { markOnboardingStep } from '../services/onboarding.service.js';

const mapCompany = (company) => ({
  id: company._id,
  companyName: company.name,
  vatPercentage: company.vatPercentage,
  currency: company.settings?.currency,
  fiscalYearStart: company.settings?.fiscalYearStart,
  email: company.settings?.contactEmail,
  logoUrl: company.logoUrl,
  vatConfigured: typeof company.vatPercentage === 'number',
  language: company.settings?.language || 'es',
  appearance: {
    mode: company.settings?.appearance?.mode || 'dark',
    brightness:
      typeof company.settings?.appearance?.brightness === 'number'
        ? company.settings.appearance.brightness
        : 100
  }
});

export const getCurrentCompany = async (req, res, next) => {
  try {
    const company = await Company.findById(req.companyId);
    if (!company) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }
    res.json(mapCompany(company));
  } catch (error) {
    next(error);
  }
};

export const updateCurrentCompany = async (req, res, next) => {
  try {
    ensureValid(req);
    const {
      companyName,
      vatPercentage,
      currency,
      fiscalYearStart,
      email,
      language,
      appearanceMode,
      appearanceBrightness
    } = req.body;

    const set = {};
    if (companyName) {
      set.name = companyName;
    }
    if (typeof vatPercentage !== 'undefined') {
      set.vatPercentage = vatPercentage;
    }
    if (currency) set['settings.currency'] = currency;
    if (fiscalYearStart) set['settings.fiscalYearStart'] = fiscalYearStart;
    if (typeof email !== 'undefined') set['settings.contactEmail'] = email;
    if (language) set['settings.language'] = language;
    if (appearanceMode) set['settings.appearance.mode'] = appearanceMode;
    if (typeof appearanceBrightness !== 'undefined') {
      set['settings.appearance.brightness'] = appearanceBrightness;
    }

    const company = Object.keys(set).length > 0
      ? await Company.findByIdAndUpdate(req.companyId, { $set: set }, { new: true })
      : await Company.findById(req.companyId);

    if (!company) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    const response = mapCompany(company);

    if (typeof vatPercentage !== 'undefined' && vatPercentage !== null) {
      await markOnboardingStep({ userId: req.user.id, companyId: req.companyId, step: 'vatConfigured' });
    }
    if (typeof email !== 'undefined') {
      // No onboarding step tied to email for now, but keep placeholder for future hooks.
    }

    res.json(response);
  } catch (error) {
    next(error);
  }
};

export const uploadCompanyLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Logo requerido' });
    }

    const { buffer, mimetype, size, originalname } = req.file;
    if (!mimetype?.startsWith('image/')) {
      return res.status(400).json({ message: 'Formato de imagen inválido' });
    }

    if (!buffer || !buffer.length) {
      return res.status(400).json({ message: 'Archivo vacío' });
    }

    const base64 = buffer.toString('base64');
    const dataUri = `data:${mimetype};base64,${base64}`;

    const company = await Company.findByIdAndUpdate(
      req.companyId,
      {
        $set: {
          logoUrl: dataUri,
          'settings.logoMeta': {
            filename: originalname,
            size
          }
        }
      },
      { new: true }
    );

    if (!company) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

  await markOnboardingStep({ userId: req.user.id, companyId: req.companyId, step: 'logoUploaded' });

  res.status(201).json({ logoUrl: company.logoUrl });
  } catch (error) {
    next(error);
  }
};
