const { UseCaseError } = require("../errors");
const { validateDtoIn } = require("../validation");
const schemas = require("../schemas");
const { lookupIsbn } = require("../isbnLookup");

const CLEARABLE_KEYS = ["isbn", "rok", "popis", "obalkaUrl"];
const bookNotFound = (id) => new UseCaseError(404, "bookNotFound", "Book does not exist.", { id });

function averageRating(entries) {
  if (!entries.length) return null;
  return Math.round((entries.reduce((s, e) => s + e.hodnoceni, 0) / entries.length) * 10) / 10;
}

module.exports = (bookDao, entryDao, isbnLookup = lookupIsbn) => ({
  create(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookCreate);
    return { dtoOut: bookDao.create(dtoIn), warnings };
  },

  get(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.idOnly);
    const book = bookDao.get(dtoIn.id);
    if (!book) throw bookNotFound(dtoIn.id);
    const entries = entryDao.list((e) => e.knihaId === book.id);
    return { dtoOut: { ...book, zapisy: entries, pocetZapisu: entries.length, prumerneHodnoceni: averageRating(entries) }, warnings };
  },

  list(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookList);
    const items = bookDao.list((b) => !dtoIn.stav || b.stav === dtoIn.stav).map((b) => {
      const entries = entryDao.list((e) => e.knihaId === b.id);
      return { ...b, pocetZapisu: entries.length, prumerneHodnoceni: averageRating(entries) };
    });
    return { dtoOut: { itemList: items }, warnings };
  },

  async lookupIsbn(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.isbnLookup);
    const isbn = dtoIn.isbn.replaceAll("-", "");
    const metadata = await isbnLookup(isbn).catch((cause) => {
      throw new UseCaseError(502, "isbnServiceUnavailable", "Book API is not available.", { cause: cause.message });
    });
    if (!metadata) throw new UseCaseError(404, "isbnNotFound", "No book found for the ISBN.", { isbn: dtoIn.isbn });
    return { dtoOut: { isbn: dtoIn.isbn, ...metadata }, warnings };
  },

  update(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookUpdate);
    const { id, ...patch } = dtoIn;
    const cleared = CLEARABLE_KEYS.filter((key) => raw[key] === null);
    const updated = bookDao.update(id, { ...patch, ...Object.fromEntries(cleared.map((key) => [key, undefined])) });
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
