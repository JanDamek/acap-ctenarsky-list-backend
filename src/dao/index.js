const { JsonDao } = require("./jsonStore");

const DEFAULT_MONGO_DB = "ctenarsky_list";

const createFsDaos = (dataDir) => ({ bookDao: new JsonDao("books", dataDir), entryDao: new JsonDao("entries", dataDir) });

function createMongoDaos({ MONGODB_URI, MONGODB_DB = DEFAULT_MONGO_DB }) {
  if (!MONGODB_URI) throw new Error("MONGODB_URI is required when STORAGE=mongo.");
  const { MongoClient } = require("mongodb");
  const { MongoDao } = require("./mongoStore");
  const db = new MongoClient(MONGODB_URI).db(MONGODB_DB);
  return { bookDao: new MongoDao(db.collection("books")), entryDao: new MongoDao(db.collection("entries")) };
}

const FACTORIES = { fs: (env) => createFsDaos(env.DATA_DIR), mongo: createMongoDaos };

/** Creates the book and entry DAOs for the storage selected by env.STORAGE ("fs" by default, or "mongo"). */
function createDaos(env = process.env) {
  const storage = env.STORAGE || "fs";
  const factory = FACTORIES[storage];
  if (!factory) throw new Error(`Unknown STORAGE "${storage}", expected one of: ${Object.keys(FACTORIES).join(", ")}.`);
  return factory(env);
}

module.exports = { createDaos, createFsDaos };
