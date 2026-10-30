const assert = require("assert");
const os = require("os");
const fs = require("fs");
const path = require("path");
const { createApp } = require("./app");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cl-"));
const server = createApp(dir).listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const post = (p, b) => fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(async (r) => [r.status, await r.json()]);
  const get = (p) => fetch(base + p).then(async (r) => [r.status, await r.json()]);
  try {
    let [s, book] = await post("/book/create", { nazev: "Dune", autor: "Herbert", extra: 1 });
    assert.equal(s, 200); assert.equal(book.stav, "chci_precist"); assert.ok(book.uuAppErrorMap["ctenarsky-list/book/create/unsupportedKeys"]);
    [s] = await post("/book/create", { autor: "x" }); assert.equal(s, 400);
    [s] = await post("/entry/create", { knihaId: book.id, hodnoceni: 5 }); assert.equal(s, 200);
    [s] = await post("/entry/create", { knihaId: book.id, hodnoceni: 9 }); assert.equal(s, 400);
    [s] = await post("/entry/create", { knihaId: "nope", hodnoceni: 3 }); assert.equal(s, 404);
    let [, detail] = await get(`/book/get?id=${book.id}`); assert.equal(detail.zapisy.length, 1); assert.equal(detail.prumerneHodnoceni, 5);
    let [, list] = await get("/book/list?stav=precteno"); assert.equal(list.itemList.length, 0);
    [s, list] = await get("/book/list"); assert.equal(list.itemList.length, 1);
    [s, detail] = await post("/book/delete", { id: book.id }); assert.equal(detail.removedEntries, 1);
    [s] = await get(`/book/get?id=${book.id}`); assert.equal(s, 404);
    console.log("smoke OK");
  } catch (e) { console.error(e); process.exitCode = 1; }
  server.close();
});
