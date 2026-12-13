# Audio, dettagli, tab Obiettivo e armonia grafica – piano di realizzazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rilasciare in cinque versioni (v23–v27) font più leggibili, suoni sintetizzati più accurati con volume, pannello dettagli degli esercizi, tab Obiettivo con misure personali e armonia grafica.

**Architecture:** App PWA vanilla ES modules senza build. Logica pura in `js/` con test in `tests/` (runner Node), dati in `js/data/`, schermate in `js/ui/`. Nuovi dati utente (`settings.volume`, `profile.measures`) si aggiungono con valori predefiniti in `storage.js` senza cambiare `version`.

**Tech Stack:** HTML/CSS/JS vanilla, Web Audio, Service Worker, `npm test` (`node --test`). Prove visive con Chrome headless (`tools/cdp.mjs`, `tools/serve.mjs` porta 8080, schermo 412×915).

**Spec:** `docs/superpowers/specs/2026-12-13-audio-dettagli-armonia-design.md`

## Global Constraints

- Lingua di UI e commenti: italiano. Percorsi relativi (mai `/…`).
- Ogni nuovo file di `js/` o `fonts/` va in `ASSETS` di `sw.js`; a ogni rilascio `CACHE` in `sw.js` e `APP_VERSION` in `js/version.js` sono lo stesso valore (ora `palestra-v22`; prossimi v23…v27; lo verifica un test).
- `npm test` verde prima di ogni push; push su `origin main` dopo ogni parte, mai `--force`; la cartella `material/` non si committa.
- Commit che finiscono con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- I dati dell'utente non si toccano: campi nuovi solo con valore predefinito + test in `tests/persistence.test.js`; `measures` non entra in `SESSION_FIELDS` (non si annulla con "Ricomincia da zero").
- Grafica: niente gradienti, bagliori, ombre dure, emoji; un solo colore d'accento per profilo (`--accent`); gamification mai punitiva (nessun rosso né rimprovero sulle misure).
- Nessuna voce parlata né file audio: i suoni si sintetizzano con Web Audio.
- Repo pubblico: nessun dato personale nei file (misure solo in `localStorage`).

## Review Focus

1. Tab Obiettivo senza peso inserito: nessuna caloria inventata, invito a inserire il peso (`sessionCalories(…, null)` → `null`).
2. Misure digitate male: "72,5" con la virgola va bene; vuoto, 0, negativi, fuori scala (peso fuori 20–300 kg, vita fuori 30–250 cm) si rifiutano senza rompere nulla.
3. App che torna dallo sfondo con molti eventi accumulati: suona un solo segnale, anche con i nuovi suoni (`bestCue`).
4. Dati vecchi senza `volume`/`measures`, volume corrotto (NaN, negativo, >100): si ricade su valori sani, nessuna perdita.
5. Due misure nello stesso giorno: la seconda sostituisce la prima; sei voci nella barra a 360 px di larghezza non vanno a capo né si tagliano.

---

### Task 1: Font Atkinson Hyperlegible (rilascio v23)

**Files:**
- Create: `tests/assets.test.js`, `fonts/atkinson-400.woff2`, `fonts/atkinson-700.woff2`
- Modify: `style.css` (`@font-face`, `--font`, `body` size), `index.html` (preload), `sw.js` (`ASSETS`, `CACHE`), `js/version.js`, `CLAUDE.md` (nome dei font)
- Delete: `fonts/barlow-400.woff2`, `fonts/barlow-600.woff2` (solo se la sostituzione riesce)

**Interfaces:** Produces: variabile `--font` = Atkinson Hyperlegible; `tests/assets.test.js` garantisce che ogni voce di `ASSETS` esista su disco.

