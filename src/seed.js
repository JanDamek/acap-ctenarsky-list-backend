/**
 * Adds demo books and entries through the public API (usage: BASE_URL=http://localhost:3000 node src/seed.js).
 * Idempotent: a book is created only when no book with the same title and author exists, and its
 * entries are added only together with a newly created book, so existing user data is never touched.
 */
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

const DEMO_BOOKS = [
  { title: "The Lord of the Rings: The Fellowship of the Ring", author: "J. R. R. Tolkien", year: 1954, genre: "fantasy", state: "read",
    description: "The first volume of the epic about Frodo and his companions, who set out to destroy the Ring of Power.",
    entries: [{ date: "2026-03-14", rating: 5, note: "Great world building, one of the best books I have read." }] },
  { title: "The Hobbit, or There and Back Again", author: "J. R. R. Tolkien", year: 1937, genre: "fantasy", state: "want_to_read",
    description: "The adventure of the hobbit Bilbo Baggins, who sets out with a company of dwarves to win a treasure guarded by a dragon." },
  { title: "Dune", author: "Frank Herbert", year: 1965, genre: "scifi", state: "read",
    description: "An epic about the desert planet Arrakis, the spice melange and the struggle for power.",
    entries: [
      { date: "2026-05-02", rating: 5, note: "Politics, ecology and religion in a single story." },
      { date: "2026-09-20", rating: 4, note: "A slower start on the second read, but still excellent." },
    ] },
  { title: "War with the Newts", author: "Karel Čapek", year: 1936, genre: "scifi", state: "reading",
    description: "A satirical science fiction novel about intelligent newts who become cheap labour for humankind.",
    entries: [{ date: "2026-11-10", rating: 4, note: "Halfway through, surprisingly topical satire." }] },
  { title: "Murder on the Orient Express", author: "Agatha Christie", year: 1934, genre: "crime", state: "read",
    description: "Hercule Poirot investigates a murder on a train stuck in the snow in the Balkans.",
    entries: [{ date: "2026-07-08", rating: 5, note: "I really did not expect the ending." }] },
  { title: "Saturnin", author: "Zdeněk Jirotka", year: 1942, genre: "humor", state: "read",
    description: "A humorous story of the remarkable servant Saturnin and his master.",
    entries: [{ date: "2026-01-25", rating: 4 }] },
  { title: "Sapiens: A Brief History of Humankind", author: "Yuval Noah Harari", year: 2011, genre: "nonfiction", state: "reading",
    description: "A look at the history of the human species from the Stone Age to the present.",
    entries: [{ date: "2026-10-03", rating: 4, note: "Interesting chapters on the agricultural revolution." }] },
  { title: "The Little Prince", author: "Antoine de Saint-Exupéry", year: 1943, genre: "children", state: "read",
    description: "A poetic story about friendship and about what really matters in life.",
    entries: [{ date: "2026-02-14", rating: 5, note: "Short, but every page is worth reading." }] },
  { title: "Steve Jobs", author: "Walter Isaacson", year: 2011, genre: "biography", state: "want_to_read",
    description: "The authorized biography of the co-founder of Apple." },
  { title: "Pride and Prejudice", author: "Jane Austen", year: 1813, genre: "romance", state: "want_to_read",
    description: "A classic novel about Elizabeth Bennet and Mr Darcy." },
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
