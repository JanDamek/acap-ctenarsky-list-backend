const REQUEST_TIMEOUT_MS = 6000;
const OPEN_LIBRARY_URL = "https://openlibrary.org/api/books";
const GOOGLE_BOOKS_URL = "https://www.googleapis.com/books/v1/volumes";
const YEAR_PATTERN = /\b(\d{4})\b/;

const fetchJson = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`Book API responded with HTTP ${response.status}.`);
  return response.json();
};

const toYear = (text) => Number(YEAR_PATTERN.exec(text ?? "")?.[1]) || undefined;
const httpsUrl = (url) => url?.replace(/^http:/, "https:");
const compact = (book) => Object.fromEntries(Object.entries(book).filter(([, v]) => v !== undefined && v !== ""));

const openLibrary = async (isbn) => {
  const data = await fetchJson(`${OPEN_LIBRARY_URL}?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
  const item = data[`ISBN:${isbn}`];
  if (!item) return null;
  const description = typeof item.excerpts?.[0]?.text === "string" ? item.excerpts[0].text : undefined;
  return compact({
    nazev: [item.title, item.subtitle].filter(Boolean).join(": "),
    autor: item.authors?.map((a) => a.name).join(", "),
    rok: toYear(item.publish_date),
    popis: description,
    obalkaUrl: httpsUrl(item.cover?.medium ?? item.cover?.large),
  });
};

const googleBooks = async (isbn) => {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  const data = await fetchJson(`${GOOGLE_BOOKS_URL}?q=isbn:${isbn}${key ? `&key=${key}` : ""}`);
  const info = data.items?.[0]?.volumeInfo;
  if (!info) return null;
  return compact({
    nazev: [info.title, info.subtitle].filter(Boolean).join(": "),
    autor: info.authors?.join(", "),
    rok: toYear(info.publishedDate),
    popis: info.description,
    obalkaUrl: httpsUrl(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
  });
};

const PROVIDERS = [openLibrary, googleBooks];

/**
 * Looks the ISBN up in public book APIs (Open Library, then Google Books).
 * Resolves to book metadata, or null when every provider answered but none knows the ISBN.
 * Rejects when any provider failed and no provider found the book.
 */
async function lookupIsbn(isbn, providers = PROVIDERS) {
  const outcomes = await Promise.allSettled(providers.map((provider) => provider(isbn)));
  const found = outcomes.find((o) => o.status === "fulfilled" && o.value)?.value;
  if (found) return found;
  const failure = outcomes.find((o) => o.status === "rejected");
  if (failure) throw failure.reason;
  return null;
}

module.exports = { lookupIsbn };
