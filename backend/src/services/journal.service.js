import { LedgerPosting } from '../models/ledgerPosting.model.js';

const round = (value) => Number(Number(value).toFixed(2));

export const isBalanced = (lines) => {
  const totals = lines.reduce((acc, line) => {
    acc.debit += Number(line.debit || 0);
    acc.credit += Number(line.credit || 0);
    return acc;
  }, { debit: 0, credit: 0 });
  return round(totals.debit) === round(totals.credit);
};

export const postJournal = async (journalEntry) => {
  const balanceCache = new Map();
  const postings = [];

  const getLastBalance = async (accountId) => {
    const key = accountId.toString();
    if (balanceCache.has(key)) {
      return balanceCache.get(key);
    }
    const lastPosting = await LedgerPosting.findOne({
      companyId: journalEntry.companyId,
      accountId
    }).sort({ date: -1, createdAt: -1 }).lean();

    const lastBalance = lastPosting?.balanceAfter ?? 0;
    balanceCache.set(key, lastBalance);
    return lastBalance;
  };

  for (const line of journalEntry.lines) {
    const debit = Number(line.debit || 0);
    const credit = Number(line.credit || 0);
    const lastBalance = await getLastBalance(line.accountId);
    const balanceAfter = round(lastBalance + debit - credit);

    const posting = {
      accountId: line.accountId,
      companyId: journalEntry.companyId,
      date: journalEntry.date,
      debit: round(debit),
      credit: round(credit),
      balanceAfter,
      journalEntryId: journalEntry._id
    };

    postings.push(posting);
    balanceCache.set(line.accountId.toString(), balanceAfter);
  }

  await LedgerPosting.deleteMany({ journalEntryId: journalEntry._id, companyId: journalEntry.companyId });

  if (postings.length) {
    await LedgerPosting.insertMany(postings);
  }

  journalEntry.posted = true;
  journalEntry.postedAt = new Date();
  await journalEntry.save();

  return journalEntry;
};
