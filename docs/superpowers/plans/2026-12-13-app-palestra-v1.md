# App Palestra v1 – Piano di costruzione

> **Per chi esegue:** usare superpowers:subagent-driven-development (consigliato) oppure superpowers:executing-plans, un task alla volta. Gli step usano checkbox (`- [ ]`).

**Obiettivo:** trasformare la PWA "Work in progress" in un'app di allenamento per TOPINO e ROSPOLA, con sessioni guidate, figure animate, segnali sonori e gamification.

**Architettura:** PWA vanilla con moduli ES in `js/`. La logica (tempo, storage, progressione, gamification, player) è in moduli puri e testati con `node --test`; l'interfaccia li usa. Esercizi e schede sono **dati** (`js/data/`). Le figure sono generate da pose (angoli + ossa a lunghezza fissa) e disegnate in SVG.

**Stack:** HTML/CSS/JS vanilla, nessuna dipendenza, nessun build. Test: `node:test` integrato in Node 24 (`package.json` contiene solo `"type":"module"` e lo script `test`).

**Spec:** `docs/superpowers/specs/2026-12-13-app-palestra-design.md`

## Vincoli globali
- UI e commenti in **italiano**; percorsi **relativi** (il sito vive in `/app_palestra/`); niente dipendenze, niente build.
- Ogni nuovo file usato offline va in `ASSETS` di `sw.js` e `CACHE` si incrementa (Task 17; i task intermedi non rilasciano).
- Dati solo in `localStorage`, chiave `palestra`, con campo `version`; **nessun server**; nel repo (pubblico) solo i soprannomi TOPINO/ROSPOLA.
- Nessun salto nelle schede; cardio a basso impatto. **Una sola coppia di manubri condivisa**, regolabile 2–8 kg a braccio; carichi di partenza ≤ 5 kg. "Usa i manubri" ⇔ `startKg` non nullo nella prescrizione.
- Sessione A e B da **55–65 minuti** stimati (incluso il cambio manubri di 2 minuti). "Mese" = **ciclo di 4 settimane** (8 sessioni). Settimana = lun–dom, ora locale.
- Mai punire: nessuna notifica, nessuna serie azzerata senza scudo/messaggio gentile.
- **Sincronizzazione (autorizzata dall'utente):** a ogni parte importante si fa push su **`origin main`**, così l'utente la vede sul telefono (GitHub Pages ripubblica in ~1 minuto). Si lavora direttamente su `main`, con commit piccoli per task. Prima di ogni push: `npm test` verde, nuovi file in `ASSETS` di `sw.js` e `CACHE` incrementata (`palestra-v3`, `v4`, …) perché il telefono prenda la versione nuova, e l'app già online non deve rompersi (se una schermata è a metà, non collegarla alla home). Mai `--force`. Punti di sync: fine dei Task **3, 6, 7, 13, 14, 15, 16, 17** (il Task 3 pubblica `figure.html` per guardare le figure sul telefono); dopo ogni push, dire all'utente cosa guardare.

## Review Focus (casi che la spec non nomina e che possono rompere l'uso)
1. **Confini di settimana/fuso/ora legale:** una sessione domenica alle 23:59, il cambio d'anno, il cambio ora di ottobre non devono spostare la sessione in un'altra settimana (Task 1).
2. **Storage corrotto, vecchio o import di un file sbagliato:** niente crash, niente perdita di dati; il vecchio contenuto resta recuperabile (Task 2).
3. **Telefono in tasca o schermo spento a metà serie:** i timer rallentano; il player calcola dall'orologio, non dai tick, e al ritorno non perde né duplica i segnali (Task 11).
4. **Audio bloccato finché non c'è un tocco, tasto Indietro a metà sessione:** si sblocca all'avvio; la sessione in corso si può riprendere, non si perde (Task 12, 14).
5. **Doppio conteggio XP** (ricarico pagina, "Fatto" premuto due volte, esercizio ripetuto): ogni premio vale una volta sola (Task 9).

---

### Task 1: Base di test e calcolo delle settimane

**Files:** Create `package.json`, `js/time.js`, `tests/time.test.js`.

**Interfaces – Produces** (`js/time.js`):
- `toISODate(d: Date): string` → `'YYYY-MM-DD'` locale.
- `weekStart(d: Date): string` → lunedì della settimana, `'YYYY-MM-DD'`.
- `addWeeks(ws: string, n: number): string` (aritmetica sui giorni di calendario, non sulle ore).
- `weeksBetween(a: string, b: string): number` (b − a in settimane intere).
- `cycleWeeks(startWeek: string): string[]` → 4 lunedì consecutivi.

- [ ] **Step 1: scrivere `tests/time.test.js`** con questi casi (date costruite con `new Date(y, m, d, h, min)`):
  `weekStart(new Date(2026,11,13,23,59)) === '2026-12-07'` (domenica); `weekStart(new Date(2026,11,14,0,0)) === '2026-12-14'`; `weekStart(new Date(2027,0,1)) === '2026-12-28'`; `addWeeks('2026-10-19',1) === '2026-10-26'` (cambio ora); `addWeeks('2026-12-28',1) === '2027-01-04'`; `weeksBetween('2026-12-07','2026-12-28') === 3`; `cycleWeeks('2026-12-07')` ha 4 elementi e l'ultimo è `'2026-12-28'`.
- [ ] **Step 2:** `npm test` (script: `node --test "tests/**/*.test.js"`). Atteso: FAIL (modulo mancante).
- [ ] **Step 3:** implementare `js/time.js` (usare `Date.UTC` solo per l'aritmetica).
- [ ] **Step 4:** `npm test`. Atteso: tutti PASS.
- [ ] **Step 5:** commit `"Base test e funzioni settimana"` (su `main`; nessun push: nulla di visibile).

---

### Task 2: Storage versionato, migrazioni, backup

**Files:** Create `js/storage.js`, `tests/storage.test.js`.

**Interfaces – Produces** (`js/storage.js`), con typedef JSDoc esatti:
```
State   = { version: 1, settings: { lastProfile: string|null, sound: boolean, disclaimerSeen: boolean },
            profiles: { TOPINO: Profile, ROSPOLA: Profile } }
Profile = { planId: string, xp: number, awarded: string[], sessions: SessionLog[], sets: SetLog[],
            medals: Record<string,{tier:string|null, at:string}>,
            weekly: { streak: number, shields: number, lastCountedWeek: string|null },
            cycles: Cycle[], variants: Record<string,number>, loads: Record<string,number>,
            feedback: Record<string,('easy'|'ok'|'hard')[]>, tried: string[], inProgress: InProgress|null }
SessionLog = { id: string, sessionType: 'A'|'B', at: string /*ISO*/, durationSec: number }
SetLog     = { exerciseId: string, sessionId: string, at: string, reps: number|null, seconds: number|null, kg: number|null }
Cycle      = { id: string, startWeek: string, goalSessions: number, personalGoal: string, reward: string,
               closedAt: string|null, trophy: null|'bronze'|'silver'|'gold' }
InProgress = { sessionId: string, sessionType: 'A'|'B', startedAt: string, doneIds: string[], skippedIds: string[], swapDone: boolean }
```
Funzioni: `STORAGE_KEY = 'palestra'`; `CURRENT_VERSION = 1`; `defaultProfile(planId: string): Profile`; `defaultState(): State`; `migrate(raw: unknown): State` (applica le migrazioni da `raw.version` a `CURRENT_VERSION`; versione assente/futura/forma sbagliata → `defaultState()`); `load(storage?: Storage): State`; `save(state: State, storage?: Storage): void`; `exportJson(state: State): string`; `importJson(text: string, storage?: Storage): {ok:true,state:State}|{ok:false,error:string}`.

- [ ] **Step 1: test** (storage finto = oggetto con `getItem/setItem/removeItem` su una Map): `defaultState()` ha `version === 1` e due profili; save→load restituisce lo stesso stato; `migrate({version:0, xp:50})` non lancia; **JSON corrotto**: `load()` ritorna lo stato di default **e** il testo originale è salvato in `'palestra.corrupt'`; **import** con testo non JSON o con `profiles` mancante → `{ok:false}` e lo stato salvato non cambia; import valido → `{ok:true}`, stato sostituito e il precedente copiato in `'palestra.prev'`; `exportJson`→`importJson` round-trip identico.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare. Il modulo non importa nulla dal DOM.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** commit `"Storage versionato con backup"`.

---

### Task 3: Motore delle figure (scheletro + disegno + pagina di revisione)

**Files:** Create `js/figure/skeleton.js`, `js/figure/render.js`, `js/ui/figure-review.js`, `figure.html`, `tools/serve.mjs` (server statico locale, porta 8080), `tools/shot.mjs` (screenshot via Chrome headless: trova `chrome.exe` in `C:\Program Files\Google\Chrome\Application\` o `%LOCALAPPDATA%`; uso: `node tools/shot.mjs <url> <out.png> [larghezza] [altezza]`), `tests/skeleton.test.js`.

**Interfaces – Produces:**
- `skeleton.js`: `BONES = {torso:34, neck:6, head:7, upperArm:17, forearm:16, thigh:23, shin:22, foot:8}`; `Pose = {root:[x,y], torso:deg, neck:deg, L:Limbs, R:Limbs}` con `Limbs = {shoulder:deg, elbow:deg, hip:deg, knee:deg, ankle:deg}` (root = anca; torso assoluto, 0 = busto verticale, positivo = inclinato nel verso di guardia; gli altri angoli sono relativi al segmento padre); `forward(pose): Joints` con punti `{hip, chest, head, L:{elbow,wrist,knee,ankle,toe}, R:{…}}`; `lerpPose(a: Pose, b: Pose, t: number): Pose`; `checkPose(pose: Pose): string[]` → violazioni (qualsiasi giunto fuori da 0..200 × 0..120, o sotto il suolo `y>102` con suolo a `y=100`); lista vuota se ok.
- `render.js`: `FigureSpec = {view:'side'|'front'|'top', poses: Pose[] /*2–3*/, props: Prop[], highlight: string[], arrows: {from:[x,y],to:[x,y]}[], guides: {from:[x,y],to:[x,y]}[]}`; `Prop = {type:'mat'|'chair'|'wall'|'dumbbell', at:[x,y], hand?:'L'|'R'|'both'}`; `createFigure(container: HTMLElement, spec: FigureSpec, opts: {accent: string}): {play(): void, stop(): void, setProgress(t: number): void, destroy(): void}` (viewBox `0 0 200 120`, anima in ping-pong con easing; corpo a manichino con arti spessi arrotondati; muscoli in `highlight` colorati con `accent`; frecce e guide tratteggiate).
- `figure-review.js`: `mountFigureReview(root: HTMLElement): void` → griglia di tutti gli esercizi di `js/data/exercises.js` con pose A e B affiancate, nome e violazioni di `checkPose` in rosso.

- [ ] **Step 1: test `skeleton.test.js`:** per 200 pose casuali (generatore con seme fisso) la distanza tra giunti consecutivi è uguale a `BONES` (±0.001): invarianza delle proporzioni; `lerpPose(a,b,0)` ≡ `a` e `lerpPose(a,b,1)` ≡ `b`; `checkPose` segnala una posa con la caviglia a `y=110` e non segnala una posa in piedi con root `[100,45]` (scegliere gli angoli perché i piedi toccano il suolo).
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare `skeleton.js` (cinematica diretta; nessun DOM).
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** implementare `render.js`, `figure-review.js`, `figure.html` e i due tool. Con un esercizio di prova (squat inline in `figure.html` finché non esistono i dati): `node tools/serve.mjs` in background, `node tools/shot.mjs http://localhost:8080/figure.html out.png` e **guardare l'immagine**: figura riconoscibile, arti arrotondati, nessuna deformazione.
- [ ] **Step 6:** commit `"Motore figure e pagina di revisione"`.
- [ ] **Step 7: sync** – aggiornare `ASSETS`/`CACHE` in `sw.js`, poi `git push origin main`; dire all'utente cosa guardare sul telefono. Da guardare: `…/figure.html` (pagina di revisione, non nel menu).

---

### Task 4: Modello dati degli esercizi e delle schede, con validatori

**Files:** Create `js/data/schema.js`, `js/data/exercises.js` (array vuoto per ora), `js/data/plans.js` (oggetto vuoto), `tests/data.test.js`.

**Interfaces – Produces:**
```
Exercise = { id: string /*kebab*/, name: string, group: 'warmup'|'main'|'core'|'cooldown',
             mode: 'reps'|'time', perSide: boolean, tags: string[] /* es. 'jump','dumbbell','chair','wall' */,
             muscles: string[], cues: [string,string,string], mistakes: string[] /*1–2*/,
             easier: string|null, harder: string|null,
             tempo: [number,number,number] /*s: discesa,pausa,salita; default [3,1,1]*/,
             variants?: { id: string, name: string, figure: FigureSpec }[] /*livelli di difficoltà, dal più facile*/,
             figure: FigureSpec }
Prescription = { exerciseId: string, sets: number, reps?: [number,number], seconds?: number,
                 restSec: number, startKg: number|null }
Plan = { id: string, profile: 'TOPINO'|'ROSPOLA', sessions: { id:'A'|'B', title: string,
         blocks: { warmup: Prescription[], first: Prescription[], second: Prescription[], cooldown: Prescription[] },
         dumbbellPart: 'first'|'second' }[] }
```
`schema.js` esporta: `SWAP_MIN = 2`, `partMinutes(items: Prescription[], byId): number`, `validateExercise(e: Exercise): string[]` (errori; vuoto se ok: 3 cue esatte, 1–2 errori comuni, ≥2 pose, `checkPose` pulito su tutte le pose, `mode==='reps'` ⇒ nessun `seconds` nelle schede), `validatePrescription(p: Prescription, ex: Exercise): string[]`, `validatePlan(plan: Plan, byId: Record<string,Exercise>): string[]`, `estimateMinutes(session: Plan['sessions'][number], byId: Record<string,Exercise>): number` (= somma dei 4 blocchi in secondi + `SWAP_MIN` × 60, arrotondata ai minuti). Stima di una parte: per prescrizione `sets × (lavoro × (perSide?2:1) + restSec)` + 15 s di transizione; lavoro = `seconds` oppure ripetizione media × somma del tempo (`tempo`); minuti arrotondati.

- [ ] **Step 1: test `data.test.js`:** `validateExercise` rifiuta un esercizio con 2 cue, con 0 errori comuni, con 1 sola posa, con giunto fuori dal suolo; accetta uno valido costruito a mano; `partMinutes` di una sola prescrizione `sets:3, reps:[10,10], tempo [3,1,1], restSec:60` vale `round((3*(50+60)+15)/60) = 6`; `estimateMinutes` di una sessione con quella prescrizione in `first` e tutto il resto vuoto vale `round((345+120)/60) = 8`; i test sull'intero catalogo (`EXERCISES` senza id duplicati e tutti validi) e sulle schede (`PLANS`, vedi Task 7) iterano sui dati e per ora passano su array vuoto.
- [ ] **Step 2:** `npm test`. Atteso: FAIL (`schema.js` mancante).
- [ ] **Step 3:** implementare `schema.js` e i file dati vuoti.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** commit `"Modello dati esercizi e schede"`.

---

### Task 5: Catalogo, parte 1 – riscaldamento, core/postura, defaticamento (21 esercizi)

**Files:** Modify `js/data/exercises.js`; Modify `tests/data.test.js`.

**Interfaces – Consumes:** tipo `Exercise` (Task 4), `FigureSpec` (Task 3). **Produces:** `EXERCISES: Exercise[]` con questi id e gruppo:
- warmup: `gatto-cammello`, `cerchi-spalle`, `libro-aperto`, `angeli-pavimento`, `marcia-sul-posto`, `cerchi-anca`, `attivazione-glutei`
- core: `chin-tuck`, `plank`, `dead-bug`, `crunch-lento`, `plank-laterale`, `alzate-gambe`, `bicycle-crunch`, `russian-twist`
- cooldown: `stretch-petto`, `stretch-collo`, `posizione-bambino`, `stretch-quadricipiti`, `stretch-glutei`, `stretch-schiena`

Regole di contenuto (dalla spec): `chin-tuck` sdraiato, **senza carico e senza fatica**, cue che dicano di non forzare il collo; `stretch-collo` lievissimo (nessuna spinta con la mano); `plank-laterale` e `perSide` dove serve (`plank-laterale`, `libro-aperto`, `stretch-quadricipiti`, `stretch-glutei`); gli esercizi a tempo usano `mode:'time'`.

- [ ] **Step 1: test:** in `data.test.js`, per ognuno dei 21 id: presente con il gruppo giusto; `chin-tuck` ha tag `'neck-safe'` e nessun `dumbbell`; `plank-laterale` ha `perSide === true`.
- [ ] **Step 2:** `npm test`. Atteso: FAIL (id mancanti).
- [ ] **Step 3:** scrivere le voci (nome, muscoli, 3 cue, 1–2 errori comuni, easier/harder, pose in angoli). Le pose: 2 pose per esercizio (3 dove il ciclo lo richiede).
- [ ] **Step 4:** `npm test` PASS; poi `node tools/shot.mjs http://localhost:8080/figure.html figure-1.png 1200 2400` e **guardare l'immagine**: confrontare **ogni** figura con i suoi cue (schiena in linea, ginocchia sopra i piedi, mento rientrato, ecc.). Correggere le pose sbagliate e ripetere fino a che tutte sono corrette.
- [ ] **Step 5:** commit `"Catalogo esercizi: riscaldamento, core, defaticamento"`.

---

### Task 6: Catalogo, parte 2 – esercizi principali (25 esercizi)

**Files:** Modify `js/data/exercises.js`, `tests/data.test.js`.

**Produces** (gruppo main): `floor-press`, `piegamenti`, `alzate-laterali`, `shoulder-press-seduto`, `tricipiti-sopra-testa`, `dip-sedia`, `rematore-un-braccio`, `ytw-prono`, `alzate-posteriori`, `curl-bicipiti`, `curl-martello`, `squat-goblet`, `squat-corpo-libero`, `stacco-rumeno`, `ponte-glutei`, `affondo-indietro`, `donkey-kick`, `fire-hydrant`, `marcia-veloce`, `mountain-climber`, `squat-raggiungimento`, `squat-sumo`, `rematore-due-manubri`, `kickback-tricipiti`, `affondo-bulgaro`.

Regole: `piegamenti` ha `variants` in quest'ordine: `inclinati-sedia`, `ginocchia`, `standard` (il primo livello deve essere davvero facile: è la parte "quick win" per TOPINO); `floor-press` è sdraiato sul tappetino con i manubri; `dip-sedia` e `affondo-bulgaro` hanno nei cue la frase **"sedia contro il muro"** e il tag `'chair'`; nessun esercizio ha il tag `'jump'`; `rematore-un-braccio`, `affondo-indietro`, `affondo-bulgaro` hanno `perSide:true`; `ytw-prono` e `alzate-laterali` hanno tag `'dumbbell'` e `startKg` ≤ 2 nelle schede (vedi Task 7); i movimenti ritmici (`marcia-veloce`, `mountain-climber`, `squat-raggiungimento`) sono `mode:'time'`.

- [ ] **Step 1: test:** (tag: `squat-goblet`, `curl-*`, `floor-press` e simili hanno `dumbbell`; `ponte-glutei` ha `dumbbell-optional`; `squat-corpo-libero` nessuno) i 25 id esistono con gruppo `main`; `piegamenti.variants.map(v=>v.id)` ≡ `['inclinati-sedia','ginocchia','standard']`; per `dip-sedia` e `affondo-bulgaro` almeno un cue include `'muro'`; nessun esercizio ha tag `'jump'`.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** scrivere le voci come nel Task 5 (le figure con manubri usano il prop `dumbbell` attaccato al polso).
- [ ] **Step 4:** `npm test` PASS; screenshot di `figure.html` e controllo visivo di ogni figura contro i suoi cue (floor press: gomiti a ~45°, manubri sopra il petto; squat: ginocchia sopra i piedi, schiena neutra; bulgaro: piede posteriore sulla sedia, ecc.). Correggere e ripetere.
- [ ] **Step 5:** commit `"Catalogo esercizi: principali"`.
- [ ] **Step 6: sync** – aggiornare `ASSETS`/`CACHE` in `sw.js`, poi `git push origin main`; dire all'utente cosa guardare sul telefono. Da guardare: `…/figure.html` con tutte le figure.

---

### Task 7: Le due schede del mese 1 (con una sola coppia di manubri)

**Files:** Modify `js/data/plans.js`, `tests/data.test.js`.

**Produces:** `PLANS: { TOPINO: Plan, ROSPOLA: Plan }`, ciascuno con `id: 'ciclo-1'` e le sessioni A e B. Id per blocco (ordine = ordine in sessione):
- **TOPINO A** (`dumbbellPart:'first'`) – warmup `gatto-cammello, cerchi-spalle, libro-aperto, angeli-pavimento`; first `floor-press, alzate-laterali, shoulder-press-seduto, tricipiti-sopra-testa`; second `piegamenti, dip-sedia, chin-tuck, plank, dead-bug`; cooldown `stretch-petto, stretch-collo, posizione-bambino`.
- **TOPINO B** (`'second'`) – warmup come A; first `ponte-glutei, squat-corpo-libero, crunch-lento, plank-laterale, alzate-gambe`; second `rematore-un-braccio, ytw-prono, alzate-posteriori, curl-bicipiti, curl-martello`; cooldown `stretch-quadricipiti, stretch-glutei, stretch-schiena`.
- **ROSPOLA A** (`'second'`) – warmup `marcia-sul-posto, cerchi-anca, attivazione-glutei`; first `donkey-kick, fire-hydrant, marcia-veloce, mountain-climber, squat-raggiungimento, plank, bicycle-crunch, alzate-gambe`; second `squat-goblet, ponte-glutei, affondo-indietro, stacco-rumeno`; cooldown `stretch-quadricipiti, stretch-glutei, posizione-bambino`.
- **ROSPOLA B** (`'first'`) – warmup `marcia-sul-posto, cerchi-spalle, cerchi-anca`; first `squat-sumo, rematore-due-manubri, shoulder-press-seduto, curl-bicipiti, kickback-tricipiti`; second `piegamenti, affondo-bulgaro, marcia-veloce, mountain-climber, squat-raggiungimento, dead-bug, plank-laterale, russian-twist`; cooldown `stretch-petto, stretch-schiena, posizione-bambino`.

Parametri (dalla spec; il resto lo sceglie chi implementa): TOPINO ripetizioni 8–12, recupero 60–90 s, discesa lenta, 3 serie sui principali; ROSPOLA ripetizioni 12–20, recupero 30–45 s; cardio `mode:'time'` 40 s lavoro, 15 s recupero, 2 giri. `startKg` non nullo **solo** nella parte `dumbbellPart` e solo per esercizi con tag `dumbbell` o `dumbbell-optional`: 2–3 per spalle/braccia, 4–5 per squat/stacchi/ponte, `ytw-prono` ≤ 2, tutti ≤ 5; `ponte-glutei` ha `startKg` nullo nella scheda di TOPINO e non nullo in quella di ROSPOLA.

- [ ] **Step 1: test** (in `data.test.js`): `validatePlan` senza errori per i due piani; gli id per blocco coincidono **esattamente** con l'elenco sopra (inclusi `dumbbellPart`); `estimateMinutes` di ogni sessione ∈ [55, 65]; per blocco: warmup 6–10, ogni parte 17–27, cooldown 3–7 minuti; per ogni lettera e per ogni parte (`first`, `second`) la differenza di durata tra TOPINO e ROSPOLA ≤ 4 minuti; **regola dei manubri condivisi:** per ogni lettera, in `first` esattamente **uno** dei due profili ha prescrizioni con `startKg` non nullo, lo stesso vale per `second`, e i due profili hanno i manubri in parti diverse; nessun `startKg` in warmup, cooldown o nella parte senza manubri; nessuna prescrizione con tag `'jump'`; ogni `startKg` ≤ 5; `ytw-prono` ≤ 2; ogni esercizio con tag `dumbbell` ha `startKg` non nullo in ogni scheda dove compare.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** scrivere le schede e tarare serie/recuperi finché durata e bilanciamento passano.
- [ ] **Step 4:** `npm test` PASS.
- [ ] **Step 5:** commit `"Schede TOPINO e ROSPOLA, ciclo 1"`.
- [ ] **Step 6: sync** – aggiornare `ASSETS`/`CACHE` in `sw.js`, poi `git push origin main`; dire all'utente cosa guardare sul telefono. (Nessun cambiamento visibile nell'app: solo dati.)

---

### Task 8: Progressione

**Files:** Create `js/progression.js`, `tests/progression.test.js`.

**Interfaces – Consumes:** `Exercise`, `Prescription`. **Produces:**
```
Step = { reps: number, tempo: 0|1|2 /*0 normale, 1 discesa lenta [4,1,1], 2 lenta + pausa [4,2,1]*/, variant: number, kg: number|null }
nextStep(ex: Exercise, p: Prescription, cur: Step): Step|null
prevStep(ex: Exercise, p: Prescription, cur: Step): Step|null
suggestion(history: ('easy'|'ok'|'hard')[], ex, p, cur): {kind:'up'|'down'|'stay', to: Step|null}
```
Scala di salita in ordine: ripetizioni (+1 fino a `p.reps[1]`) → tempo (+1, ripetizioni a `p.reps[0]`) → variante (+1, tempo 0, ripetizioni a `p.reps[0]`) → kg (+1, massimo 8, solo se l'esercizio ha tag `'dumbbell'`; ripetizioni a `p.reps[0]`, tempo 0) → `null`. `prevStep` è l'inverso. `suggestion`: due `'easy'` consecutivi alla fine della storia → `up` (se `nextStep` non è nullo); un `'hard'` come ultimo → `down`; altrimenti `stay`.

- [ ] **Step 1: test:** `piegamenti` a `{reps:12,tempo:0,variant:0,kg:null}` con `reps:[8,12]` → `nextStep` = `{reps:8,tempo:1,variant:0,kg:null}`; a tempo 2 e variante 0 → `{reps:8,tempo:0,variant:1}`; all'ultima variante → `null`; `curl-bicipiti` a `kg:8, reps 12, tempo 2` → `null`; `prevStep(nextStep(x)) ≡ x` per un caso di ogni livello; `suggestion(['ok','easy','easy'],…).kind === 'up'`; `suggestion(['easy','hard'],…).kind === 'down'`; `suggestion(['easy'],…).kind === 'stay'`.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare (funzioni pure).
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** commit `"Logica di progressione"`.

---

### Task 9: Gamification – XP, livelli, serie settimanale (idempotente)

**Files:** Create `js/gamification.js`, `tests/gamification.test.js`.

**Interfaces – Consumes:** `Profile` (Task 2), `weekStart`, `addWeeks`, `weeksBetween` (Task 1). **Produces:**
```
XP = { set: 10, exercise: 20, feedback: 5, session: 100, week: 50 }
levelForXp(xp: number): { level: number, into: number, needed: number }   // livello 1 parte da 0; per salire dal livello n servono 100 + 50*n XP
titleForLevel(profile: 'TOPINO'|'ROSPOLA', level: number): string          // titolo divertente, uno per livello fino al 10; oltre, l'ultimo + " ★"
awardExercise(p: Profile, e: { sessionId: string, exerciseId: string, setsDone: number, feedback: 'easy'|'ok'|'hard'|null, kg: number|null, at: Date }): { profile: Profile, gained: number }
awardSession(p: Profile, e: { sessionId: string, sessionType: 'A'|'B', at: Date, durationSec: number }): { profile: Profile, gained: number }
weekStatus(p: Profile, ws: string): { A: boolean, B: boolean, complete: boolean }
```
Regole: `awardExercise` dà `10*setsDone + 20 + (feedback? 5 : 0)` **una sola volta** per coppia (`sessionId`, `exerciseId`), segnata in `p.awarded` con chiave `'ex:'+sessionId+':'+exerciseId`; un esercizio fatto da solo usa `sessionId = 'solo:' + ISO` e dà XP ma non conta come sessione; aggiorna `tried`, `feedback`, `loads`. `awardSession` dà 100 una volta per `sessionId` (chiave `'se:'+sessionId`), registra la `SessionLog` e, **quando completa la settimana** (A e B entrambe fatte nella stessa `weekStart`), +50 una volta per settimana (chiave `'wk:'+ws`) e aggiorna `weekly`: sia `L` = `lastCountedWeek` e `W` la settimana completata; `gap = weeksBetween(L, W)` (con `L` nullo = nessuna serie); `gap===1` → `streak+1`; `gap===2` **e** `shields>0` → `shields−1`, `streak+1` (lo scudo copre la settimana mancata); altrimenti `streak=1`; poi se `streak % 4 === 0` → `shields = min(1, shields+1)`; `lastCountedWeek = W`. Le funzioni non mutano l'input.

- [ ] **Step 1: test:** `levelForXp(0)` = `{level:1, into:0, needed:150}`; `levelForXp(150)` = `{level:2, into:0, needed:200}`; `awardExercise` con 3 serie e feedback → +55, chiamata **due volte** con gli stessi id → seconda volta `gained === 0` e `xp` invariato; esercizio con `sessionId 'solo:…'` non crea `SessionLog`; `awardSession` ripetuta con lo stesso id → `gained 0`; A e B nella stessa settimana → la seconda sessione dà 100+50; A domenica 23:59 e B lunedì successivo **non** completano la settimana; streak: settimane consecutive 1,2,3; saltare una settimana con scudo → streak continua e scudo a 0; saltare senza scudo → streak a 1; la quarta settimana consecutiva assegna uno scudo (massimo 1).
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare (immutabile: copiare il profilo).
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** commit `"Gamification: XP, livelli, serie settimanale"`.

---

### Task 10: Gamification – medaglie, cicli, trofei, premi, riepilogo

**Files:** Modify `js/gamification.js`, `tests/gamification.test.js`.

**Produces:**
```
MEDALS: { id: string, name: string, criterion: string, tiers: string[]|null }[]
   // ids: 'first-session'; 'sessions' [bronze:5, silver:10, gold:25]; 'perfect-week'; 'streak' [bronze:2, silver:4, gold:8 settimane];
   //      'cycle-complete'; 'variant-up' (primo salto di variante di un esercizio); 'new-max-load' (kg massimo di un esercizio supera lo storico); 'explorer' (`tried` contiene tutti gli id principali della scheda)
evaluateMedals(p: Profile, allMainIds: string[], now: Date): { profile: Profile, newMedals: { id: string, tier: string|null }[] }
startCycle(p: Profile, o: { startWeek: string, goalSessions?: number /*8*/, personalGoal: string, reward: string }): Profile
cycleProgress(p: Profile, c: Cycle): { done: number, goal: number }       // sessioni (non esercizi singoli) con `at` nelle 4 settimane del ciclo
closeCycle(p: Profile, cycleId: string, now: Date): { profile: Profile, trophy: 'bronze'|'silver'|'gold' }
cycleSummary(p: Profile, c: Cycle): string      // testo copiabile "Dati per la nuova scheda"
UNLOCKS: { level: number, kind: 'theme'|'title'|'frame', id: string, name: string }[]   // premi in-app, almeno 3, a partire dal livello 2
unlockedAt(level: number): typeof UNLOCKS
```
Regole: `evaluateMedals` non riassegna una medaglia già posseduta allo stesso tier e dà solo l'upgrade di tier; trofeo: ≥100 % dell'obiettivo → `gold`, ≥75 % → `silver`, altrimenti `bronze` (scelta del progettista: non si resta mai senza trofeo); `closeCycle` imposta `closedAt` e `trophy` e **non** può essere richiamata due volte sullo stesso ciclo (la seconda restituisce lo stesso trofeo senza modificare nulla); `cycleSummary` include: nome del ciclo, sessioni fatte/obiettivo, obiettivo personale e premio, per ogni esercizio l'ultimo feedback e il massimo kg, le variazioni di variante.

- [ ] **Step 1: test:** 5 sessioni → medaglia `sessions` tier `bronze`; la 10ª → upgrade a `silver` (e `newMedals` contiene solo l'upgrade); streak 4 → `streak` `silver`; `cycleProgress` non conta una sessione del lunedì successivo alla quarta settimana; `closeCycle` con 8/8 → `gold`, 6/8 → `silver`, 2/8 → `bronze`; chiamata doppia → stesso trofeo, `closedAt` invariato; `cycleSummary` contiene l'obiettivo personale e `'ciclo'`; `unlockedAt(1)` vuoto e `unlockedAt(3).length ≥ 1`.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare (immutabile).
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** commit `"Gamification: medaglie, cicli e trofei"`.

---

### Task 11: Motore del player (serie, ripetizioni guidate, recupero)

**Files:** Create `js/player.js`, `tests/player.test.js`.

**Interfaces – Consumes:** `Exercise`, `Prescription`, `Step` (Task 8). **Produces:**
```
createPlayer(ex: Exercise, p: Prescription, o: { now: () => number, guided: boolean, step?: Step }): Player
Player = { start(): void, pause(): void, resume(): void, skip(): void,           // skip = salta recupero o serie
           markSetDone(): void,                                                  // modalità manuale: "Fatto"
           tick(): PlayerEvent[],                                                // calcola dall'orologio (now), mai dal numero di tick
           state(): { phase: 'ready'|'work'|'rest'|'switchSide'|'done', set: number, sets: number,
                      side: 'L'|'R'|null, rep: number, repPhase: 'down'|'hold'|'up'|null, remainingMs: number } }
PlayerEvent = { type: 'repPhase'|'rep'|'last3'|'setEnd'|'restStart'|'restEnd'|'switchSide'|'done', set?: number, rep?: number }
```
Comportamento: **guidato** (`mode 'reps'`): ogni ripetizione dura la somma di `tempo` (con `step.tempo`: 1 = `[4,1,1]`, 2 = `[4,2,1]`); eventi `repPhase` a ogni fase e `rep` a fine ripetizione; la serie finisce dopo `reps[1]` ripetizioni (`reps[1]` è il target mostrato; chi fa meno preme "Fatto" → `markSetDone`). **A tempo:** conto alla rovescia di `seconds`, evento `last3` per ciascuno degli ultimi 3 secondi, `setEnd` a zero. `perSide`: ogni serie si fa prima `L` poi `R` con `switchSide` in mezzo. Dopo ogni serie parte il recupero `restSec` (non dopo l'ultima serie); `restEnd` quando finisce; `done` dopo l'ultima serie. `pause`/`resume` spostano gli istanti, non perdono tempo di lavoro. Se `tick()` viene chiamato dopo un salto di tempo (es. 40 s dopo), emette **tutti** gli eventi che sarebbero scattati, in ordine e **una sola volta ciascuno**.

- [ ] **Step 1: test** (orologio finto controllato dal test): 3 serie a tempo da 30 s con recupero 20 s → sequenza di eventi attesa `last3×3, setEnd, restStart, restEnd, …, done`; con `now` avanzato di colpo di 200 s e un solo `tick()` si ottengono gli stessi eventi, nello stesso ordine, **senza duplicati**; chiamare `tick()` due volte con lo stesso `now` → la seconda lista è vuota; guidato 10 ripetizioni a `[3,1,1]` → 10 eventi `rep` e `setEnd` al 50° secondo; `pause` per 60 s non cambia `remainingMs`; `perSide` produce `switchSide` tra `L` e `R` e il recupero solo dopo `R`; `skip()` durante il recupero emette `restEnd`; nessun recupero dopo l'ultima serie.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare come macchina a stati pura: il tempo trascorso è `now() − t0 − pausato` e gli eventi sono calcolati confrontando la fase precedente e quella attuale.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** commit `"Player: serie, tempi e recuperi"`.

---

### Task 12: Segnali (audio, vibrazione, schermo acceso)

**Files:** Create `js/cues.js`, `tests/cues.test.js`.

**Interfaces – Consumes:** `PlayerEvent` (Task 11). **Produces:**
```
cueForEvent(ev: PlayerEvent): 'tick'|'beep3'|'setEnd'|'restEnd'|'fanfare'|'phase'|null
createCues(env?: { AudioContext?: any, navigator?: any }): { unlock(): Promise<void>, play(name: string): void, setMuted(m: boolean): void,
                                                                wake(): Promise<void>, release(): Promise<void> }
```
Mappa: `last3 → 'beep3'`, `setEnd → 'setEnd'` (doppio beep + vibrazione), `restEnd → 'restEnd'`, `rep → 'tick'`, `repPhase → 'phase'` (suono più leggero), `done → 'fanfare'` (la fanfara di fine sessione la suona anche la schermata di celebrazione), altri → `null`. Suoni sintetizzati con `OscillatorNode` (nessun file). `unlock()` crea/riprende l'`AudioContext` e va chiamato dentro un tocco (**policy di Android**); `play` prima di `unlock` non lancia errori; `wake()` usa `navigator.wakeLock.request('screen')` e lo richiede di nuovo su `visibilitychange`; se l'API manca, non fa nulla.

- [ ] **Step 1: test:** `cueForEvent` per ogni tipo; con ambiente finto: `play('beep3')` dopo `setMuted(true)` non crea oscillatori; prima di `unlock()` non lancia; `unlock()` chiama `resume()` sul contesto sospeso; `wake()` senza `navigator.wakeLock` si risolve senza errori.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** commit `"Segnali sonori, vibrazione e wake lock"`.

---

### Task 13: Guscio dell'app, scelta profilo e home

**Files:** Modify `index.html`, `style.css`; Create `js/app.js`, `js/router.js`, `js/store.js`, `js/ui/profile-pick.js`, `js/ui/home.js`, `js/ui/disclaimer.js`, `tests/router.test.js`.

**Interfaces – Produces:**
- `router.js`: `parseRoute(hash: string): {name: string, params: Record<string,string>, query: Record<string,string>}` per: `#/` → `pick`; `#/p/TOPINO` → `home`; `#/p/TOPINO/s/A` → `session`; `#/p/TOPINO/e/floor-press?from=A` → `exercise`; `#/p/TOPINO/medals`, `/tools`, `#/settings`, `#/figure`; profilo sconosciuto o hash vuoto → `pick`. `startRouter(render: (route) => void): void`.
- `store.js`: `getState(): State`; `update(fn: (s: State) => State): void` (salva con `save` dopo ogni modifica; tiene lo stato in memoria).
- Ogni schermata: `mount(root: HTMLElement, ctx: {route, store, nav: (hash)=>void, cues}): void`.
- Stile: sfondo `#111827`, colore profilo (TOPINO `#f59e0b` ambra, ROSPOLA `#ec4899` rosa) come variabile CSS `--accent` su `body`; tocchi ≥ 48 px, testi grandi, leggibili a 1–2 m.

- [ ] **Step 1: test router** (`parseRoute` sui casi sopra; `#/p/PIPPO` → `pick`).
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** implementare `router.js`, poi gli altri file: **pick** mostra i due profili e, se `settings.lastProfile` è valorizzato, va direttamente alla home di quel profilo; **home** mostra `Ciao NOME · Lv n` con barra XP (`levelForXp`, `titleForLevel`), serie settimanale, avanzamento del ciclo (`cycleProgress`; se non c'è un ciclo mostra "Inizia il mese"), le due sessioni con titolo e durata stimata (`estimateMinutes`), "Prossima" evidenziata (alternanza A→B in base all'ultima `SessionLog`), una riga "In coppia: fate la stessa sessione insieme" accanto alla "Prossima"; accessi a Strumenti, Medaglie, Impostazioni, Cambia profilo; se `inProgress` esiste, un riquadro "Riprendi sessione"; `disclaimer` al primo avvio: "Se senti dolore, fermati. Questa app non è consulenza medica." (`disclaimerSeen`).
- [ ] **Step 4:** `npm test` PASS; `node tools/serve.mjs` + screenshot a 412×915 di pick e home per entrambi i profili (`tools/shot.mjs` con hash nell'URL): verificare layout, colori, nessuno scroll orizzontale; testare il tasto Indietro tra le schermate.
- [ ] **Step 5:** commit `"Guscio app, scelta profilo, home"`.
- [ ] **Step 6: sync** – aggiornare `ASSETS`/`CACHE` in `sw.js`, poi `git push origin main`; dire all'utente cosa guardare sul telefono. Da guardare: scelta profilo e home (primo cambiamento visibile).

---

### Task 14: Sessione, esercizio singolo, feedback, ripresa

**Files:** Create `js/ui/session.js`, `js/ui/exercise.js`, `js/ui/feedback.js`; Modify `style.css`.

**Interfaces – Consumes:** player (Task 11), cues (Task 12), figure (Task 3), progression (Task 8), gamification (Task 9), store (Task 13). **Produces:**
- Route `session`: lista dei 4 blocchi (Riscaldamento, **Parte 1** e **Parte 2** con etichetta "con manubri"/"senza manubri" da `dumbbellPart`, Defaticamento) con gli esercizi (nome, serie×rip o tempo, spunta se fatto); pulsante **"Inizia sessione"** (crea `inProgress` con `sessionId = 'se-' + ISO`, **sblocca l'audio** e lo schermo acceso nel tocco, apre il primo esercizio non fatto); ogni riga è **toccabile per fare quell'esercizio da solo** (`solo`, senza `inProgress`); in sessione, la barra mostra "esercizio n/N" e "Salta".
- Route `exercise`: figura animata (`createFigure`, 2 pose + frecce), titolo, serie×rip o tempo, grande contatore/timer, fase (`down/hold/up`), 3 cue, errori comuni, varianti più facile/più difficile; pulsanti **Avvia/Pausa/Salta**; toggle **Guidato/Manuale** (predefinito guidato per `reps`); recupero con **+15 s** e Salta; un `setInterval(100 ms)` chiama `player.tick()` e passa gli eventi a `cueForEvent` → `cues.play`; al ritorno dalla pagina in background (`visibilitychange`) fa subito `tick()`.
- **Cambio manubri:** finita la parte 1 (esercizi fatti o saltati) e prima della parte 2, schermata "Cambio manubri" con: chi prende i manubri, il primo esercizio con manubri della parte dopo e i kg di partenza (quelli salvati in `loads`, altrimenti `startKg`), pulsante **"Pronto"** che imposta `inProgress.swapDone = true`. Nessuna attesa automatica: un cambio saltato non blocca la sessione.
- `feedback.js`: dopo l'ultimo set: "Com'è andata?" Facile/Giusto/Troppo duro + kg usati (solo tag `dumbbell`); chiama `awardExercise` e mostra, se `suggestion` ≠ `stay`, il suggerimento "Salire a …?" / "Scendere a …?" con Accetta/Ignora (accettare aggiorna `variants`/`loads`).
- Dopo l'ultimo esercizio della sessione: chiama `awardSession` + `evaluateMedals` e va alla celebrazione (Task 15). `Indietro` a metà sessione non perde nulla: `inProgress` resta in `store` e la home propone "Riprendi sessione".

- [ ] **Step 1:** (nessun test unitario nuovo: la logica è già testata) scrivere un test di helper puro in `tests/session.test.js`: `nextPending(session, inProgress): string|null` (primo id non fatto né saltato, nell'ordine warmup → first → second → cooldown; `null` se finiti) e `needsSwap(session, inProgress): boolean` (vero quando tutti gli id di `first` sono fatti o saltati, `swapDone` è falso e resta almeno un esercizio in `second`), esportati da `js/ui/session.js`; casi: nessuno fatto → primo; primo fatto e secondo saltato → terzo; tutti → `null`; `needsSwap` falso a metà della parte 1, vero a fine parte 1, falso dopo `swapDone = true` e falso se `second` è vuoto.
- [ ] **Step 2:** `npm test`. Atteso: FAIL; poi implementare gli schermi.
- [ ] **Step 3:** `npm test` PASS. Verifica manuale con Chrome (`tools/serve.mjs`, emulazione 412×915): far partire `floor-press` da solo, controllare beep e fine serie, recupero, feedback e XP aggiornati nella home; cambiare scheda con il tasto Indietro a metà sessione e verificare "Riprendi sessione"; sospendere la scheda (`visibilitychange` simulato) e verificare che il timer sia corretto al ritorno.
- [ ] **Step 4:** commit `"Sessione ed esercizio guidati"`.
- [ ] **Step 5: sync** – aggiornare `ASSETS`/`CACHE` in `sw.js`, poi `git push origin main`; dire all'utente cosa guardare sul telefono. Da guardare: far partire un esercizio da solo e una sessione intera.

---

### Task 15: Gamification in interfaccia – celebrazione, bacheca, ciclo mensile

**Files:** Create `js/ui/celebration.js`, `js/ui/medals.js`, `js/ui/cycle.js`, `js/ui/confetti.js`; Modify `js/ui/home.js`, `style.css`.

**Produces:**
- `celebration`: dopo la sessione, suono `fanfare`, coriandoli (canvas leggero, durata ≤ 3 s, rispetta `prefers-reduced-motion`), riepilogo (XP guadagnati, durata, medaglie nuove con nome e tier, salita di livello e relativo sblocco da `unlockedAt`, serie settimanale).
- `medals` (route `medals`): griglia di tutte le `MEDALS`, bloccate in grigio con il criterio visibile, tier attuale evidenziato, e sezione "Premi sbloccati" (`UNLOCKS`: i temi si applicano con `data-theme` su `body`).
- `cycle`: schermata "Inizia il mese" (obiettivo sessioni predefinito 8, obiettivo personale in testo libero, premio reale in testo libero → `startCycle` con `startWeek = weekStart(oggi)`); in home la barra "n/8"; a fine ciclo (oggi ≥ ultima settimana + 7 giorni, o ciclo completo) un riquadro "Chiudi il mese" → `closeCycle` → cerimonia con trofeo, premio scelto e **`cycleSummary` con pulsante "Copia dati per la nuova scheda"** (`navigator.clipboard`); dopo la cerimonia propone un nuovo ciclo.
- Messaggio gentile (mai di colpa) se una settimana è stata saltata.

- [ ] **Step 1: test** dei puri helper in `tests/cycle-ui.test.js`: `cycleState(cycle: Cycle|null, today: Date): 'none'|'active'|'ended'` (`'ended'` se oggi ≥ lunedì della 5ª settimana, o `closedAt` non nullo → `'none'`); casi: nessun ciclo → `none`; oggi nella 3ª settimana → `active`; 2026-12-07 ciclo, oggi 2027-01-05 → `ended`.
- [ ] **Step 2:** `npm test`. Atteso: FAIL; implementare `cycleState` in `js/ui/cycle.js` e le schermate.
- [ ] **Step 3:** `npm test` PASS; verifica manuale: finire una sessione e vedere celebrazione e XP; sbloccare una medaglia; creare un ciclo e chiuderlo (usare la console del browser per simulare la data); controllare i coriandoli a 412 px e con `prefers-reduced-motion`.
- [ ] **Step 4:** commit `"Gamification in interfaccia"`.
- [ ] **Step 5: sync** – aggiornare `ASSETS`/`CACHE` in `sw.js`, poi `git push origin main`; dire all'utente cosa guardare sul telefono. Da guardare: celebrazione, medaglie, obiettivo mensile.

---

### Task 16: Strumenti e Impostazioni

**Files:** Create `js/ui/tools.js`, `js/ui/settings.js`, `js/data/tools.js`.

**Produces:**
- `js/data/tools.js`: `REQUIRED` (2 tappetini, 2 sedie robuste, **una coppia** di manubri regolabili 2–8 kg (condivisa: si passano a metà sessione), asciugamano, acqua) e `OPTIONAL` (**seconda coppia di manubri**: elimina il cambio a metà sessione; elastici; panca) con per ciascuno: cosa sblocca (elastici: rematori e alzate più sicuri per il collo di TOPINO; panca: floor press più ampio, rematori) e **come si fa senza**; sezione sicurezza: "sedia contro il muro quando si carica", "stringi bene i pesi a vite prima di ogni serie", "spazio per persona: affiancare i tappetini con circa 60 cm di distanza"; nota "il ciclo 1 non richiede nulla di facoltativo".
- `tools` (route `tools`): mostra i dati sopra.
- `settings`: interruttore audio (`settings.sound`), **Esporta backup** (scarica `exportJson` come `palestra-backup-AAAA-MM-GG.json`), **Importa backup** (input file → `importJson`, con messaggio d'errore leggibile se non valido e conferma "sostituirà i dati attuali"), Cambia profilo, versione dell'app.

- [ ] **Step 1:** test in `tests/data.test.js`: `OPTIONAL` contiene seconda coppia di manubri, elastici e panca, ciascuno con `without` non vuoto; `REQUIRED` include i manubri (una coppia) con 2–8 kg.
- [ ] **Step 2:** `npm test`. Atteso: FAIL; implementare.
- [ ] **Step 3:** `npm test` PASS; verifica manuale: esportare, azzerare lo storage dalla console, importare, controllare che XP e medaglie tornino; importare un file sbagliato e vedere il messaggio.
- [ ] **Step 4:** commit `"Strumenti e impostazioni con backup"`.
- [ ] **Step 5: sync** – aggiornare `ASSETS`/`CACHE` in `sw.js`, poi `git push origin main`; dire all'utente cosa guardare sul telefono. Da guardare: Strumenti e backup.

---

### Task 17: Rilascio PWA, persistenza dopo update, documenti

**Files:** Modify `sw.js`, `index.html`, `manifest.json` (solo se serve), `CLAUDE.md`, `HANDOFF.md`; Create `tests/persistence.test.js`.

- [ ] **Step 1: test di persistenza** (`tests/persistence.test.js`): con lo storage finto salvare uno stato con XP, medaglie e un ciclo; simulare un "aggiornamento" ricaricando i moduli e chiamando `load()`: lo stato è identico; e `migrate()` di uno stato `version:1` **non** perde alcun campo. Controllare inoltre con una lettura del testo di `sw.js` che **non** contenga `localStorage` né `caches.delete` sulla chiave `palestra` (il SW cancella solo le cache con nome diverso da `CACHE`).
- [ ] **Step 2:** `npm test`. Atteso: se è tutto rispettato PASS; altrimenti correggere.
- [ ] **Step 3:** in `sw.js` elencare in `ASSETS` **tutti** i file di `js/`, `style.css`, le icone e il manifest; incrementare `CACHE` (prima volta `palestra-v3`; poi un numero in più a ogni sync, vedi «Sincronizzazione»). Registrare `sw.js` da `js/app.js`.
- [ ] **Step 4: verifica end-to-end** con Chrome (`tools/serve.mjs`): (a) emulazione offline → l'app si apre e fa partire un esercizio; (b) `Page.getInstallabilityErrors` via DevTools Protocol → lista vuota; (c) giocare una sessione, poi cambiare `CACHE` a `palestra-v4`, ricaricare con service worker e verificare che XP e medaglie ci siano ancora (poi riportare a `palestra-v3`); (d) ripassare a mano sul telefono dopo il deploy (vedi Step 6).
- [ ] **Step 5:** aggiornare `CLAUDE.md` (stato, struttura, comandi `npm test`/`tools/serve.mjs`, regola "i dati utente non si toccano negli update", "mese = 4 settimane") e `HANDOFF.md`; escludere `tools/`? No: restano nel repo (non contengono dati). Commit `"Rilascio v1: PWA offline, persistenza, documenti"`.
- [ ] **Step 6: sync finale** – `git push origin main`, attendere ~1 minuto e chiedere all'utente di aprire l'app sul telefono (aggiornata dalla versione precedente, già installata), controllare un esercizio **e che XP e medaglie dei sync precedenti ci siano ancora**.
