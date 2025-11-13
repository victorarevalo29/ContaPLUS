import { searchAcrossModules } from '../services/search.service.js';
import { ensureValid } from '../utils/validation.js';

const normalizeModules = (moduleParam, modulesParam) => {
  const collected = [];

  const pushValue = (value) => {
    if (typeof value !== 'string') return;
    const trimmed = value.trim();
    if (!trimmed) return;
    collected.push(trimmed);
  };

  pushValue(moduleParam);

  if (Array.isArray(modulesParam)) {
    modulesParam.forEach((entry) => pushValue(entry));
  } else if (typeof modulesParam === 'string') {
    modulesParam.split(',').forEach((entry) => pushValue(entry));
  }

  return [...new Set(collected)];
};

export const globalSearch = async (req, res, next) => {
  try {
    ensureValid(req);

    const { q = '', module, modules, limit } = req.query;
    const moduleFilters = normalizeModules(module, modules);

    const results = await searchAcrossModules({
      companyId: req.companyId,
      term: q,
      modules: moduleFilters,
      limit
    });

    res.json(results);
  } catch (error) {
    next(error);
  }
};
