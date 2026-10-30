const { UseCaseError } = require("../errors");
const { validateDtoIn } = require("../validation");
const schemas = require("../schemas");

const bookNotFound = (id) => new UseCaseError(404, "bookNotFound", "Book does not exist.", { id });

function averageRating(entries) {
  if (!entries.length) return null;
  return Math.round((entries.reduce((s, e) => s + e.hodnoceni, 0) / entries.length) * 10) / 10;
}

module.exports = (bookDao, entryDao) => ({
  create(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookCreate);
    return { dtoOut: bookDao.create(dtoIn), warnings };
  },

  get(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.idOnly);
    const book = bookDao.get(dtoIn.id);
    if (!book) throw bookNotFound(dtoIn.id);
    const entries = entryDao.list((e) => e.knihaId === book.id);
    return { dtoOut: { ...book, zapisy: entries, prumerneHodnoceni: averageRating(entries) }, warnings };
  },

  list(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookList);
    const items = bookDao.list((b) => !dtoIn.stav || b.stav === dtoIn.stav).map((b) => ({
      ...b,
      prumerneHodnoceni: averageRating(entryDao.list((e) => e.knihaId === b.id)),
    }));
    return { dtoOut: { itemList: items }, warnings };
  },

  update(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookUpdate);
    const { id, ...patch } = dtoIn;
    const updated = bookDao.update(id, patch);
    if (!updated) throw bookNotFound(id);
    return { dtoOut: updated, warnings };
  },

  delete(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.idOnly);
    if (!bookDao.remove(dtoIn.id)) throw bookNotFound(dtoIn.id);
    const removedEntries = entryDao.removeWhere((e) => e.knihaId === dtoIn.id);
    return { dtoOut: { removedEntries }, warnings };
  },
});
