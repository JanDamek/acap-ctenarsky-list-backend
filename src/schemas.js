const BOOK_STATES = ["precteno", "rozecteno", "chci_precist"];
const ID = { type: "string", required: true, minLength: 1, maxLength: 64 };

const bookFields = {
  isbn: { type: "string", maxLength: 20, isbn: true },
  nazev: { type: "string", minLength: 1, maxLength: 200 },
  autor: { type: "string", minLength: 1, maxLength: 200 },
  rok: { type: "integer", min: 0, max: 2100 },
  popis: { type: "string", maxLength: 2000 },
  obalkaUrl: { type: "string", maxLength: 500, pattern: /^https?:\/\/\S+$/ },
  stav: { type: "string", enum: BOOK_STATES },
};

const entryFields = {
  datum: { type: "string", pattern: /^\d{4}-\d{2}-\d{2}$/, isoDate: true },
  hodnoceni: { type: "integer", min: 1, max: 5 },
  poznamka: { type: "string", maxLength: 2000 },
};

const withRequired = (fields, required, defaults = {}) =>
  Object.fromEntries(
    Object.entries(fields).map(([k, s]) => [k, { ...s, required: required.includes(k), default: defaults[k] }])
  );

const bookCreate = withRequired(bookFields, ["nazev", "autor"], { stav: "chci_precist" });
const bookUpdate = { id: ID, ...withRequired(bookFields, [], {}) };
const entryCreate = { knihaId: ID, ...withRequired(entryFields, ["hodnoceni"]) };
const entryUpdate = { id: ID, ...withRequired(entryFields, []) };
const idOnly = { id: ID };
const isbnLookup = { isbn: { type: "string", required: true, maxLength: 20, isbn: true } };
const bookList = { stav: { type: "string", enum: BOOK_STATES } };
const entryList = { knihaId: ID };

module.exports = { BOOK_STATES, bookCreate, bookUpdate, entryCreate, entryUpdate, idOnly, isbnLookup, bookList, entryList };
