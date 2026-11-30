const { UseCaseError } = require("../errors");
const { validateDtoIn } = require("../validation");
const schemas = require("../schemas");
const { lookupIsbn } = require("../isbnLookup");
const { newestFirst, summarize, groupByBook } = require("./entryStats");

const CLEARABLE_KEYS = ["isbn", "rok", "popis", "obalkaUrl", "zanr"];
const bookNotFound = (id) => new UseCaseError(404, "bookNotFound", "Book does not exist.", { id });

module.exports = (bookDao, entryDao, isbnLookup = lookupIsbn) => ({
  async create(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookCreate);
    return { dtoOut: await bookDao.create(dtoIn), warnings };
  },

  async get(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.idOnly);
    const book = await bookDao.get(dtoIn.id);
    if (!book) throw bookNotFound(dtoIn.id);
    const entries = newestFirst(await entryDao.list({ knihaId: book.id }));
    return { dtoOut: { ...book, zapisy: entries, ...summarize(entries) }, warnings };
  },

  async list(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookList);
    const books = await bookDao.list(dtoIn);
    const entriesByBook = groupByBook(await entryDao.list());
    const itemList = books.map((book) => ({ ...book, ...summarize(entriesByBook.get(book.id) ?? []) }));
    return { dtoOut: { itemList }, warnings };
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

  async update(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.bookUpdate);
    const { id, ...patch } = dtoIn;
    const cleared = CLEARABLE_KEYS.filter((key) => raw[key] === null);
    const updated = await bookDao.update(id, { ...patch, ...Object.fromEntries(cleared.map((key) => [key, undefined])) });
    if (!updated) throw bookNotFound(id);
    return { dtoOut: updated, warnings };
  },

  async delete(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.idOnly);
    if (!(await bookDao.remove(dtoIn.id))) throw bookNotFound(dtoIn.id);
    const removedEntries = await entryDao.removeWhere({ knihaId: dtoIn.id });
    return { dtoOut: { removedEntries }, warnings };
  },
});
