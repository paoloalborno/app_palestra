# App Palestra

PWA (Progressive Web App) installabile su Android. Per ora è solo una schermata "Work in progress": la sviluppiamo dopo.

## Stato
- Online e installata sul telefono dell'utente (Android, Chrome). Mostra solo la schermata "Work in progress".
- URL app: https://paoloalborno.github.io/app_palestra/ (NON `github.com/...`, che è la pagina del codice e non è installabile)
- Repo (pubblico, necessario per Pages gratuito): https://github.com/paoloalborno/app_palestra
- Funzionalità vere: da definire (l'utente le descriverà). Vedi `HANDOFF.md`.

## Stack
- HTML + CSS + JavaScript vanilla, nessun build step, nessuna dipendenza.
- PWA: `manifest.json` + Service Worker (`sw.js`, network-first con fallback cache → funziona offline).
- Hosting: GitHub Pages (HTTPS, necessario per l'installazione su Android).

## Struttura
- `index.html` – pagina principale, registra il service worker
- `style.css` – stili
- `manifest.json` – nome, icone, colori, display standalone
- `sw.js` – service worker (cache). Se aggiungi file da usare offline, aggiungili a `ASSETS` e incrementa `CACHE`
- `icons/` – icone `icon-*` (any, sfondo arrotondato) e `maskable-*` (a tutto sfondo, contenuto nella safe zone) da 192 e 512 px

## Convenzioni
- Lingua UI e commenti: italiano.
- Tenere tutto semplice: vanilla JS finché non serve altro.
- Percorsi relativi (non `/…`) perché il sito vive in una sottocartella di GitHub Pages.

## Cartella `material/`
Contiene screenshot e materiale di riferimento dell'utente (es. screen dal telefono). **Non va mai committata né pubblicata**: è in `.gitignore`. Leggila per capire cosa vede o vuole l'utente, ma non spostarla/copiarla nel sito.

## Deploy
Push su `main` → GitHub Pages ripubblica in ~1 minuto.
Sul telefono: Chrome → scrivi l'URL `paoloalborno.github.io/app_palestra` nella barra → ⋮ → "Installa app".
Se compare solo "Aggiungi a schermata Home": si sta usando l'app GitHub / un altro browser / incognito, oppure la pagina del repo invece del sito.
Dopo modifiche: il service worker è network-first, ma se cambi i file in cache incrementa `CACHE` in `sw.js`.

## Limiti PWA
Niente Bluetooth a basso livello né sensori in background. Se serviranno, valutare Capacitor/app nativa.
