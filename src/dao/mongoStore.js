const crypto = require("crypto");

/**
 * MongoDB implementation of the DAO contract documented in jsonStore.js (same methods, same
 * semantics), selected with STORAGE=mongo.
 *
 * MongoDB is the recommended production storage for this application: documents are JSON-native
 * (no mapping layer), filtering and sorting run on the server (and can use indexes), the schema is
 * flexible (optional book attributes need no migration) and the service can run in several replicas.
 * PostgreSQL would be an equally valid relational choice. The JSON file DAO exists only to follow
 * the course lecture samples.
 *
 * The item id is stored as `_id` (string UUID) and exposed as `id`; `createdAt` keeps the insertion
 * order stable and is not exposed.
 */
class MongoDao {
  /** @param collection a `mongodb` driver Collection */
  constructor(collection) {
    this.collection = collection;
  }

  async create(item) {
    const id = crypto.randomUUID();
    await this.collection.insertOne({ _id: id, createdAt: new Date(), ...item });
    return { id, ...item };
  }

  async get(id) {
    return toItem(await this.collection.findOne({ _id: id }));
  }

  async list(query = {}) {
    return (await this.collection.find(query).sort({ createdAt: 1 }).toArray()).map(toItem);
  }

  async update(id, patch) {
    const entries = Object.entries(patch);
    const $set = Object.fromEntries(entries.filter(([, v]) => v !== undefined));
    const $unset = Object.fromEntries(entries.filter(([, v]) => v === undefined).map(([k]) => [k, ""]));
    const operations = { ...(Object.keys($set).length && { $set }), ...(Object.keys($unset).length && { $unset }) };
    if (!Object.keys(operations).length) return this.get(id);
    return toItem(await this.collection.findOneAndUpdate({ _id: id }, operations, { returnDocument: "after" }));
  }

  async remove(id) {
    return (await this.collection.deleteOne({ _id: id })).deletedCount > 0;
  }

  async removeWhere(query) {
    return (await this.collection.deleteMany(query)).deletedCount;
  }
}

const toItem = (document) => {
  if (!document) return null;
  const { _id, createdAt, ...attributes } = document;
  return { id: _id, ...attributes };
};

module.exports = { MongoDao };
