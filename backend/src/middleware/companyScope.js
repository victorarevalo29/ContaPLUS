export const withCompanyScope = (req, res, next) => {
  if (!req.companyId) {
    return res.status(500).json({ message: 'Empresa no detectada en la sesión' });
  }
  res.locals.companyId = req.companyId;
  next();
};

export const applyCompanyFilter = (modelQuery, companyId) => {
  if (typeof modelQuery?.setOptions === 'function') {
    modelQuery.setOptions({ $locals: { companyId } });
  }
  return modelQuery;
};
