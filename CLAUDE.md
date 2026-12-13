# App Palestra

PWA (Progressive Web App) installabile su Android. Per ora è solo una schermata "Work in progress": la sviluppiamo dopo.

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

## Deploy
Push su `main` → GitHub Pages ripubblica in ~1 minuto.
Sul telefono: Chrome → apri il link → ⋮ → "Installa app" / "Aggiungi a schermata Home".

## Limiti PWA
Niente Bluetooth a basso livello né sensori in background. Se serviranno, valutare Capacitor/app nativa.
