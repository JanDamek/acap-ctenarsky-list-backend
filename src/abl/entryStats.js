const averageRating = (entries) => {
  if (!entries.length) return null;
  return Math.round((entries.reduce((sum, e) => sum + e.hodnoceni, 0) / entries.length) * 10) / 10;
};

/** Entries ordered by date descending; entries of the same date keep newest-created first. */
const newestFirst = (entries) => [...entries].reverse().sort((a, b) => b.datum.localeCompare(a.datum));

const summarize = (entries) => ({ pocetZapisu: entries.length, prumerneHodnoceni: averageRating(entries) });

const groupByBook = (entries) =>
  entries.reduce((groups, entry) => groups.set(entry.knihaId, [...(groups.get(entry.knihaId) ?? []), entry]), new Map());

module.exports = { newestFirst, summarize, groupByBook };
