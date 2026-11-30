# Čtenářský list – backend (ACAP Úkol 3)

Node.js + Express, výchozí úložiště = JSON soubory v `data/` (dle ukázek z přednášek), volitelně MongoDB (`STORAGE=mongo`). Dvě entity: **Kniha** 1–N **Zápis**. Veřejné API bez přihlášení.

Start: `npm install && npm start` (port 3000, `PORT` přepíše). Ověření: `npm run smoke`. Demo data: `BASE_URL=http://localhost:3000 npm run seed` (přes API, idempotentní, nic nepřepisuje).

## Checklist zadání (Úkol 3, 10 b, termín 13. 12. 2026 23:59)
- [x] Právě dvě propojené entity z Business Modelu (Kniha, Zápis) – `src/schemas.js`
- [x] Bez registrace / oprávnění
- [x] Node.js + Express (rozhodnutí Jana 30. 10. 2026)
- [x] CRUD obou entit – `src/abl/`
- [x] Validace dtoIn: warning `unsupportedKeys`, error `invalidDtoIn`, defaulty – `src/validation.js`
- [x] DAO vrstva nad JSON soubory (`src/dao/jsonStore.js`) a alternativně MongoDB (`src/dao/mongoStore.js`), volba `STORAGE`
- [x] Diagram schémat (Kniha 1:N Zápis) na stránce kroku
- [x] Popis schémat, DAO metod a příkazů na stránce kroku
- [ ] Repozitář v GitHub Classroom + odkaz na ZAČÁTEK úkolu (Jan)
- [ ] Odeslat řešení (výhradně Jan)

## DAO metody (`JsonDao`, `MongoDao` – stejné rozhraní, všechny metody jsou async)
| Name | Description |
|---|---|
| create(item) -> item | Uloží položku s novým `id` (UUID). |
| get(id) -> item \| null | Vrátí položku podle `id`. |
| list(query) -> item[] | Vrátí položky, které mají všechny atributy z `query` (prázdný dotaz = vše). |
| update(id, patch) -> item \| null | Sloučí patch do položky; klíč s hodnotou `undefined` atribut odstraní. |
| remove(id) -> boolean | Smaže položku. |
| removeWhere(query) -> number | Smaže všechny vyhovující (kaskáda Kniha → Zápisy). |

## Příkazy
Chybový prefix: `ctenarsky-list/{entity}/{command}/`. Odpověď vždy obsahuje `uuAppErrorMap`.

| Command | HTTP | URL | dtoIn | Chyby |
|---|---|---|---|---|
| book/create | POST | /book/create | nazev*, autor*, isbn (ISBN-10/13, číslice a pomlčky), rok, popis, obalkaUrl, stav (default `chci_precist`), zanr | invalidDtoIn, W: unsupportedKeys |
| book/get | GET | /book/get?id= | id* | invalidDtoIn, bookNotFound |
| book/list | GET | /book/list?stav=&zanr= | stav (precteno/rozecteno/chci_precist), zanr (viz níže) | invalidDtoIn |
| book/lookupIsbn | GET | /book/lookupIsbn?isbn= | isbn* (ISBN-10/13) | invalidDtoIn, isbnNotFound, isbnServiceUnavailable |
| book/update | POST | /book/update | id*, ostatní atributy knihy (`null` u isbn, rok, popis, obalkaUrl, zanr hodnotu smaže) | invalidDtoIn, bookNotFound |
| book/delete | POST | /book/delete | id* (smaže i zápisy) | invalidDtoIn, bookNotFound |
| entry/create | POST | /entry/create | knihaId*, hodnoceni* (1–5), datum (existující datum YYYY-MM-DD, nesmí být v budoucnosti, default dnes), poznamka | invalidDtoIn, bookNotFound |
| entry/list | GET | /entry/list?knihaId= | knihaId* | invalidDtoIn, bookNotFound |
| entry/update | POST | /entry/update | id*, hodnoceni, datum (stejná pravidla jako při vytvoření), poznamka | invalidDtoIn, entryNotFound |
| entry/delete | POST | /entry/delete | id* | invalidDtoIn, entryNotFound |

Žánr `zanr` je nepovinný, povolené hodnoty: `beletrie`, `fantasy`, `scifi`, `detektivka`, `thriller`, `horor`, `romance`, `historicky`, `biografie`, `naucna`, `pro_deti`, `poezie`, `humor`, `jine`. Filtry `stav` a `zanr` v `book/list` lze kombinovat. Zápisy (`zapisy`, `entry/list`) jsou řazeny od nejnovějšího data.

`book/get` vrací knihu se `zapisy`, `pocetZapisu` a `prumerneHodnoceni`; `book/list` vrací `itemList` s `pocetZapisu` a `prumerneHodnoceni`. `book/lookupIsbn` načte metadata paralelně z veřejných knižních API bez klíče (obalkyknih.cz pro české tituly, Open Library, Google Books; volitelně `GOOGLE_BOOKS_API_KEY`), odpovědi sloučí po polích (dřívější zdroj má přednost, obálka a popis mohou pocházet z jiného zdroje; chybí-li obálka, zkusí se ještě Open Library Covers) a vrací `isbn`, `nazev`, `autor`, `rok`, `popis`, `obalkaUrl` (jen nalezené) – nic neukládá. `isbnNotFound` (404) = alespoň jeden zdroj odpověděl a ISBN nezná; `isbnServiceUnavailable` (502) = selhaly všechny zdroje (např. vyčerpaná kvóta 429). `obalkaUrl` musí být http(s) URL.

