const averageRating = (entries) => {
  if (!entries.length) return null;
  return Math.round((entries.reduce((sum, e) => sum + e.rating, 0) / entries.length) * 10) / 10;
};

/** Entries ordered by date descending; entries of the same date keep newest-created first. */
const newestFirst = (entries) => [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date));

const summarize = (entries) => ({ entryCount: entries.length, averageRating: averageRating(entries) });

const groupByBook = (entries) =>
  entries.reduce((groups, entry) => groups.set(entry.bookId, [...(groups.get(entry.bookId) ?? []), entry]), new Map());

module.exports = { newestFirst, summarize, groupByBook };
