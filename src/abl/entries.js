const { UseCaseError } = require("../errors");
const { validateDtoIn } = require("../validation");
const schemas = require("../schemas");

const entryNotFound = (id) => new UseCaseError(404, "entryNotFound", "Entry does not exist.", { id });
const TIME_ZONE = "Europe/Prague";
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });

module.exports = (bookDao, entryDao) => ({
  create(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.entryCreate);
    if (!bookDao.get(dtoIn.knihaId)) {
      throw new UseCaseError(404, "bookNotFound", "Book does not exist.", { id: dtoIn.knihaId });
    }
    return { dtoOut: entryDao.create({ datum: today(), ...dtoIn }), warnings };
  },

  list(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.entryList);
    if (!bookDao.get(dtoIn.knihaId)) {
      throw new UseCaseError(404, "bookNotFound", "Book does not exist.", { id: dtoIn.knihaId });
    }
    return { dtoOut: { itemList: entryDao.list((e) => e.knihaId === dtoIn.knihaId) }, warnings };
  },

  update(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.entryUpdate);
    const { id, ...patch } = dtoIn;
    const updated = entryDao.update(id, patch);
    if (!updated) throw entryNotFound(id);
    return { dtoOut: updated, warnings };
  },

  delete(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.idOnly);
    if (!entryDao.remove(dtoIn.id)) throw entryNotFound(dtoIn.id);
    return { dtoOut: {}, warnings };
  },
});
