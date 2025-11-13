import { JournalEntry } from '../models/journalEntry.model.js';
import { Company } from '../models/company.model.js';
import { isBalanced, postJournal } from '../services/journal.service.js';
import {
  normalisePurchaseLines,
  normaliseSaleLines,
  previewPurchaseJournal,
  previewSaleJournal
} from '../services/accounting.service.js';
import { ensureValid } from '../utils/validation.js';
import { markOnboardingStep } from '../services/onboarding.service.js';

export const listJournalEntries = async (req, res, next) => {
  try {
    const {
      page,
      pageSize,
      sortBy,
      direction,
      posted,
      from,
      to,
      search
    } = req.query;

    const parsedPageSize = Number.isFinite(Number(pageSize)) ? Number(pageSize) : undefined;
    const limit = Math.min(parsedPageSize || 25, 100);
    const parsedPage = Number.isFinite(Number(page)) ? Number(page) : undefined;
    const currentPage = Math.max(parsedPage || 1, 1);
    const skip = (currentPage - 1) * limit;

    const normalizedSortBy = typeof sortBy === 'string' ? sortBy : 'date';
    const sortField = normalizedSortBy === 'createdAt' ? 'createdAt' : 'date';
    const sortDirection = direction === 'asc' ? 1 : -1;

    const filters = { companyId: req.companyId };
    if (typeof posted === 'string') {
      filters.posted = posted === 'true';
    } else if (typeof posted === 'boolean') {
      filters.posted = posted;
    }
    const fromDate = typeof from === 'string' ? new Date(from) : null;
    const toDate = typeof to === 'string' ? new Date(to) : null;

    if ((fromDate && !Number.isNaN(fromDate.valueOf())) || (toDate && !Number.isNaN(toDate.valueOf()))) {
      filters.date = {};
      if (fromDate && !Number.isNaN(fromDate.valueOf())) {
        filters.date.$gte = fromDate;
      }
      if (toDate && !Number.isNaN(toDate.valueOf())) {
        filters.date.$lte = toDate;
      }
    }
    if (typeof search === 'string' && search.trim()) {
      filters.description = new RegExp(search.trim(), 'i');
    }

    const [entries, total] = await Promise.all([
      JournalEntry.find(filters)
        .sort({ [sortField]: sortDirection, _id: sortDirection })
        .skip(skip)
        .limit(limit)
        .lean(),
      JournalEntry.countDocuments(filters)
    ]);

    const formatted = entries.map((entry) => ({
      id: entry._id,
      date: entry.date,
      description: entry.description,
      lines: entry.lines,
      total: entry.lines.reduce((sum, line) => sum + Number(line.debit || 0), 0),
      createdBy: entry.createdBy,
      posted: entry.posted,
      postedAt: entry.postedAt
    }));

    res.json({
      entries: formatted,
      total,
      page: currentPage,
      pageSize: limit
    });
  } catch (error) {
    next(error);
  }
};

export const createJournalEntry = async (req, res, next) => {
  try {
    ensureValid(req);

    const payload = {
      ...req.body,
      companyId: req.companyId,
      createdBy: req.user.id,
      posted: false,
      postedAt: null
    };

    if (!isBalanced(payload.lines)) {
      return res.status(400).json({ message: 'El asiento no está cuadrado' });
    }

    const entry = await JournalEntry.create(payload);
    res.status(201).json({
      id: entry._id,
      posted: entry.posted,
      date: entry.date
    });
  } catch (error) {
    next(error);
  }
};

export const updateJournalEntry = async (req, res, next) => {
  try {
    ensureValid(req);
    const { journalId } = req.params;
    const payload = { ...req.body };
    delete payload.companyId;
    delete payload.createdBy;
    delete payload.posted;
    delete payload.postedAt;

    if (payload.lines && !isBalanced(payload.lines)) {
      return res.status(400).json({ message: 'El asiento no está cuadrado' });
    }

    const entry = await JournalEntry.findOneAndUpdate(
      { _id: journalId, companyId: req.companyId, posted: false },
      payload,
      { new: true }
    );

    if (!entry) {
      return res.status(404).json({ message: 'Asiento no encontrado o ya contabilizado' });
    }

    res.json({
      id: entry._id,
      posted: entry.posted,
      date: entry.date
    });
  } catch (error) {
    next(error);
  }
};

export const postJournalEntry = async (req, res, next) => {
  try {
    const { journalId } = req.params;
    const entry = await JournalEntry.findOne({ _id: journalId, companyId: req.companyId });
    if (!entry) {
      return res.status(404).json({ message: 'Asiento no encontrado' });
    }
    if (entry.posted) {
      return res.status(400).json({ message: 'El asiento ya está publicado' });
    }
    if (!isBalanced(entry.lines)) {
      return res.status(400).json({ message: 'El asiento no está cuadrado' });
    }
    await postJournal(entry);
    await markOnboardingStep({ userId: req.user.id, companyId: req.companyId, step: 'journalPosted' });
    res.json({ message: 'Asiento contabilizado', id: entry._id });
  } catch (error) {
    next(error);
  }
};

export const previewJournal = async (req, res, next) => {
  try {
    ensureValid(req);
    const { type, data } = req.body;

    const company = await Company.findById(req.companyId).lean();
    if (!company) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    const payload = data || {};
    const response = {
      type,
      currency: payload.currency || 'PEN'
    };

    if (type === 'purchase') {
      const { lines, totals } = normalisePurchaseLines(payload.lines, company.vatPercentage);
      const preview = await previewPurchaseJournal({
        purchase: {
          invoiceNumber: payload.invoiceNumber || 'PREVIEW',
          subtotal: totals.subtotal,
          vatAmount: totals.vatAmount,
          total: totals.total
        },
        companyId: req.companyId
      });

      response.lines = lines;
      response.amounts = totals;
      response.journal = preview;
    } else if (type === 'sale') {
      const { lines, totals } = normaliseSaleLines(payload.lines, company.vatPercentage);
      const preview = await previewSaleJournal({
        sale: {
          documentNumber: payload.documentNumber || 'PREVIEW',
          subtotal: totals.subtotal,
          vatAmount: totals.vatAmount,
          total: totals.total
        },
        companyId: req.companyId
      });

      response.lines = lines;
      response.amounts = totals;
      response.journal = preview;
    } else {
      return res.status(400).json({ message: 'Tipo de asiento no soportado' });
    }

    res.json(response);
  } catch (error) {
    next(error);
  }
};

export const deleteJournalEntry = async (req, res, next) => {
  try {
    const { journalId } = req.params;
    const entry = await JournalEntry.findOneAndDelete({
      _id: journalId,
      companyId: req.companyId,
      posted: false
    });
    if (!entry) {
      return res.status(404).json({ message: 'Asiento no encontrado o ya contabilizado' });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
