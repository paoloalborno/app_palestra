# App Palestra

PWA (Progressive Web App) installabile su Android per due persone che si allenano in casa (profili **TOPINO** e **ROSPOLA**): 2 sessioni a settimana (A e B, ~60'), figure animate, timer con suoni, gamification (XP, livelli, medaglie, serie, trofeo del mese).

## Stato
- v1 completa e pubblicata. Online e installata sul telefono dell'utente (Android, Chrome).
- URL app: https://paoloalborno.github.io/app_palestra/ (NON `github.com/...`, che è la pagina del codice e non è installabile)
- Repo (pubblico, necessario per Pages gratuito): https://github.com/paoloalborno/app_palestra → nel repo solo i soprannomi TOPINO/ROSPOLA, mai dati personali o segreti.
- Progetto, decisioni e cose rimaste da fare: vedi `HANDOFF.md`. Design: `docs/superpowers/specs/2026-12-13-app-palestra-design.md`; piano: `docs/superpowers/plans/2026-12-13-app-palestra-v1.md`.

## Stack
- HTML + CSS + JavaScript vanilla (moduli ES), nessun build step, nessuna dipendenza.
- PWA: `manifest.json` + Service Worker (`sw.js`, network-first con fallback cache → funziona offline).
- Hosting: GitHub Pages (HTTPS, necessario per l'installazione su Android).
- Test: `npm test` (runner integrato di Node, nessun pacchetto). Server locale: `node tools/serve.mjs` (porta 8080). Screenshot: `node tools/shot.mjs <url> <out.png> [w] [h]`; client DevTools per prove end-to-end: `tools/cdp.mjs`.

## Struttura
- `index.html`, `style.css`, `manifest.json`, `sw.js`, `icons/`
- `figure.html` – galleria di revisione di tutte le figure (si apre anche da Impostazioni)
- `js/app.js` guscio + `router.js` (hash `#/p/TOPINO/…`) + `store.js` (stato in memoria + salvataggio)
- `js/storage.js` – stato in `localStorage` (chiave `palestra`, con `version` e migrazioni), backup/ripristino
- `js/time.js` (settimana lun–dom, ciclo di 4 settimane), `progression.js`, `gamification.js`, `player.js` (timer calcolato dall'orologio), `cues.js` (suoni, vibrazione, schermo acceso)
- `js/figure/` – omino a scheletro (`skeleton.js`) e disegno SVG animato (`render.js`)
- `js/data/` – **dati**: `exercises.js` (+ `ex/`), `plans.js` (le schede), `tools.js` (Strumenti), `schema.js` (validatori e stima delle durate)
- `js/ui/` – schermate (scelta profilo, home, sessione, esercizio, feedback, celebrazione, medaglie, mese, strumenti, impostazioni)
- `tests/` – test della logica e dei dati; `tools/` – strumenti di sviluppo (nessun dato)

## Regole da non rompere
- **I dati dell'utente non si toccano negli aggiornamenti.** Stanno solo in `localStorage`: il service worker non li tocca. Se cambia la forma dei dati: aggiungere i campi nuovi a `defaultProfile` (`migrate` li completa) o una migrazione per salto di `version`, con test (`tests/persistence.test.js`).
- **"Mese" = ciclo di 4 settimane di allenamento (8 sessioni)**, non il mese di calendario. La scheda del mese dopo si cambia modificando i dati in `js/data/plans.js` (e `planId`), non il codice.
- **Una sola coppia di manubri, condivisa.** In ogni parte di ogni sessione solo UN profilo usa i manubri (test in `tests/data.test.js`); le parti corrispondenti durano uguale ±4 minuti; sessioni 55–65 minuti.
- Gamification mai punitiva: niente serie azzerate per un giorno saltato, messaggi gentili.
- Nessun salto/pliometria (basso impatto, condominio); per la cervicale di TOPINO niente carico sul collo.

## Convenzioni
- Lingua UI e commenti: italiano.
- Tenere tutto semplice: vanilla JS finché non serve altro.
- Percorsi relativi (non `/…`) perché il sito vive in una sottocartella di GitHub Pages.
- Test prima del codice (TDD) per la logica; le schermate si verificano a mano con Chrome (412×915).

## Cartella `material/`
Contiene screenshot e materiale di riferimento dell'utente (es. screen dal telefono). **Non va mai committata né pubblicata**: è in `.gitignore`. Leggila per capire cosa vede o vuole l'utente, ma non spostarla/copiarla nel sito.

## Deploy
Push su `main` → GitHub Pages ripubblica in ~1 minuto. L'utente ha autorizzato il push su `origin main` a ogni parte importante, così la vede sul telefono (mai `--force`).
**Prima di ogni push:** `npm test` verde; ogni nuovo file di `js/` va in `ASSETS` di `sw.js` e si incrementa `CACHE` (ora `palestra-v7`; a ogni sync un numero in più).
Sul telefono: Chrome → scrivi l'URL `paoloalborno.github.io/app_palestra` nella barra → ⋮ → "Installa app".
Se compare solo "Aggiungi a schermata Home": si sta usando l'app GitHub / un altro browser / incognito, oppure la pagina del repo invece del sito.

## Limiti PWA
Niente Bluetooth a basso livello né sensori in background. Se serviranno, valutare Capacitor/app nativa.