## Algoritmus příkazů (společný)
1. Validace dtoIn: 1.1 `validateDtoIn` podle schématu; 1.2 klíče navíc → Warning `unsupportedKeys` `{unsupportedKeyList}`; 1.3 chyby → Error `invalidDtoIn` `{invalidTypeKeyMap, invalidValueKeyMap, missingKeyMap}`; 1.4 textové hodnoty se ořežou o okolní mezery; 1.5 chybějící klíče s defaultem doplnit (datum zápisu = dnešní datum v Europe/Prague).
2. Práce s DAO (existence knihy/zápisu → `bookNotFound` / `entryNotFound`; delete knihy kaskádově smaže zápisy).
3. Return dtoOut + `uuAppErrorMap`.

## Úložiště
Úložiště se volí proměnnou prostředí `STORAGE`:

| STORAGE | Implementace | Konfigurace |
|---|---|---|
| `fs` (výchozí) | `src/dao/jsonStore.js` – JSON soubory `data/books.json`, `data/entries.json` | `DATA_DIR` (výchozí `./data`; v Kubernetes perzistentní svazek PVC) |
| `mongo` | `src/dao/mongoStore.js` – MongoDB, oficiální ovladač `mongodb` | `MONGODB_URI` (povinné), `MONGODB_DB` (výchozí `ctenarsky_list`) |

- **Nasazené demo běží na MongoDB (`STORAGE=mongo`):** v clusteru je StatefulSet `mongo` (MongoDB 7) s perzistentním diskem (PVC 1 Gi), backend se připojuje přes `MONGODB_URI=mongodb://mongo:27017`. Důvod: pro demo je jednodušší a robustnější přistupovat k databázi přes síť než sdílet souborový svazek mezi kontejnery – perzistence na souborovém systému kontejneru není vhodná (každý restart nebo přeplánování poda by bez svazku data ztratilo a JSON soubory nelze bezpečně sdílet mezi replikami). Restart databázového poda byl ověřen, data zůstávají.
- **Řešení nad JSON soubory je také odevzdáno:** `src/dao/jsonStore.js` (`STORAGE=fs`, výchozí bez konfigurace) zůstává v repozitáři jako plnohodnotná druhá varianta podle ukázek z přednášek; přepnutí je jen změna proměnné prostředí, ABL ani API se nemění. Nevýhody FS varianty: každá operace čte a přepisuje celý soubor, nejsou indexy, filtrování běží v paměti aplikace a nelze bezpečně provozovat více replik.
- **Proč MongoDB:** dokumenty jsou JSON-nativní, filtrování a vyhledávání běží na serveru (s indexy), schéma je flexibilní (nepovinné atributy knihy nevyžadují migraci) a služba může běžet ve více replikách. `MongoDao` implementuje stejné rozhraní jako `JsonDao`; ověřen proti MongoDB 7.0 (ovladač `mongodb` 6.x), všechny příkazy obou entit dávají stejné odpovědi jako `STORAGE=fs`.
- **Spuštění proti MongoDB:** `docker run -d --name mongo -p 27017:27017 mongo:7` a poté `STORAGE=mongo MONGODB_URI=mongodb://localhost:27017 npm start`. V Kubernetes stačí Pod/Service `mongo:7` (port 27017; v clusteru s politikou limitů nastavte `resources.requests` a `resources.limits.memory`) a `MONGODB_URI=mongodb://mongo:27017` v prostředí backendu.
- **Abstrakce DAO:** ABL vrstva (`src/abl/`) nikdy nesahá na úložiště přímo, pracuje jen přes DAO metody výše; implementaci vybírá `createDaos` v `src/dao/index.js`.
- **Obrázky:** obálky se neukládají jako binární data ani soubory na disk, ukládá se jen odkaz (`obalkaUrl`, http/https URL) na obrázek u poskytovatele. Úložiště tak zůstává malé a bez správy souborů.

## Zabezpečení API (mimo rozsah zadání)
Zadání požaduje veřejné API bez registrace a oprávnění, proto toto demo žádnou autentizaci ani autorizaci neobsahuje. V reálném (produkčním) nasazení by API bylo standardně zabezpečeno přes OAuth 2.0 / OpenID Connect s externím poskytovatelem identity, například Keycloak: klient (frontend) získá přístupový token (JWT), backend ho na každém požadavku ověří (podpis, platnost, `aud`) a oprávnění vyhodnotí podle rolí/scope, např. čtení veřejně a zápis jen pro přihlášeného vlastníka čtenářského listu. Tato vrstva by se přidala jako Express middleware před ABL bez změny DAO a validace; navíc by se doplnily omezení počtu požadavků (rate limiting) a CORS jen pro známé originy.
