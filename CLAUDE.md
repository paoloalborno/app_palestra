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
- `js/time.js` (settimana lun–dom, ciclo di 4 settimane), `progression.js`, `gamification.js`, `player.js` (timer calcolato dall'orologio), `cues.js` (suoni, vibrazione, schermo acceso) Inoltre `goals.js` (calorie stimate, confronto atteso/misurato), `measures.js` (misure di peso e vita), `details.js` (celle dei dettagli di un esercizio), `sounds.js` (le voci dei suoni).
- `js/figure/` – omino a scheletro (`skeleton.js`) e disegno SVG animato (`render.js`)
- `js/data/` – **dati**: `exercises.js` (+ `ex/`), `plans.js` (le schede), `tools.js` (Strumenti), `schema.js` (validatori e stima delle durate) `goals.js` = intervalli attesi in 4 settimane per profilo (tab Obiettivo).
- `js/ui/` – schermate (scelta profilo, home, sessione, esercizio, feedback, celebrazione, medaglie, mese, obiettivo (`goal.js`), strumenti, impostazioni) + componenti: `icons.js` (icone SVG), `mascot.js` (mascotte TOPINO/ROSPOLA), `dialog.js` (conferme) `stats.js` (pannelli numerici dei dettagli), `fx.js` (conta-numeri, barra "zona attesa", righe e tessere a scomparsa).
- `fonts/` – Barlow Condensed e Atkinson Hyperlegible (woff2, inclusi per funzionare offline); `js/version.js` – `APP_VERSION`, uguale a `CACHE` di `sw.js` (lo verifica un test) Font: Barlow Condensed (titoli e numeri) e Atkinson Hyperlegible (testo, per la leggibilità).
- `tests/` – test della logica e dei dati; `tools/` – strumenti di sviluppo (nessun dato)

## Grafica (stile "palestra premium")
- Nero profondo (`--bg #0a0a0c`), superfici `--s1/--s2`, linee sottili (`--hair`), angoli ~16px, **nessuna** ombra dura, bordo tratteggiato, gradiente, bagliore o emoji. Un solo colore d'accento per profilo, usato con parsimonia: ottone `#e9a23b` per TOPINO, rosa `#ee5f90` per ROSPOLA (`--accent`, `--on-accent`, `--accent-soft`). Il recupero usa un grigio-azzurro (`--rest`).
- Font: Barlow Condensed (titoli e numeri) + Atkinson Hyperlegible (testo), in `fonts/` per l'offline. Icone SVG a linea in `js/ui/icons.js`.
- Ogni profilo ha un emblema a linea (`js/ui/mascot.js`: topo e rospo, solo contorni, nel colore del profilo): è il tasto per cambiare profilo nella home e l'icona dell'app li mostra insieme (si rigenera con Chrome headless da `mascotSvg`). Niente espressioni, niente fumetto.
- Livello = anello sottile (`js/ui/ring.js`); medaglie = dischi a contorno col colore del grado (bronzo/argento/oro); lista allenamenti con lettera condensata, divisore e freccia.
- Barra di navigazione in basso (Home, Mese, Obiettivo, Medaglie, Strumenti, Opzioni), voce attiva con tratto d'accento; sessione ed esercizio a tutto schermo. Transizioni con View Transitions (`navDirection` in `router.js`), ripiego CSS, rispettano "riduci animazioni".
- Esercizio: barra del tempo totale che scende a 0 (`player.progress()`); timer enorme in condensato; il recupero cambia colore della barra e della didascalia.
- L'utente ha detto prima "troppo da app AI" e poi "troppo cartoonoso, più da palestra premium": niente mascotte con facce, niente colori pastello, niente schede tutte uguali con ombra dura.

- **Premi delle feste** (richiesta dell'utente, 14/12/2026): dal 1° dicembre al 6 gennaio (`js/season.js`) medaglie e trofeo sono **adesivi illustrati a colori** a tema palestra natalizia (`js/data/natale.js`), ogni sessione appende un addobbo all'albero e i premi grandi sono i temi Nevicata e Natale. Qui colore e facce sono voluti: non "correggerli" verso lo stile a linea. Il resto dell'app e gli emblemi dei profili restano sobri.
- **Meno testo, più grafica** (richiesta dell'utente): dove una schermata ha troppo testo usare icone o elementi grafici nello stile; le spiegazioni si piegano (`<details>`), le avvertenze di salute e sicurezza restano visibili. Effetti solo leggeri (ingresso in sequenza, barre e anelli che si riempiono), spenti con "riduci animazioni".

## Regole da non rompere
- **Collezione:** ogni sessione completata sblocca un pezzo dello stemma (`js/data/collection.js`, disegnato da `js/ui/crest.js`). Si calcola da `sessions.length`, non si salva nulla: non riordinare né togliere pezzi già pubblicati, solo aggiungerne in fondo.
- **Una sessione settimanale conta solo se lanciata con "Inizia sessione"** e viene salvata per intero alla fine; "Ricomincia da zero" (`discardSession`) annulla XP e serie fatti dentro. Gli esercizi fatti da soli non contano per la settimana.
- **I dati dell'utente non si toccano negli aggiornamenti.** Al primo avvio di ogni versione l'app copia i dati in `palestra.preupdate` (`protectOnUpdate`) e chiede `storage.persist()`. Stanno solo in `localStorage`: il service worker non li tocca. Se cambia la forma dei dati: aggiungere i campi nuovi a `defaultProfile` (`migrate` li completa) o una migrazione per salto di `version`, con test (`tests/persistence.test.js`).
  - Nel profilo ci sono anche `measures` (peso/vita inseriti dall'utente nella tab Obiettivo, solo sul telefono, **mai nel repo**) e nelle impostazioni `volume` (0–100, default 80): i vecchi dati senza questi campi vengono completati e i valori rotti scartati (test in `tests/persistence.test.js`).
- **Scheda di ROSPOLA** (richiesta del 16/12/2026): A = solo addominali/core, braccia, spalle e schiena (preparazione alla danza classica, niente parte bassa né cardio); B = glutei, fianchi e un po' di gambe. `byWeek` in `plans.js`: la prima sessione proposta nella settimana è sempre la A.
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
**Prima di ogni push:** `npm test` verde; ogni nuovo file di `js/` o `fonts/` va in `ASSETS` di `sw.js` e si incrementa `CACHE` (ora `palestra-v35`; a ogni sync un numero in più, e lo stesso numero in `js/version.js`).
Sul telefono: Chrome → scrivi l'URL `paoloalborno.github.io/app_palestra` nella barra → ⋮ → "Installa app".
Se compare solo "Aggiungi a schermata Home": si sta usando l'app GitHub / un altro browser / incognito, oppure la pagina del repo invece del sito.

## Limiti PWA
Niente Bluetooth a basso livello né sensori in background. Se serviranno, valutare Capacitor/app nativa.

## Tab Obiettivo e armonia grafica
- Obiettivo: tabella "atteso in 4 settimane" (da `js/data/goals.js`), le misure dell'utente, giudizio mai rosso ("In linea" / "Ancora presto per dirlo" / "Un po' sotto…" / "Un po' sopra…"), calorie solo se c'è il peso. Sono stime prudenti, non consigli medici.
- Scale CSS in `:root` (`--sp-*`, `--r-panel`, `--r-inner`, `--fs-*`): usarle per nuovi pannelli. Home e Opzioni raggruppano le voci in un solo pannello con linee sottili.
- Suoni: voci in `js/sounds.js`, mix/compressore in `js/cues.js`; `tools/audio-check.mjs` li renderizza offline (serve `node tools/serve.mjs`). L'ascolto vero va fatto sul telefono.
