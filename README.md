# Reader list - backend

Node.js + Express. Default storage = JSON files in `data/` (as in the lecture samples), optionally MongoDB (`STORAGE=mongo`). Two entities: **Book** 1-N **Entry**. Public API without authentication.

Requires Node.js 22.24 or newer. Start: `npm install && npm start` (port 3000, override with `PORT`). Verification: `npm run smoke`. Demo data (Czech sample books; the web UI is Czech while the API, code and identifiers are English): `BASE_URL=http://localhost:3000 npm run seed` (through the API, idempotent, never overwrites anything).

## DAO methods (`JsonDao`, `MongoDao` - same interface, all methods are async)
| Name | Description |
|---|---|
| create(item) -> item | Stores the item under a new `id` (UUID). |
| get(id) -> item \| null | Returns the item by `id`. |
| list(query) -> item[] | Returns items having all attributes from `query` (empty query = all). |
| update(id, patch) -> item \| null | Merges the patch into the item; a key with value `undefined` removes the attribute. |
| remove(id) -> boolean | Deletes the item. |
| removeWhere(query) -> number | Deletes all matching items (cascade Book -> Entries). |

## Commands
Error prefix: `reader-list/{entity}/{command}/`. The response always contains `uuAppErrorMap`.

| Command | HTTP | URL | dtoIn | Errors |
|---|---|---|---|---|
| book/create | POST | /book/create | title*, author*, isbn (ISBN-10/13, digits and hyphens), year, description, coverUrl, state (default `want_to_read`), genre | invalidDtoIn, W: unsupportedKeys |
| book/get | GET | /book/get?id= | id* | invalidDtoIn, bookNotFound |
| book/list | GET | /book/list?state=&genre= | state (read/reading/want_to_read), genre (see below) | invalidDtoIn |
| book/lookupIsbn | GET | /book/lookupIsbn?isbn= | isbn* (ISBN-10/13) | invalidDtoIn, isbnNotFound, isbnServiceUnavailable |
| book/update | POST | /book/update | id*, other book attributes (`null` for isbn, year, description, coverUrl, genre removes the value) | invalidDtoIn, bookNotFound |
| book/delete | POST | /book/delete | id* (also deletes the entries) | invalidDtoIn, bookNotFound |
| entry/create | POST | /entry/create | bookId*, rating* (1-5), date (existing date YYYY-MM-DD, not in the future, default today), note | invalidDtoIn, bookNotFound |
| entry/list | GET | /entry/list?bookId= | bookId* | invalidDtoIn, bookNotFound |
| entry/update | POST | /entry/update | id*, rating, date (same rules as on create), note | invalidDtoIn, entryNotFound |
| entry/delete | POST | /entry/delete | id* | invalidDtoIn, entryNotFound |

The `genre` attribute is optional, allowed values: `fiction`, `fantasy`, `scifi`, `crime`, `thriller`, `horror`, `romance`, `historical`, `biography`, `nonfiction`, `children`, `poetry`, `humor`, `other`. The `state` and `genre` filters in `book/list` can be combined. Entries (`entries`, `entry/list`) are ordered from the newest date.

`book/get` returns the book with `entries`, `entryCount` and `averageRating`; `book/list` returns `itemList` with `entryCount` and `averageRating`. `book/lookupIsbn` loads metadata in parallel from public book APIs that need no key (obalkyknih.cz for Czech titles, Open Library, Google Books; optionally `GOOGLE_BOOKS_API_KEY`), merges the answers per field (an earlier source wins, the cover and description may come from another source; when the cover is missing, Open Library Covers is tried as well) and returns `isbn`, `title`, `author`, `year`, `description`, `coverUrl` (only the found ones) - nothing is stored. `isbnNotFound` (404) = at least one source answered and does not know the ISBN; `isbnServiceUnavailable` (502) = all sources failed (e.g. exhausted quota 429). `coverUrl` must be an http(s) URL.

## Common command algorithm
1. dtoIn validation: 1.1 `validateDtoIn` against the schema; 1.2 extra keys -> Warning `unsupportedKeys` `{unsupportedKeyList}`; 1.3 errors -> Error `invalidDtoIn` `{invalidTypeKeyMap, invalidValueKeyMap, missingKeyMap}`; 1.4 text values are trimmed; 1.5 missing keys with a default are filled in (entry date = today in Europe/Prague).
2. DAO work (existence of the book/entry -> `bookNotFound` / `entryNotFound`; deleting a book cascades to its entries).
3. Return dtoOut + `uuAppErrorMap`.

## Storage
The storage is selected with the `STORAGE` environment variable:

| STORAGE | Implementation | Configuration |
|---|---|---|
| `fs` (default) | `src/dao/jsonStore.js` - JSON files `data/books.json`, `data/entries.json` | `DATA_DIR` (default `./data`; a persistent volume in Kubernetes) |
| `mongo` | `src/dao/mongoStore.js` - MongoDB, official `mongodb` driver | `MONGODB_URI` (required), `MONGODB_DB` (optional, defaults to the database in the connection string) |

- **The deployed demo runs on MongoDB (`STORAGE=mongo`):** MongoDB is not part of Kubernetes, it is an external database server outside the cluster; the application runs in Kubernetes, where I do not want persistence inside the pod. The connection is passed via `MONGODB_URI`.
- **The JSON file solution is submitted as well:** `src/dao/jsonStore.js` (`STORAGE=fs`, the default without configuration) stays in the repository as a full second variant following the lecture samples; switching is only a change of an environment variable, the ABL and the API do not change.
- **MongoDB DAO:** `MongoDao` implements the same interface as `JsonDao`; verified against MongoDB 8.3 (driver `mongodb` 8.x), all commands of both entities give the same responses as `STORAGE=fs`.
- **Running against MongoDB:** `docker run -d --name mongo -p 27017:27017 mongo:8` and then `STORAGE=mongo MONGODB_URI=mongodb://localhost:27017/reader_list npm start`.
- **DAO abstraction:** the ABL layer (`src/abl/`) never touches the storage directly, it works only through the DAO methods above; the implementation is selected by `createDaos` in `src/dao/index.js`.
- **Images:** covers are not stored as binary data or files on disk, only a link (`coverUrl`, http/https URL) to the image at the provider is stored. The storage stays small and without file management.

## API security (out of the assignment scope)
The assignment requires a public API without registration and permissions, so this demo contains no authentication or authorization. In a real (production) deployment the API would be secured through OAuth 2.0 / OpenID Connect with an external identity provider, for example Keycloak: the client (frontend) obtains an access token (JWT), the backend verifies it on every request (signature, validity, `aud`) and evaluates permissions by roles/scopes, e.g. reading public and writing only for the logged-in owner of the reader list. This layer would be added as Express middleware in front of the ABL without changing the DAO and validation; rate limiting and CORS restricted to known origins would be added as well.
