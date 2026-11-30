# Čtenářský list – backend (ACAP Úkol 3)

Node.js + Express, úložiště = JSON soubory v `data/` (simulace DB dle konzultace Realizace). Dvě entity: **Kniha** 1–N **Zápis**. Veřejné API bez přihlášení.

Start: `npm install && npm start` (port 3000, `PORT` přepíše). Ověření: `npm run smoke`.

## Checklist zadání (Úkol 3, 10 b, termín 13. 12. 2026 23:59)
- [x] Právě dvě propojené entity z Business Modelu (Kniha, Zápis) – `src/schemas.js`
- [x] Bez registrace / oprávnění
- [x] Node.js + Express (rozhodnutí Jana 30. 10. 2026)
- [x] CRUD obou entit – `src/abl/`
- [x] Validace dtoIn: warning `unsupportedKeys`, error `invalidDtoIn`, defaulty – `src/validation.js`
- [x] DAO vrstva nad JSON soubory – `src/dao/jsonStore.js`
- [x] Diagram schémat (Kniha 1:N Zápis) na stránce kroku
- [x] Popis schémat, DAO metod a příkazů na stránce kroku
- [ ] Repozitář v GitHub Classroom + odkaz na ZAČÁTEK úkolu (Jan)
- [ ] Odeslat řešení (výhradně Jan)

## DAO metody (`JsonDao`)
| Name | Description |
|---|---|
| create(item) -> item | Uloží položku s novým `id` (UUID). |
| get(id) -> item \| null | Vrátí položku podle `id`. |
| list(filter) -> item[] | Vrátí položky vyhovující filtru. |
| update(id, patch) -> item \| null | Sloučí patch do položky. |
| remove(id) -> boolean | Smaže položku. |
| removeWhere(predicate) -> number | Smaže všechny vyhovující (kaskáda Kniha → Zápisy). |

## Příkazy
Chybový prefix: `ctenarsky-list/{entity}/{command}/`. Odpověď vždy obsahuje `uuAppErrorMap`.

| Command | HTTP | URL | dtoIn | Chyby |
|---|---|---|---|---|
| book/create | POST | /book/create | nazev*, autor*, isbn (ISBN-10/13, číslice a pomlčky), rok, popis, obalkaUrl, stav (default `chci_precist`) | invalidDtoIn, W: unsupportedKeys |
| book/get | GET | /book/get?id= | id* | invalidDtoIn, bookNotFound |
| book/list | GET | /book/list?stav= | stav (precteno/rozecteno/chci_precist) | invalidDtoIn |
| book/lookupIsbn | GET | /book/lookupIsbn?isbn= | isbn* (ISBN-10/13) | invalidDtoIn, isbnNotFound, isbnServiceUnavailable |
| book/update | POST | /book/update | id*, ostatní atributy knihy (`null` u isbn, rok, popis, obalkaUrl hodnotu smaže) | invalidDtoIn, bookNotFound |
| book/delete | POST | /book/delete | id* (smaže i zápisy) | invalidDtoIn, bookNotFound |
| entry/create | POST | /entry/create | knihaId*, hodnoceni* (1–5), datum (existující datum YYYY-MM-DD, default dnes), poznamka | invalidDtoIn, bookNotFound |
| entry/list | GET | /entry/list?knihaId= | knihaId* | invalidDtoIn, bookNotFound |
| entry/update | POST | /entry/update | id*, hodnoceni, datum, poznamka | invalidDtoIn, entryNotFound |
| entry/delete | POST | /entry/delete | id* | invalidDtoIn, entryNotFound |

`book/get` vrací knihu se `zapisy`, `pocetZapisu` a `prumerneHodnoceni`; `book/list` vrací `itemList` s `pocetZapisu` a `prumerneHodnoceni`. `book/lookupIsbn` načte metadata paralelně z veřejných knižních API bez klíče (obalkyknih.cz pro české tituly, Open Library, Google Books; volitelně `GOOGLE_BOOKS_API_KEY`), odpovědi sloučí po polích (dřívější zdroj má přednost, obálka a popis mohou pocházet z jiného zdroje; chybí-li obálka, zkusí se ještě Open Library Covers) a vrací `isbn`, `nazev`, `autor`, `rok`, `popis`, `obalkaUrl` (jen nalezené) – nic neukládá. `isbnNotFound` (404) = alespoň jeden zdroj odpověděl a ISBN nezná; `isbnServiceUnavailable` (502) = selhaly všechny zdroje (např. vyčerpaná kvóta 429). `obalkaUrl` musí být http(s) URL.

## Algoritmus příkazů (společný)
1. Validace dtoIn: 1.1 `validateDtoIn` podle schématu; 1.2 klíče navíc → Warning `unsupportedKeys` `{unsupportedKeyList}`; 1.3 chyby → Error `invalidDtoIn` `{invalidTypeKeyMap, invalidValueKeyMap, missingKeyMap}`; 1.4 textové hodnoty se ořežou o okolní mezery; 1.5 chybějící klíče s defaultem doplnit (datum zápisu = dnešní datum v Europe/Prague).
2. Práce s DAO (existence knihy/zápisu → `bookNotFound` / `entryNotFound`; delete knihy kaskádově smaže zápisy).
3. Return dtoOut + `uuAppErrorMap`.

## Úložiště
Data jsou uložena v JSON souborech (`data/books.json`, `data/entries.json`) na perzistentním svazku (PVC) v Kubernetes. Důvody:
- **Zadání:** zadání požaduje jen „úložiště dat“; JSON soubory jako v ukázkovém projektu kurzu jsou jednoduché a pro rozsah aplikace postačují.
- **Abstrakce DAO:** ABL vrstva (`src/abl/`) nikdy nesahá na soubory, pracuje jen přes metody `JsonDao` (create/get/list/update/remove/removeWhere). JSON úložiště lze proto vyměnit za MongoDB nebo PostgreSQL implementací stejného rozhraní bez zásahu do ABL, validace i API.
- **Obrázky:** obálky se neukládají jako binární data ani soubory na disk, ukládá se jen odkaz (`obalkaUrl`, http/https URL) na obrázek u poskytovatele. Úložiště tak zůstává malé a bez správy souborů.
