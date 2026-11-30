const express = require("express");
const { JsonDao } = require("./dao/jsonStore");
const { UseCaseError, ERROR_PREFIX } = require("./errors");
const booksAbl = require("./abl/books");
const entriesAbl = require("./abl/entries");

const COMMANDS = {
  book: { create: "post", get: "get", list: "get", lookupIsbn: "get", update: "post", delete: "post" },
  entry: { create: "post", list: "get", update: "post", delete: "post" },
};

function createApp(dataDir, isbnLookup) {
  const bookDao = new JsonDao("books", dataDir);
  const entryDao = new JsonDao("entries", dataDir);
  const abl = { book: booksAbl(bookDao, entryDao, isbnLookup), entry: entriesAbl(bookDao, entryDao) };
  const app = express();
  app.use(express.json());

  for (const [entity, commands] of Object.entries(COMMANDS)) {
    for (const [command, method] of Object.entries(commands)) {
      app[method](`/${entity}/${command}`, async (req, res, next) => {
        try {
          const dtoIn = method === "get" ? req.query : req.body;
          const { dtoOut, warnings } = await abl[entity][command](dtoIn);
          res.json({ ...dtoOut, uuAppErrorMap: Object.fromEntries(warnings.map((w) => [`${ERROR_PREFIX}${entity}/${command}/${w.code}`, { type: "warning", ...w }])) });
        } catch (e) {
          next(Object.assign(e, { command: `${entity}/${command}` }));
        }
      });
    }
  }

  app.use((req, res) => res.status(404).json({ uuAppErrorMap: { [`${ERROR_PREFIX}unknownCommand`]: { type: "error", message: "Unknown command." } } }));
  app.use((err, req, res, next) => {
    if (!(err instanceof UseCaseError)) {
      const code = err.type === "entity.parse.failed" ? "invalidJson" : "unexpectedError";
      const status = code === "invalidJson" ? 400 : 500;
      return res.status(status).json({ uuAppErrorMap: { [`${ERROR_PREFIX}${code}`]: { type: "error", message: err.message } } });
    }
    res.status(err.status).json({ uuAppErrorMap: { [`${ERROR_PREFIX}${err.command}/${err.code}`]: { type: "error", message: err.message, params: err.params } } });
  });
  return app;
}

module.exports = { createApp };