- [ ] **Step 1: Scrivere `tests/assets.test.js`**: legge `sw.js`, estrae le stringhe di `ASSETS` e asserisce `existsSync` per ognuna ("ASSETS di sw.js: ogni file esiste").
- [ ] **Step 2: Scaricare i font** da `https://cdn.jsdelivr.net/fontsource/fonts/atkinson-hyperlegible@latest/latin-400-normal.woff2` e `latin-700-normal.woff2` in `fonts/`; controllare che i primi 4 byte siano `wOF2`. Se il download o il formato non vanno, **fermarsi e lasciare Barlow** (dirlo all'utente) saltando gli step 3–4.
- [ ] **Step 3: Aggiornare `@font-face`** (famiglia `'Atkinson Hyperlegible'`, pesi 400 e 600 che punta al file 700, così `font-weight: 600` già usato nel CSS resta valido), `--font`, il preload in `index.html`, `ASSETS`; togliere i file Barlow 400/600. Il corpo resta 17px salvo ritocco a vista.
- [ ] **Step 4: Verifica**: `npm test` verde (incluso `assets.test.js`); avviare `node tools/serve.mjs`, screenshot di home e sessione a 412×915 con `tools/cdp.mjs` e controllare che il testo non si tagli.
- [ ] **Step 5: Rilascio**: `CACHE`/`APP_VERSION` → `palestra-v23`, `CLAUDE.md` aggiornato; commit `Font Atkinson Hyperlegible per il testo`; push.

---

### Task 2: Nuovi eventi del player

**Files:** Modify `js/player.js` (`workSchedule`, `begin`, ramo del recupero, `start`); Test `tests/player.test.js` (usare l'orologio finto già presente nel file).

**Interfaces:** Produces: eventi di `player.tick()`: `{type:'workStart', set}` (alla prima `start()` e alla fine di un cambio lato; dopo un recupero basta `restEnd`), `{type:'half', set}` (solo serie a tempo di durata ≥ 30000 ms, a metà), `{type:'last3', set, phase:'work'|'rest', n:3|2|1}` sia in lavoro sia in recupero (oggi il recupero non li ha; il recupero con durata < 3 s non ne produce).

- [ ] **Step 1: Test che falliscono**: (a) dopo `start()` e un `tick` l'elenco contiene un solo `workStart`; (b) serie a tempo di 40 s: `half` a 20 s, mai in serie da 20 s; (c) `last3` in lavoro: tre eventi con `n` 3, 2, 1 e `phase:'work'`; (d) recupero da 60 s: tre `last3` con `phase:'rest'` ai 3 s, 2 s, 1 s finali; (e) `addRest(15000)` sposta i `last3` del recupero in coerenza con la nuova durata; (f) dopo un recupero non c'è `workStart` ma c'è `restEnd`.
- [ ] **Step 2: Eseguire `node --test tests/player.test.js`**: i nuovi test falliscono.
- [ ] **Step 3: Implementare** gli eventi in `player.js`: nel ramo del recupero passare a `begin('rest', …)` un programma di eventi (come `workSchedule`) ricalcolato quando `addRest` cambia la durata; `workStart` accodato da `start()` e dal ritorno dopo `switchSide` (consegnato al primo `tick`).
- [ ] **Step 4: `node --test tests/player.test.js` e `npm test`** passano.
- [ ] **Step 5: Commit** `Eventi del player: inizio serie, metà serie, conto alla rovescia anche nel recupero`.

---

### Task 3: Tabella dei suoni e mappa eventi→suoni

**Files:** Create `js/sounds.js`; Modify `js/cues.js` (`cueForEvent`, `PRIORITY`, `bestCue`), `sw.js` (`ASSETS`); Test `tests/cues.test.js`, `tests/sounds.test.js`.

**Interfaces:** Produces:
- `js/sounds.js`: `export const SOUNDS: Record<string, Voice[]>` con `Voice = { kind:'bell'|'wood'|'beep', freq:number, dur:number, at:number, gain?:number }` (`at` = secondi dall'inizio del suono); `export const VIBRATION: Record<string, number[]>` (invariata rispetto a `cues.js` di oggi, spostata).
- `cueForEvent(ev) → string|null`: `workStart→'go'`; `last3→'count'+n` in lavoro e `'restCount'+n` in recupero (`n` e `phase` assenti = `count3`); `half→'half'`; `rep→'tick'`; `repPhase→'down'|'hold'|'up'` secondo `ev.phase`; `setEnd`, `restEnd` invariati; `done→'fanfare'`; il resto `null`.
- Nomi in `SOUNDS`: `go, count3, count2, count1, restCount3, restCount2, restCount1, half, tick, down, hold, up, setEnd, restEnd, fanfare`.

Valori da spec: `go` = due note ascendenti; `count3/2/1` = tre bip che salgono (freq crescente), `restCount*` stesse altezze ma timbro campana morbida; `down/hold/up` = tre altezze distinte (down più bassa, up più alta), `tick` = legno breve; `half` = una nota breve; `setEnd` = campana; `restEnd` = arpeggio di tre note; `fanfare` = accordo pieno. Frequenze e durate esatte a scelta del realizzatore, entro i limiti del test sotto.

- [ ] **Step 1: Test che falliscono**: in `cues.test.js` aggiornare la tabella (`last3` senza campi → `count3`; `{type:'last3',phase:'rest',n:2}` → `restCount2`; `workStart`→`go`; `half`→`half`; `repPhase` con `phase:'down'|'hold'|'up'`; `restStart` e `switchSide` restano `null`); `bestCue`: una lista con `fanfare` e `tick` → `fanfare`; `[count3, tick]` → `count3`; `[go, count1]` → `go`. In `sounds.test.js`: per ogni nome in `SOUNDS` ogni voce ha `freq` tra 150 e 4000, `dur` tra 0.02 e 1.5, `at` ≥ 0, `at+dur` ≤ 2.5; ogni valore di `cueForEvent` non nullo (per tutti gli eventi sopra) esiste in `SOUNDS`; `count1` ha una nota più acuta di `count3`.
- [ ] **Step 2: Eseguire `node --test tests/cues.test.js tests/sounds.test.js`**: falliscono.
- [ ] **Step 3: Implementare** `sounds.js` e aggiornare `cueForEvent`/`PRIORITY` (ordine: fanfare, setEnd, restEnd, go, count1, restCount1, count2, restCount2, count3, restCount3, half, tick, down, hold, up). Il vecchio `SOUNDS` di `cues.js` si toglie; il motore lo usa nel Task 4.
- [ ] **Step 4: `npm test`** (i test di `createCues` già esistenti possono richiedere i nomi nuovi: aggiornarli).
- [ ] **Step 5: Commit** `Mappa dei suoni per ogni momento dell'esercizio`.

---

### Task 4: Motore dei suoni con volume

**Files:** Modify `js/cues.js`; Test `tests/cues.test.js` (estendere `FakeAudioContext` con `createBiquadFilter`, `createDynamicsCompressor`, `createBuffer`, `createBufferSource` e nodi di guadagno che registrano i picchi).

**Interfaces:**
- Consumes: `SOUNDS`, `VIBRATION` (Task 3).
- Produces: `export function scheduleVoices(ctx, destination, voices, startTime): number` (programma le voci sull'orologio audio e restituisce il tempo di fine; serve anche allo strumento di prova); `createCues(env)` con in più `setVolume(v:number):void` (limita a 0–1, non finito → 0.8) e `getVolume():number`.
- Timbri: *campana* = somma di parziali con rapporti 1, 2.76, 5.4 (guadagni 1, 0.5, 0.25) con decadimento esponenziale; *legno* = seno con caduta rapida di altezza (circa a metà in 40 ms) più breve rumore filtrato (≤ 25 ms); *bip* = seno con attacco ~10 ms e rilascio morbido. Catena: voci → guadagno generale (volume) → `DynamicsCompressor` → `destination`.

- [ ] **Step 1: Test che falliscono**: (a) `play('setEnd')` crea più oscillatori (almeno 3 per la campana); (b) `setVolume(0)` poi `play('go')` non crea oscillatori ma la vibrazione parte comunque dove prevista; (c) `setVolume(NaN)`, `(-1)`, `(5)` → `getVolume()` 0.8, 0, 1; (d) `setMuted(true)` non crea oscillatori; (e) nome sconosciuto non lancia errori.
- [ ] **Step 2: Eseguire `node --test tests/cues.test.js`**: falliscono.
- [ ] **Step 3: Implementare** `scheduleVoices` e collegare `play` alla catena generale creata in `unlock()`; il guadagno generale segue `setVolume`.
- [ ] **Step 4: `npm test`** verde.
- [ ] **Step 5: Commit** `Motore dei suoni: campana, legno, bip, volume e compressore`.

---

### Task 5: Volume nelle impostazioni, ciclo a 50 ms, prova di rendering (rilascio v24)

**Files:** Modify `js/storage.js` (`defaultState`, `fillSettings`), `js/ui/settings.js`, `js/app.js` (all'avvio `cues.setVolume(settings.volume/100)`), `js/ui/exercise.js` (`setInterval(handle, 100)` → 50), `style.css` (cursore), `sw.js`, `js/version.js`; Create `tools/audio-check.mjs`; Test `tests/persistence.test.js`.

**Interfaces:** Consumes: `setVolume` (Task 4). Produces: `settings.volume` intero 0–100, predefinito 80.

- [ ] **Step 1: Test che falliscono** in `persistence.test.js`: stato vecchio senza `volume` → 80; `volume` 55 resta 55; 'abc', NaN, -5, 250 → 80 / 80 / 0 / 100 (non numero → 80, numero fuori scala → limitato); un backup importato con `volume` lo conserva.
- [ ] **Step 2: Eseguire `node --test tests/persistence.test.js`**: falliscono.
- [ ] **Step 3: Implementare** `volume` in `defaultState`/`fillSettings`; in `settings.js` un `input type=range` 0–100 sotto "Suoni e vibrazione" ("Volume dei suoni"), al rilascio salva, `ctx.cues.setVolume` e `unlock().then(play('setEnd'))`; `app.js` lo applica all'avvio; ciclo di `exercise.js` a 50 ms.
- [ ] **Step 4: `tools/audio-check.mjs`**: avvia Chrome con `tools/cdp.mjs`, importa `js/cues.js`/`js/sounds.js` dal server locale, per ogni suono renderizza con `OfflineAudioContext` (`scheduleVoices` verso un guadagno 0.8 e compressore) e stampa picco e durata; deve fallire se un suono è silenzioso (picco < 0.01) o ha picco > 0.95. Eseguirlo: tutti i suoni passano.
- [ ] **Step 5: Rilascio**: `npm test` verde, screenshot delle Impostazioni, `palestra-v24` in `sw.js` e `version.js` (`sounds.js` in `ASSETS` già dal Task 3), commit `Suoni più accurati con volume`, push. Dire all'utente che l'ascolto vero va fatto sul telefono e che altezze e volumi si ritoccano dopo il suo parere.

---

### Task 6: Dettagli dell'esercizio – logica e componenti

**Files:** Create `js/details.js` (pura), `js/ui/stats.js` (DOM), `tests/details.test.js`; Modify `sw.js` (`ASSETS`), `style.css` (`.stats`, `.segments`).

**Interfaces:**
- Produces (pura): `detailCells(ex, p, step) → {value:string, label:string}[]` — esercizi a ripetizioni: serie (`p.sets`), ripetizioni (stesso testo dell'intervallo usato da `prescriptionText`, con "per lato" nell'etichetta se l'esercizio è unilaterale), carico (`'4 kg'` con etichetta `'per mano'`, **solo se** `step.kg != null`), recupero (`p.restSec` + ' s'); esercizi a tempo: serie, durata (`'30 s'`), carico se presente, recupero. `setSegments(total:number, done:number, running:boolean) → ('done'|'current'|'todo')[]`.
- Produces (DOM): `statPanel(cells): HTMLElement` (un unico pannello, celle divise da linee sottili, valore in Barlow Condensed grande, etichetta piccola sotto in frase normale); `setProgress(total:number): HTMLElement & {update(done:number, running:boolean):void}` (segmenti + testo "Serie 2 di 3").

- [ ] **Step 1: Test che falliscono** in `details.test.js` (leggere `js/data/exercises.js`/`plans.js` per un esercizio a ripetizioni, uno a tempo e uno unilaterale): numero e ordine delle celle; carico assente quando `step.kg` è `null`; `setSegments(3,1,true)` → `['done','current','todo']`; `(3,0,false)` → tutti `'todo'`; `(3,3,false)` → tutti `'done'`; `done>total` limitato.
- [ ] **Step 2: `node --test tests/details.test.js`**: falliscono.
- [ ] **Step 3: Implementare** le due funzioni pure e i due componenti (le celle della tabella vanno in colonne uguali; il pannello regge 4 celle a 360 px senza andare a capo).
- [ ] **Step 4: `npm test`** verde.
- [ ] **Step 5: Commit** `Dettagli dell'esercizio: logica e componenti`.

---

### Task 7: Dettagli dell'esercizio nelle schermate (rilascio v25)

**Files:** Modify `js/ui/exercise.js` (al posto della riga grigia, `setProgress` aggiornato a ogni cambio serie, "Come si fa" con numeri grandi in condensato, muscoli come etichette), `js/ui/session.js` (a destra di ogni riga: "3 × 8–12" in condensato + etichetta del carico), `js/ui/feedback.js` (schermata del carico: numero condensato grande, tasti − e + grandi, proposta evidenziata), `style.css`, `sw.js`, `js/version.js`.

- [ ] **Step 1: Cablare** `statPanel(detailCells(ex,p,step))` e `setProgress(p.sets)` in `exercise.js`; il numero di serie fatte arriva da `setsDone` già presente.
- [ ] **Step 2: Restyling** delle righe di `session.js` e della schermata di `feedback.js` come da spec (nessun colore nuovo).
- [ ] **Step 3: Verifica a vista** a 412×915 e 360×800 (`tools/shot.mjs` o `tools/cdp.mjs`): esercizio con e senza manubri, a tempo, unilaterale, fase di recupero, schermata del carico; i temi Notte e Neon leggibili.
- [ ] **Step 4: Rilascio**: `npm test` verde, `palestra-v25`, commit `Dettagli dell'esercizio in pannelli strutturati`, push.

---

### Task 8: Obiettivo – dati e calcoli puri

**Files:** Create `js/data/goals.js`, `js/goals.js`, `tests/goals.test.js`; Modify `js/data/schema.js` (validatore dei dati), `sw.js` (`ASSETS`).

**Interfaces:**
- `js/data/goals.js`: `export const GOALS: Record<'TOPINO'|'ROSPOLA', { headline:string, assumptions:string, rows: GoalRow[] }>` con `GoalRow = { id:'calorie'|'peso'|'vita'|'massa'|'forza', label:string, unit:string, low:number, high:number, how:string, tol:number|null }`. Intervalli per 4 settimane / 8 sessioni, da ritoccare con fonti prudenti: `peso` TOPINO +0…+1.0 kg, ROSPOLA −2.0…0 kg; `vita` TOPINO −1…+1 cm, ROSPOLA −2…−0.5 cm; `forza` +5…+15 %; `massa` TOPINO +0.2…+0.5 kg, ROSPOLA +0.1…+0.3 kg (riga non misurabile a casa con precisione: `how` lo dice, risultato "—"); `calorie` calcolata, non fissa (`low/high` vuoti di significato: usare 0). `tol`: peso 1, vita 1, forza 3 (punti %), altre `null`.
- `js/goals.js`: `sessionCalories(durationSec:number, weightKg:number|null) → {low:number, high:number}|null` (kcal = MET × kg × ore, MET 3.5 e 5.0, arrotondate all'intero; `null` senza peso valido); `cycleCalories(profile, cycle|null, weightKg) → {low,high,sessions}|null` (somma delle sessioni del ciclo da `profile.sessions` con `durationSec`); `expectedFor(row, sessionsDone:number, goalSessions:number) → {low,high}` (scala proporzionale, `sessionsDone/goalSessions` limitato a 0–1); `strengthChange(sets:SetLog[], sinceISO:string) → number|null` (variazione % media tra il primo e l'ultimo `kg` per esercizio con almeno due serie col carico dopo `sinceISO`); `judge(row, value:number|null, ready:boolean) → 'presto'|'inLinea'|'sotto'|'sopra'` (`presto` se non pronto o senza valore; dentro `[low−tol, high+tol]` → `inLinea`); `parseMeasure(text:string, kind:'weight'|'waist') → number|null` (accetta la virgola, 1 decimale, rifiuta fuori scala 20–300 / 30–250).

- [ ] **Step 1: Test che falliscono** in `goals.test.js`: `sessionCalories(3600, 70)` → `{low:245, high:350}`; `sessionCalories(3600, null)`, `(3600, 0)`, `(3600, NaN)` → `null`; `cycleCalories` su un profilo con 8 sessioni da 3600 s e peso 70 → `{low:1960, high:2800, sessions:8}`; `expectedFor(row, 4, 8)` dimezza gli estremi; `judge` con valori dentro, sotto, sopra e con `ready=false`; `strengthChange` (due serie 4 kg → 4.4 kg = +10); `parseMeasure('72,5','weight')` → 72.5, `('', …)`, `('0', …)`, `('-3', …)`, `('500', 'weight')`, `('abc', …)` → `null`; validazione di `GOALS`: per ogni profilo e riga `low ≤ high`, `id` unici, testi non vuoti.
- [ ] **Step 2: `node --test tests/goals.test.js`**: falliscono.
- [ ] **Step 3: Implementare** dati e funzioni (i testi dei dati in italiano, tono prudente e neutro; `assumptions`: principiante, 2 sessioni a settimana, alimentazione e sonno adeguati; avviso "sono stime, non un consiglio medico" nei dati).
- [ ] **Step 4: `npm test`** verde.
- [ ] **Step 5: Commit** `Obiettivo: dati degli effetti attesi e calcoli`.

---

### Task 9: Misure nel profilo

**Files:** Modify `js/storage.js` (`defaultProfile`, `fillProfile`, tipo `Profile`), `js/store.js` (se serve un'azione), Create `js/measures.js`; Test `tests/persistence.test.js`, `tests/goals.test.js`.

**Interfaces:** Produces: `profile.measures: {at:'AAAA-MM-GG', weightKg:number, waistCm:number|null}[]` (predefinito `[]`); `addMeasure(profile, {at, weightKg, waistCm}) → profile` in `js/measures.js` (una voce per giorno: la stessa data sostituisce; ordinate per data; `weightKg` e `waistCm` validati come in `parseMeasure`, altrimenti il profilo resta invariato); `measureSpan(measures, cycle|null) → {first, last}|null` (prima e ultima misura entro il ciclo aperto; senza ciclo, su tutte; `null` se meno di una misura).

- [ ] **Step 1: Test che falliscono**: profilo vecchio senza `measures` → `[]` dopo `migrate`/`load`; voci rotte (data non valida, peso testo) scartate, voci buone tenute; `addMeasure` due volte nello stesso giorno sostituisce; ordine per data; peso fuori scala ignorato; `measures` **non** in `SESSION_FIELDS`: `discardSession` non le cancella; esporta/importa le conserva.
- [ ] **Step 2: Eseguire `node --test tests/persistence.test.js tests/goals.test.js`**: falliscono.
- [ ] **Step 3: Implementare**.
- [ ] **Step 4: `npm test`** verde.
- [ ] **Step 5: Commit** `Misure di peso e vita nel profilo`.

---

### Task 10: Schermata e tab Obiettivo (rilascio v26)

**Files:** Create `js/ui/goal.js`; Modify `js/router.js` (`parseRoute` accetta `'goal'`; `TAB_ORDER` = `['home','cycle','goal','medals','tools','settings']`; `DEPTH.goal = 1`), `js/app.js` (`TABS`: voce `{name:'goal', label:'Obiettivo', ico:'target', hash:p=>'#/p/'+p+'/goal'}` dopo "Mese"; "Impostazioni" → label "Opzioni"; modulo registrato), `style.css`, `sw.js` (`ASSETS` con `js/ui/goal.js`, `js/goals.js`, `js/data/goals.js`, `js/measures.js`, `js/details.js`, `js/ui/stats.js` se non già), `js/version.js`, `tests/nav-direction.test.js`, `tests/router.test.js`.

**Interfaces:** Consumes: `GOALS`, `sessionCalories`, `cycleCalories`, `expectedFor`, `strengthChange`, `judge`, `parseMeasure`, `addMeasure`, `measureSpan`. Produces: `mount(root, ctx)` nello stile delle altre schermate.

Struttura (dall'alto, da spec): frase dell'obiettivo; tabella "Cosa aspettarsi in 4 settimane (8 sessioni)" con colonne Atteso / Come lo misuri / Il tuo risultato (a 412 px: una riga per voce impilata, non celle strette); "I tuoi numeri" con campi peso e vita e "Registra" (stesso giorno = sostituisce) e le ultime 5 misure; "Come verificare" in pochi passi numerati; avviso "stime, non consiglio medico". Diciture dei risultati: `inLinea→"In linea"`, `presto→"Ancora presto per dirlo"`, `sotto→"Un po' sotto: contano anche alimentazione e sonno"`, `sopra→"Un po' sopra l'atteso"`, mai rosso. "Pronto" = una misura a inizio ciclo e una dopo ≥ 21 giorni. Senza peso: le calorie mostrano l'invito "Inserisci il tuo peso per vedere le calorie".

- [ ] **Step 1: Test che falliscono**: `parseRoute('#/p/TOPINO/goal')` → `{name:'goal', params:{profile:'TOPINO'}}`; `navDirection` tra `cycle→goal` = `'tab-next'`, `goal→cycle` = `'tab-prev'`, `goal→medals` = `'tab-next'`.
- [ ] **Step 2: Eseguire `node --test tests/router.test.js tests/nav-direction.test.js`**: falliscono.
- [ ] **Step 3: Implementare** route, tab e schermata; per ogni profilo si legge `GOALS[nome]`.
- [ ] **Step 4: Verifica a vista** (412×915 e 360×800): profilo senza misure, con peso, con due misure a 3 settimane, con valore sotto e sopra; sei voci della barra senza tagli; temi Notte e Neon; nessun testo clinico o rosso.
- [ ] **Step 5: Rilascio**: `npm test` verde, `palestra-v26`, commit `Tab Obiettivo con effetti attesi e misure`, push.

---

### Task 11: Armonia grafica (rilascio v27)

**Files:** Modify `style.css` (variabili di scala), `js/ui/home.js`, e per gli spazi/angoli/testo `js/ui/cycle.js`, `medals.js`, `tools.js`, `settings.js`, `goal.js` solo dove serve; `sw.js`, `js/version.js`.

**Interfaces:** Produces: variabili CSS `--sp-1…--sp-5` = 4/8/12/16/24 px, `--r-panel` 18px, `--r-inner` 12px, `--fs-d1…--fs-d4` = 56/40/28/22 px per i titoli, `--fs-body` 17px, `--fs-small` 15px, `--fs-xs` 13px, usate al posto dei valori sparsi.

- [ ] **Step 1: Introdurre le variabili** e sostituire i valori sparsi (`padding`, `gap`, `border-radius`, `font-size`) con la scala più vicina, senza cambiare la struttura.
- [ ] **Step 2: Home**: livello, settimana e mese in un unico pannello "progressi" con linee divisorie (`progressPanel` in `home.js`); restano la card "Prossima" e le due sessioni sopra. Il clic sul mese e "Chiudi il mese" funzionano come prima; un solo elemento in accento pieno per schermata.
- [ ] **Step 3: Altre schermate**: liste di voci imparentate come righe dentro un unico pannello (Impostazioni, Strumenti); stessi angoli e spazi ovunque.
- [ ] **Step 4: Verifica a vista** di tutte le schermate (home, scelta profilo, sessione, esercizio nelle fasi, feedback, celebrazione, medaglie, mese, obiettivo, strumenti, impostazioni) a 412×915 e 360×800, con profilo TOPINO e ROSPOLA e i temi Notte e Neon; controllare che i rilievi di `impeccable` non segnalino problemi nuovi.
- [ ] **Step 5: Rilascio**: `npm test` verde, `palestra-v27`, commit `Armonia grafica: scale uniche e pannello dei progressi`, push.

---

### Task 12: Documenti e memoria

**Files:** Modify `CLAUDE.md` (Stato/Struttura: tab Obiettivo, `js/goals.js`, `js/sounds.js`, `js/details.js`, font Atkinson, regola dati `measures`/`volume`, versione corrente), `HANDOFF.md`, il file di memoria `feedback-grafica-non-ai.md` (aggiungere: font leggibili e armonia) e, se serve, una nota `project-obiettivo-misure` con la decisione "misure personali sul telefono, stime prudenti, nessun tono punitivo"; `MEMORY.md` (una riga per ogni nota nuova).

- [ ] **Step 1: Aggiornare i documenti** e controllare che le versioni scritte coincidano con `sw.js`.
- [ ] **Step 2: `npm test` verde**, commit `Documenti aggiornati`, push.
