const assert = require("assert");
const os = require("os");
const fs = require("fs");
const path = require("path");
const { createApp } = require("./app");
const { createFsDaos } = require("./dao");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cl-"));
const server = createApp({ daos: createFsDaos(dir) }).listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const post = (p, b) => fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(async (r) => [r.status, await r.json()]);
  const get = (p) => fetch(base + p).then(async (r) => [r.status, await r.json()]);
  try {
    let detail0, list, detail, entry; let [s, book] = await post("/book/create", { title: "Dune", author: "Herbert", extra: 1 });
    assert.equal(s, 200); assert.equal(book.state, "want_to_read"); assert.ok(book.uuAppErrorMap["reader-list/book/create/unsupportedKeys"]);
    [s] = await post("/book/create", { author: "x" }); assert.equal(s, 400);
    [s] = await post("/book/create", { title: "X", author: "Y", genre: "nope" }); assert.equal(s, 400);
    [s, detail0] = await post("/book/update", { id: book.id, genre: "scifi", description: "Desert" }); assert.equal(s, 200); assert.equal(detail0.genre, "scifi");
    [s, list] = await get("/book/list?genre=scifi"); assert.equal(list.itemList.length, 1);
    [s, list] = await get("/book/list?genre=fantasy"); assert.equal(list.itemList.length, 0);
    [s, detail0] = await post("/book/update", { id: book.id, genre: null }); assert.equal(detail0.genre, undefined);
    [s] = await post("/book/update", { id: "nope", title: "A" }); assert.equal(s, 404);
    [s] = await post("/entry/create", { bookId: book.id, rating: 3, date: "2999-01-01" }); assert.equal(s, 400);
    [s] = await post("/entry/create", { bookId: book.id, rating: 5 }); assert.equal(s, 200);
    [s] = await post("/entry/create", { bookId: book.id, rating: 9 }); assert.equal(s, 400);
    [s] = await post("/entry/create", { bookId: "nope", rating: 3 }); assert.equal(s, 404);
    [, detail] = await get(`/book/get?id=${book.id}`); assert.equal(detail.entries.length, 1); assert.equal(detail.averageRating, 5);
    [, entry] = await post("/entry/create", { bookId: book.id, rating: 4, date: "2020-01-02", note: "a" });
    [s, entry] = await post("/entry/update", { id: entry.id, rating: 2, note: "b" }); assert.equal(s, 200); assert.equal(entry.rating, 2);
    [s] = await post("/entry/update", { id: "nope", rating: 2 }); assert.equal(s, 404);
    [, detail] = await get(`/book/get?id=${book.id}`); assert.equal(detail.entries[0].date >= detail.entries[1].date, true);
    [s] = await post("/entry/delete", { id: entry.id }); assert.equal(s, 200);
    [s] = await post("/entry/delete", { id: entry.id }); assert.equal(s, 404);
    [, detail] = await get(`/book/get?id=${book.id}`); assert.equal(detail.entries.length, 1);
    [, list] = await get("/book/list?state=read"); assert.equal(list.itemList.length, 0);
    [s, list] = await get("/book/list"); assert.equal(list.itemList.length, 1);
    [s, detail] = await post("/book/delete", { id: book.id }); assert.equal(detail.removedEntries, 1);
    [s] = await get(`/book/get?id=${book.id}`); assert.equal(s, 404);
    console.log("smoke OK");
  } catch (e) { console.error(e); process.exitCode = 1; }
  server.close();
});
