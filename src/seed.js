/**
 * Adds demo books and entries through the public API (usage: BASE_URL=http://localhost:3000 node src/seed.js).
 * Idempotent: a book is created only when no book with the same title and author exists, and its
 * entries are added only together with a newly created book, so existing user data is never touched.
 */
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

const DEMO_BOOKS = [
  { title: "Pán prstenů: Společenstvo prstenu", author: "J. R. R. Tolkien", year: 1954, genre: "fantasy", state: "read",
    description: "První díl eposu o cestě Froda a jeho společníků, kteří mají zničit Prsten moci.",
    entries: [{ date: "2026-03-14", rating: 5, note: "Skvělé budování světa, jedna z nejlepších knih, co jsem četl." }] },
  { title: "Hobit aneb Cesta tam a zase zpátky", author: "J. R. R. Tolkien", year: 1937, genre: "fantasy", state: "want_to_read",
    description: "Dobrodružství hobita Bilba Pytlíka, který se vydá s trpaslíky získat poklad hlídaný drakem." },
  { title: "Duna", author: "Frank Herbert", year: 1965, genre: "scifi", state: "read",
    description: "Epos o poušti planetě Arrakis, koření melanž a boji o moc.",
    entries: [
      { date: "2026-05-02", rating: 5, note: "Politika, ekologie i náboženství v jednom příběhu." },
      { date: "2026-09-20", rating: 4, note: "Při druhém čtení pomalejší začátek, ale stále výborné." },
    ] },
  { title: "Válka s mloky", author: "Karel Čapek", year: 1936, genre: "scifi", state: "reading",
    description: "Satirický sci-fi román o inteligentních mlocích, kteří se stanou levnou pracovní silou lidstva.",
    entries: [{ date: "2026-11-10", rating: 4, note: "Rozečteno do poloviny, překvapivě aktuální satira." }] },
  { title: "Vražda v Orient expresu", author: "Agatha Christie", year: 1934, genre: "crime", state: "read",
    description: "Hercule Poirot vyšetřuje vraždu v zasněženém vlaku uvízlém na Balkáně.",
    entries: [{ date: "2026-07-08", rating: 5, note: "Zakončení jsem opravdu nečekal." }] },
  { title: "Saturnin", author: "Zdeněk Jirotka", year: 1942, genre: "humor", state: "read",
    description: "Humorný příběh podivuhodného sluhy Saturnina a jeho pána.",
    entries: [{ date: "2026-01-25", rating: 4 }] },
  { title: "Sapiens: Stručné dějiny lidstva", author: "Yuval Noah Harari", year: 2011, genre: "nonfiction", state: "reading",
    description: "Pohled na dějiny lidského druhu od kamenné doby po současnost.",
    entries: [{ date: "2026-10-03", rating: 4, note: "Zajímavé kapitoly o zemědělské revoluci." }] },
  { title: "Malý princ", author: "Antoine de Saint-Exupéry", year: 1943, genre: "children", state: "read",
    description: "Poetický příběh o přátelství a o tom, co je v životě skutečně důležité.",
    entries: [{ date: "2026-02-14", rating: 5, note: "Krátké, ale na každé stránce je co číst." }] },
  { title: "Steve Jobs", author: "Walter Isaacson", year: 2011, genre: "biography", state: "want_to_read",
    description: "Autorizovaná biografie spoluzakladatele Applu." },
  { title: "Pýcha a předsudek", author: "Jane Austenová", year: 1813, genre: "romance", state: "want_to_read",
    description: "Klasický román o Elizabeth Bennetové a panu Darcym." },
];

async function call(method, path, body) {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, method === "GET" ? {} : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${await response.text()}`);
  return response.json();
}

const sameBook = (a, b) => a.title.toLowerCase() === b.title.toLowerCase() && a.author.toLowerCase() === b.author.toLowerCase();

async function seed() {
  const { itemList: existing } = await call("GET", "/book/list");
  for (const { entries = [], ...book } of DEMO_BOOKS) {
    if (existing.some((e) => sameBook(e, book))) { console.log(`skip   ${book.title}`); continue; }
    const created = await call("POST", "/book/create", book);
    for (const entry of entries) await call("POST", "/entry/create", { ...entry, bookId: created.id });
    console.log(`added  ${book.title} (${entries.length} entries)`);
  }
}

seed().catch((error) => { console.error(error); process.exitCode = 1; });
