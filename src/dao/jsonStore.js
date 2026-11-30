const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/**
 * DAO contract shared by all storage implementations (all methods are async):
 *   create(item) -> item            stores the item under a new string id
 *   get(id) -> item | null
 *   list(query = {}) -> item[]      query = plain object of equality conditions, empty matches all
 *   update(id, patch) -> item|null  merges patch; a key with value undefined removes the attribute
 *   remove(id) -> boolean
 *   removeWhere(query) -> number    removes all matching items, returns their count
 *
 * File-system (JSON) implementation: one JSON file per collection.
 *
 * NOTE: JSON files are used only because the course lecture samples do the same (a simple,
 * dependency-free storage that is easy to inspect). This is NOT a production design: every call
 * reads and rewrites the whole file, there is no indexing, filtering is done in application memory
 * and concurrent writers or multiple replicas are not safe. A production deployment should use
 * MongoDB (JSON-native documents, server-side filtering and search, flexible schema; see
 * mongoStore.js, selected with STORAGE=mongo) or PostgreSQL.
 */
class JsonDao {
  constructor(name, dataDir = path.join(__dirname, "..", "..", "data")) {
    this.file = path.join(dataDir, `${name}.json`);
    fs.mkdirSync(dataDir, { recursive: true });
  }

  _read() {
    if (!fs.existsSync(this.file)) return [];
    return JSON.parse(fs.readFileSync(this.file, "utf8"));
  }

  _write(items) {
    fs.writeFileSync(this.file, JSON.stringify(items, null, 2));
  }

  async create(item) {
    const created = { id: crypto.randomUUID(), ...item };
    this._write([...this._read(), created]);
    return created;
  }

  async get(id) {
    return this._read().find((i) => i.id === id) || null;
  }

  async list(query = {}) {
    return this._read().filter(matches(query));
  }

  async update(id, patch) {
    const items = this._read();
    const index = items.findIndex((i) => i.id === id);
    if (index < 0) return null;
    items[index] = { ...items[index], ...patch, id };
    this._write(items);
    return JSON.parse(JSON.stringify(items[index]));
  }

  async remove(id) {
    const items = this._read();
    const rest = items.filter((i) => i.id !== id);
    this._write(rest);
    return rest.length !== items.length;
  }

  async removeWhere(query) {
    const items = this._read();
    const rest = items.filter((i) => !matches(query)(i));
    this._write(rest);
    return items.length - rest.length;
  }
}

const matches = (query) => (item) => Object.entries(query).every(([key, value]) => item[key] === value);

module.exports = { JsonDao };
