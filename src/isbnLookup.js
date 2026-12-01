const REQUEST_TIMEOUT_MS = 6000;
const MAX_DESCRIPTION_LENGTH = 2000;
const OPEN_LIBRARY_URL = "https://openlibrary.org/api/books";
const OPEN_LIBRARY_COVER_URL = "https://covers.openlibrary.org/b/isbn";
const GOOGLE_BOOKS_URL = "https://www.googleapis.com/books/v1/volumes";
const OBALKY_KNIH_VIEW_URL = "https://www.obalkyknih.cz/view";
const OBALKY_KNIH_COVER_URL = "https://www.obalkyknih.cz/file/cover";
const YEAR_PATTERN = /\b(\d{4})\b/;
const HTML_ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

const fetchWithTimeout = async (url, options = {}) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), ...options });
  if (!response.ok) throw new Error(`${new URL(url).hostname} responded with HTTP ${response.status}.`);
  return response;
};
const fetchJson = async (url) => (await fetchWithTimeout(url, { headers: { accept: "application/json" } })).json();
const fetchText = async (url) => (await fetchWithTimeout(url, { headers: { accept: "text/html" } })).text();

const toYear = (text) => Number(YEAR_PATTERN.exec(text ?? "")?.[1]) || undefined;
const httpsUrl = (url) => url?.replace(/^http:/, "https:");
const compact = (book) => Object.fromEntries(Object.entries(book).filter(([, v]) => v !== undefined && v !== ""));
const decodeHtml = (text) => text.replace(/&(?:amp|lt|gt|quot|nbsp|#39);/g, (entity) => HTML_ENTITIES[entity]).replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
const plainText = (html) => decodeHtml(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

const openLibrary = async (isbn) => {
  const data = await fetchJson(`${OPEN_LIBRARY_URL}?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
  const item = data[`ISBN:${isbn}`];
  if (!item) return null;
  const description = typeof item.excerpts?.[0]?.text === "string" ? item.excerpts[0].text : undefined;
  return compact({
    title: [item.title, item.subtitle].filter(Boolean).join(": "),
    author: item.authors?.map((a) => a.name).join(", "),
    year: toYear(item.publish_date),
    description,
    coverUrl: httpsUrl(item.cover?.medium ?? item.cover?.large),
  });
};

const googleBooks = async (isbn) => {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  const data = await fetchJson(`${GOOGLE_BOOKS_URL}?q=isbn:${isbn}${key ? `&key=${key}` : ""}`);
  const info = data.items?.[0]?.volumeInfo;
  if (!info) return null;
  return compact({
    title: [info.title, info.subtitle].filter(Boolean).join(": "),
    author: info.authors?.join(", "),
    year: toYear(info.publishedDate),
    description: info.description,
    coverUrl: httpsUrl(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
  });
};

const firstGroup = (html, pattern) => pattern.exec(html)?.[1];

/** Czech union catalogue of covers and annotations (obalkyknih.cz); covers most Czech ISBNs. The page is parsed by its own Czech markup (labels Autor, Rok, Anotace), which is the third-party site's wording. */
const obalkyKnih = async (isbn) => {
  const html = await fetchText(`${OBALKY_KNIH_VIEW_URL}?isbn=${isbn}`);
  const title = firstGroup(html, /<h1>([^<]+)<\/h1>/);
  if (!title) return null;
  const coverId = firstGroup(html, /file\/cover\/(\d+)\/medium/);
  const annotation = firstGroup(html, /<h3[^>]*>Anotace<\/h3>[\s\S]*?<p>([\s\S]*?)<\/p>/);
  return compact({
    title: plainText(title),
    author: plainText(firstGroup(html, /<b>Autor: <\/b>([^<]*)/) ?? ""),
    year: toYear(firstGroup(html, /<b>Rok: <\/b>([^<]*)/)),
    description: annotation && plainText(annotation).slice(0, MAX_DESCRIPTION_LENGTH),
    coverUrl: coverId && `${OBALKY_KNIH_COVER_URL}/${coverId}/medium`,
  });
};

const openLibraryCover = async (isbn) => {
  const url = `${OPEN_LIBRARY_COVER_URL}/${isbn}-M.jpg?default=false`;
  return fetchWithTimeout(url, { method: "HEAD" }).then(() => ({ coverUrl: url }), () => null);
};

const PROVIDERS = [obalkyKnih, openLibrary, googleBooks];
const COVER_FALLBACKS = [openLibraryCover];

const mergeFound = (results) => results.reduce((merged, result) => ({ ...result, ...merged }), {});

/**
 * Looks the ISBN up in several public book APIs (obalkyknih.cz, Open Library, Google Books) in parallel
 * and merges their answers; earlier providers win per field, so a cover or description can come from another provider.
 * Resolves to book metadata, or null when at least one provider answered but none knows the ISBN.
 * Rejects only when every provider failed (network error, quota, ...).
 */
async function lookupIsbn(isbn, providers = PROVIDERS, coverFallbacks = COVER_FALLBACKS) {
  const outcomes = await Promise.allSettled(providers.map((provider) => provider(isbn)));
  const found = outcomes.filter((o) => o.status === "fulfilled" && o.value).map((o) => o.value);
  if (!found.length) {
    const failures = outcomes.filter((o) => o.status === "rejected");
    if (failures.length === outcomes.length) throw failures[0].reason;
    return null;
  }
  const merged = mergeFound(found);
  if (merged.coverUrl) return merged;
  const covers = (await Promise.all(coverFallbacks.map((fallback) => fallback(isbn)))).filter(Boolean);
  return mergeFound([merged, ...covers]);
}

module.exports = { lookupIsbn };
