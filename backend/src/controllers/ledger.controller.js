import { LedgerPosting } from '../models/ledgerPosting.model.js';

export const ledgerByAccount = async (req, res, next) => {
  try {
    const { accountId, from, to } = req.query;
    const query = { companyId: req.companyId };
    if (accountId) query.accountId = accountId;
    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = new Date(from);
      if (to) query.date.$lte = new Date(to);
    }

    const entries = await LedgerPosting.find(query).sort({ accountId: 1, date: 1, createdAt: 1 });

    const summary = entries.reduce((acc, entry) => {
      acc.debit += entry.debit;
      acc.credit += entry.credit;
      return acc;
    }, { debit: 0, credit: 0 });

    res.json({
      entries: entries.map((entry) => ({
        id: entry._id,
        accountId: entry.accountId,
        journalEntryId: entry.journalEntryId,
        date: entry.date,
        debit: entry.debit,
        credit: entry.credit,
        balanceAfter: entry.balanceAfter
      })),
      total: summary
    });
  } catch (error) {
    next(error);
  }
};
