/**
 * Adds demo books and entries through the public API (usage: BASE_URL=http://localhost:3000 node src/seed.js).
 * Idempotent: a book is created only when no book with the same title and author exists, and its
 * entries are added only together with a newly created book, so existing user data is never touched.
 */
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

const DEMO_BOOKS = [
  { nazev: "Pán prstenů: Společenstvo prstenu", autor: "J. R. R. Tolkien", rok: 1954, zanr: "fantasy", stav: "precteno",
    popis: "První díl eposu o cestě Froda a jeho společníků, kteří mají zničit Prsten moci.",
    zapisy: [{ datum: "2026-03-14", hodnoceni: 5, poznamka: "Skvělé budování světa, jedna z nejlepších knih, co jsem četl." }] },
  { nazev: "Hobit aneb Cesta tam a zase zpátky", autor: "J. R. R. Tolkien", rok: 1937, zanr: "fantasy", stav: "chci_precist",
    popis: "Dobrodružství hobita Bilba Pytlíka, který se vydá s trpaslíky získat poklad hlídaný drakem." },
  { nazev: "Duna", autor: "Frank Herbert", rok: 1965, zanr: "scifi", stav: "precteno",
    popis: "Epos o poušti planetě Arrakis, koření melanž a boji o moc.",
    zapisy: [
      { datum: "2026-05-02", hodnoceni: 5, poznamka: "Politika, ekologie i náboženství v jednom příběhu." },
      { datum: "2026-09-20", hodnoceni: 4, poznamka: "Při druhém čtení pomalejší začátek, ale stále výborné." },
    ] },
  { nazev: "Válka s mloky", autor: "Karel Čapek", rok: 1936, zanr: "scifi", stav: "rozecteno",
    popis: "Satirický sci-fi román o inteligentních mlocích, kteří se stanou levnou pracovní silou lidstva.",
    zapisy: [{ datum: "2026-11-10", hodnoceni: 4, poznamka: "Rozečteno do poloviny, překvapivě aktuální satira." }] },
  { nazev: "Vražda v Orient expresu", autor: "Agatha Christie", rok: 1934, zanr: "detektivka", stav: "precteno",
    popis: "Hercule Poirot vyšetřuje vraždu v zasněženém vlaku uvízlém na Balkáně.",
    zapisy: [{ datum: "2026-07-08", hodnoceni: 5, poznamka: "Zakončení jsem opravdu nečekal." }] },
  { nazev: "Saturnin", autor: "Zdeněk Jirotka", rok: 1942, zanr: "humor", stav: "precteno",
    popis: "Humorný příběh podivuhodného sluhy Saturnina a jeho pána.",
    zapisy: [{ datum: "2026-01-25", hodnoceni: 4 }] },
  { nazev: "Sapiens: Stručné dějiny lidstva", autor: "Yuval Noah Harari", rok: 2011, zanr: "naucna", stav: "rozecteno",
    popis: "Pohled na dějiny lidského druhu od kamenné doby po současnost.",
    zapisy: [{ datum: "2026-10-03", hodnoceni: 4, poznamka: "Zajímavé kapitoly o zemědělské revoluci." }] },
  { nazev: "Malý princ", autor: "Antoine de Saint-Exupéry", rok: 1943, zanr: "pro_deti", stav: "precteno",
    popis: "Poetický příběh o přátelství a o tom, co je v životě skutečně důležité.",
    zapisy: [{ datum: "2026-02-14", hodnoceni: 5, poznamka: "Krátké, ale na každé stránce je co číst." }] },
  { nazev: "Steve Jobs", autor: "Walter Isaacson", rok: 2011, zanr: "biografie", stav: "chci_precist",
    popis: "Autorizovaná biografie spoluzakladatele Applu." },
  { nazev: "Pýcha a předsudek", autor: "Jane Austenová", rok: 1813, zanr: "romance", stav: "chci_precist",
    popis: "Klasický román o Elizabeth Bennetové a panu Darcym." },
];

async function call(method, path, body) {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, method === "GET" ? {} : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${await response.text()}`);
  return response.json();
}

const sameBook = (a, b) => a.nazev.toLowerCase() === b.nazev.toLowerCase() && a.autor.toLowerCase() === b.autor.toLowerCase();

async function seed() {
  const { itemList: existing } = await call("GET", "/book/list");
  for (const { zapisy = [], ...book } of DEMO_BOOKS) {
    if (existing.some((e) => sameBook(e, book))) { console.log(`skip   ${book.nazev}`); continue; }
    const created = await call("POST", "/book/create", book);
    for (const entry of zapisy) await call("POST", "/entry/create", { ...entry, knihaId: created.id });
    console.log(`added  ${book.nazev} (${zapisy.length} entries)`);
  }
}

seed().catch((error) => { console.error(error); process.exitCode = 1; });
