const { UseCaseError } = require("../errors");
const { validateDtoIn } = require("../validation");
const schemas = require("../schemas");
const { today } = require("../dates");
const { newestFirst } = require("./entryStats");

const entryNotFound = (id) => new UseCaseError(404, "entryNotFound", "Entry does not exist.", { id });
const bookNotFound = (id) => new UseCaseError(404, "bookNotFound", "Book does not exist.", { id });

module.exports = (bookDao, entryDao) => ({
  async create(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.entryCreate);
    if (!(await bookDao.get(dtoIn.knihaId))) throw bookNotFound(dtoIn.knihaId);
    return { dtoOut: await entryDao.create({ datum: today(), ...dtoIn }), warnings };
  },

  async list(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.entryList);
    if (!(await bookDao.get(dtoIn.knihaId))) throw bookNotFound(dtoIn.knihaId);
    return { dtoOut: { itemList: newestFirst(await entryDao.list({ knihaId: dtoIn.knihaId })) }, warnings };
  },

  async update(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.entryUpdate);
    const { id, ...patch } = dtoIn;
    const updated = await entryDao.update(id, patch);
    if (!updated) throw entryNotFound(id);
    return { dtoOut: updated, warnings };
  },

  async delete(raw) {
    const { dtoIn, warnings } = validateDtoIn(raw, schemas.idOnly);
    if (!(await entryDao.remove(dtoIn.id))) throw entryNotFound(dtoIn.id);
    return { dtoOut: {}, warnings };
  },
});
