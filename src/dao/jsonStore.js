const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/** Generic JSON-file DAO: create, get, list, update, remove. One file per collection. */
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

  create(item) {
    const created = { id: crypto.randomUUID(), ...item };
    this._write([...this._read(), created]);
    return created;
  }

  get(id) {
    return this._read().find((i) => i.id === id) || null;
  }

  list(filter = () => true) {
    return this._read().filter(filter);
  }

  update(id, patch) {
    const items = this._read();
    const index = items.findIndex((i) => i.id === id);
    if (index < 0) return null;
    items[index] = { ...items[index], ...patch, id };
    this._write(items);
    return items[index];
  }

  remove(id) {
    const items = this._read();
    const rest = items.filter((i) => i.id !== id);
    this._write(rest);
    return rest.length !== items.length;
  }

  removeWhere(predicate) {
    const items = this._read();
    const rest = items.filter((i) => !predicate(i));
    this._write(rest);
    return items.length - rest.length;
  }
}

module.exports = { JsonDao };
