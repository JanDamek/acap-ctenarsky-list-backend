const BOOK_STATES = ["read", "reading", "want_to_read"];
const BOOK_GENRES = [
  "fiction", "fantasy", "scifi", "crime", "thriller", "horror", "romance",
  "historical", "biography", "nonfiction", "children", "poetry", "humor", "other",
];
const ID = { type: "string", required: true, minLength: 1, maxLength: 64 };

const bookFields = {
  isbn: { type: "string", maxLength: 20, isbn: true },
  title: { type: "string", minLength: 1, maxLength: 200 },
  author: { type: "string", minLength: 1, maxLength: 200 },
  year: { type: "integer", min: 0, max: 2100 },
  description: { type: "string", maxLength: 2000 },
  coverUrl: { type: "string", maxLength: 500, pattern: /^https?:\/\/\S+$/ },
  state: { type: "string", enum: BOOK_STATES },
  genre: { type: "string", enum: BOOK_GENRES },
};

const entryFields = {
  date: { type: "string", pattern: /^\d{4}-\d{2}-\d{2}$/, isoDate: true, notFuture: true },
  rating: { type: "integer", min: 1, max: 5 },
  note: { type: "string", maxLength: 2000 },
};

const withRequired = (fields, required, defaults = {}) =>
  Object.fromEntries(
    Object.entries(fields).map(([k, s]) => [k, { ...s, required: required.includes(k), default: defaults[k] }])
  );

const bookCreate = withRequired(bookFields, ["title", "author"], { state: "want_to_read" });
const bookUpdate = { id: ID, ...withRequired(bookFields, [], {}) };
const entryCreate = { bookId: ID, ...withRequired(entryFields, ["rating"]) };
const entryUpdate = { id: ID, ...withRequired(entryFields, []) };
const idOnly = { id: ID };
const isbnLookup = { isbn: { type: "string", required: true, maxLength: 20, isbn: true } };
const bookList = { state: { type: "string", enum: BOOK_STATES }, genre: { type: "string", enum: BOOK_GENRES } };
const entryList = { bookId: ID };

module.exports = { BOOK_STATES, BOOK_GENRES, bookCreate, bookUpdate, entryCreate, entryUpdate, idOnly, isbnLookup, bookList, entryList };
