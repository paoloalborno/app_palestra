# Handoff – App Palestra (stato al 2026-12-13, v1 pubblicata)

## Obiettivo e contesto
PWA vanilla (HTML/CSS/JS, nessun build, nessuna dipendenza) per due persone che si allenano in casa: **TOPINO** (massa di spalle/braccia/petto/addominali + postura, cervicale delicata, principiante a corpo libero) e **ROSPOLA** (dimagrire e tonificare glutei/gambe/braccia/addome, cardio a basso impatto). Ognuno usa il proprio telefono Android; nessun server, dati in `localStorage`. Spazio ~8 m², due tappetini, sedie, **una sola coppia di manubri regolabili 2–8 kg per mano, condivisa**.
L'utente parla italiano: UI, commenti e risposte in italiano.

## Requisiti
- 2 sessioni a settimana (A e B, ~60'), ogni esercizio lanciabile da solo, con figura animata, serie/ripetizioni o tempo, recuperi, segnali sonori e vibrazione.
- Gamification curata (XP, livelli, serie, medaglie, trofei, premi) ma mai punitiva.
- "Mese" = ciclo di **4 settimane (8 sessioni)**, non il mese di calendario; obiettivo personale e premio reale impostabili.
- Gli aggiornamenti dell'app non devono mai cancellare i dati dell'utente.
- Funziona offline ed è installabile (GitHub Pages, HTTPS).

## Criteri di accettazione (verificati, tranne dove indicato)
- Scelta profilo → 2 sessioni visibili; esercizi singoli e sessione completa funzionano; fine serie suona; celebrazione a fine sessione.
- Sessioni 55–65' (stimate 64'); in ogni parte un solo profilo usa i manubri; parti corrispondenti ±4' (test automatici).
- Offline OK, installabilità senza errori, dati identici dopo bump di `CACHE` (prova con Chrome DevTools).
- **NON verificato**: suoni, vibrazione, schermo acceso e installazione sul telefono reale dopo la v1.

## Decisioni architetturali (con il perché)
- Omino a scheletro generato da pose (scelta utente: "semplici, con dettagli per non sbagliare"), non disegni a mano.
- Una sola coppia di manubri → sessione = riscaldamento → parte 1 → Cambio manubri (schermata con tocco "Pronto") → parte 2 → defaticamento. TOPINO ha i manubri in A:parte 1 e B:parte 2; ROSPOLA al contrario (scelta mia: nessuno ha sempre i manubri a fine sessione).
- Timer calcolato dall'orologio, non dai tick: corretto con schermo spento/background.
- Contenuti (esercizi, schede, strumenti) sono **dati** in `js/data/`; cambiare scheda = cambiare dati e `planId`.
- Dati letti da `localStorage`/backup sempre "puliti" (`fillProfile` in `js/storage.js`); copie di sicurezza `palestra.prev`, `prev2`, `corrupt`; ripristino da Impostazioni.
- Router a hash (`#/p/TOPINO/s/A`, `/e/<id>?from=A&run=1`, `/cycle`, `/medals`, `/tools`, `#/settings`).
- Service worker network-first; `CACHE` ora `palestra-v8`; ogni file di `js/` va in `ASSETS` (test lo verifica).
- Aggiunte rispetto al piano (provvisorie, ritoccabili): `Profile.steps` e `Profile.theme`, route `cycle`, trofeo mai assente (bronzo <75%), sessione "completa" se fatta almeno metà degli esercizi principali, nuovo mese dal lunedì della settimana corrente, titoli/cornici automatici e solo i temi selezionabili.
- **Y-T-W prono senza pesi nel mese 1**: la spec diceva 1–2 kg ma i manubri partono da 2 kg.
- Cardio di ROSPOLA = 3 blocchi a tempo consecutivi, non un vero circuito a giri.

## Alternative scartate
Disegni SVG a mano o immagini generate per le figure; hosting su Wi-Fi locale (niente installazione senza HTTPS); Vercel/Netlify; Capacitor/app nativa (solo se serviranno Bluetooth/sensori); worktree/branch separati (si lavora su `main` con push autorizzato).

## Stato attuale
- **Fatto**: 17 task del piano, revisione finale con correzione di 1 Critical + 5 Important, 201 test verdi, tutto su `origin/main` (ultimo commit "Correzioni dalla revisione finale…").
- **In corso**: niente. Albero git pulito.
- **Rotto**: niente noto.
- Minori rimandati (non bloccanti): doppio tocco sui pulsanti dell'esercizio; riaprire un esercizio già fatto ridà XP/feedback; orologio indietro ferma il recupero; medaglia "Più forte di ieri" scatta anche scendendo di kg; alcune varianti "più difficile" suggeriscono manubri quando li ha l'altro, e crunch con mani dietro la testa poco adatto alla cervicale; "kg per mano" su esercizi a un manubrio; cambi disco 3→2→3→2 kg in TOPINO A parte 1 non contati; vibrazione ignora l'interruttore audio; due finestre aperte possono sovrascriversi (store in memoria); `#/figure` mostra ancora "In arrivo", sessione a metà non ricominciabile da capo, "← Indietro" senza cronologia, SW mette in cache anche risposte non riuscite, feedback permette 1 kg.

## Stack, vincoli, convenzioni
- Node 24, `npm test` (runner integrato). Server locale `node tools/serve.mjs` (8080); screenshot `tools/shot.mjs`; client DevTools `tools/cdp.mjs`.
- TDD per la logica; schermate verificate in Chrome 412×915. Percorsi relativi. Repo pubblico: solo i soprannomi, mai dati personali o segreti. Cartella `material/` mai committata.
- Push su `origin main` autorizzato dall'utente a ogni parte importante (mai `--force`); prima: test verdi, `ASSETS`/`CACHE` aggiornati. Commit con trailer `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Nessun nome/e-mail dell'utente in servizi esterni.

## Artefatti
- Repo: https://github.com/paoloalborno/app_palestra — app: https://paoloalborno.github.io/app_palestra/ (non `github.com`)
- `CLAUDE.md` (struttura e regole), `HANDOFF.md` (questo file)
- Design: `docs/superpowers/specs/2026-12-13-app-palestra-design.md`; piano: `docs/superpowers/plans/2026-12-13-app-palestra-v1.md`
- Schede: `js/data/plans.js`; esercizi: `js/data/ex/*.js`; strumenti: `js/data/tools.js`; logica: `js/{time,storage,progression,gamification,player,cues}.js`; schermate: `js/ui/`; test: `tests/`
- Il ledger dei 36 "Ruling" della v1 è stato cancellato (workspace temporaneo): le decisioni principali sono sopra e nei commit.

## Domande aperte
1. Suoni/vibrazione/schermo acceso funzionano sul telefono reale? (l'utente deve provare)
2. Le soglie scelte (trofeo, metà esercizi, medaglie) vanno bene all'uso reale?
3. Y-T-W senza pesi nel mese 1 è accettabile, o si preferisce rimettere i pesi?
4. Il cardio di ROSPOLA va trasformato in vero circuito a giri?
5. Si vogliono più titoli/cornici selezionabili e nomi leggibili nel riepilogo "Dati per la nuova scheda" (ora ci sono gli id)?

## Prossimi passi
1. L'utente verifica sul telefono (lista in fondo alla v1: esercizio singolo, sessione intera con Cambio manubri, celebrazione, medaglie, Strumenti, backup, XP preservati) e riporta problemi.
2. Correggere quanto emerge; poi i minori rimandati più utili (doppio tocco, vibrazione/interruttore, medaglia kg, varianti con manubri).
3. A fine mese 1: l'utente copia "Dati per la nuova scheda" e si scrive la scheda del mese 2 (nuovo `planId`, nuovi dati, test durate/manubri).
4. Idee: passo "+secondi" per esercizi a tempo; circuito cardio; più premi.

## Cosa allegare alla nuova chat
Questo file e l'accesso alla cartella del progetto (`C:\Users\onlym\Desktop\SVILUPPO\app_palestra`, già con CLAUDE.md, spec e piano); se disponibili, gli eventuali "Dati per la nuova scheda" copiati dall'app e screenshot/note dalla prova sul telefono.


## Aggiornamento 2026-12-13 – rifacimento grafico (v9 → v16)
Pubblicato su `origin/main`, un passo per volta:
1. **Ricomincia da zero** (v9): `discardSession` in `storage.js`; all'avvio di una sessione si salva una "foto" (`inProgress.snapshot`) dei campi che la sessione può cambiare (xp, awarded, sets, tried, feedback, loads, medals, variants, steps). Conferme con `ui/dialog.js`.
2. **Dati al sicuro negli aggiornamenti** (v10): `protectOnUpdate` + `palestra.preupdate` (ripristinabile da Impostazioni) + `storage.persist()`. I dati stanno in `localStorage` dell'app installata, non nei cookie.
3. **Grafica "palestra premium"** (v19–20, dopo "troppo cartoonoso"): nero profondo, linee sottili, un accento per profilo (ottone/rosa), Barlow Condensed + Inter in `fonts/`, emblemi a linea di topo e rospo, anello di livello, medaglie a disco, barra in basso. Prima c'era lo stile "adesivo" con mascotte fumettose (v12–18), scartato.
4. **Esercizio** (v13–14): barra del tempo totale che scende a 0 (`createPlayer().progress()`), riquadro del timer colorato per fase, controlli non ricostruiti a ogni tick, feedback e celebrazione con mascotte, medaglie come distintivi SVG.
5. **Animazioni di navigazione** (v15): View Transitions con `navDirection`, ripiego CSS, `prefers-reduced-motion`.
6. **Icona dell'app** (v16): TOPINO e ROSPOLA insieme, 4 PNG rigenerati con Chrome headless.

Da fare / non verificato sul telefono reale: aspetto dell'icona maskable su Android, resa dei font al primo avvio offline, transizioni su Chrome Android; schermata "Cambio manubri" e celebrazione di fine sessione non provate con uno screenshot; tema "neon"/"notte" da riguardare con il nuovo stile; `figure.html` (galleria) ha ancora il vecchio stile scuro.

## Aggiornamento v23–v27 (2026-12-13)
- v23 font più leggibili; v24 suoni nuovi (segnali 3-2-1, metà tempo, inizio lavoro) e volume in Opzioni; v25 dettagli esercizio in pannelli strutturati; v26 tab **Obiettivo** con misure personali; v27 scale grafiche comuni e pannello unico dei progressi in home.
- Dati nuovi: `profile.measures`, `settings.volume` (con migrazione e test). Documento di progetto: `docs/superpowers/specs/2026-12-13-audio-dettagli-armonia-design.md`.
- **Non verificato sul telefono reale:** ascolto dei suoni e volume, caricamento font offline, transizioni su Chrome Android. Neon/ROSPOLA controllati solo a campione.
- Da fare eventualmente: `figure.html` ha ancora il vecchio stile scuro; l'emoji nel messaggio "settimana di pausa" va tolta per coerenza con "niente emoji".

## Aggiornamento v29–v30 (2026-12-14) – meno testo, più grafica
- Sessione con figurine ferme e barra delle parti; Obiettivo con barra della zona attesa e righe che si aprono; Mese con anello e pallini; Medaglie con "quanto manca"; Strumenti a tessere; effetti leggeri spenti con "riduci animazioni". Nota di progetto: `docs/superpowers/specs/2026-12-14-grafica-icone-design.md`.
- L'emoji del messaggio "settimana di pausa" è stata tolta.
- Rimandato: sagoma del corpo con i muscoli allenati in ogni sessione (opzione 3, non scelta per ora).
- **Non verificato sul telefono reale:** resa delle figurine e degli effetti.
- GitHub Pages: il run 49158729303 risulta ancora in coda e non si lascia annullare né eliminare; se un push non arriva, `gh api -X POST repos/paoloalborno/app_palestra/pages/builds`.

## Aggiornamento v31–v32 (2026-12-14)
- Mese: obiettivo personale preimpostato per profilo e premio a tendina (`js/data/goals.js`).
- Collezione di 24 pezzi per lo stemma, uno per sessione (home, fine sessione, Medaglie); oltre i 24 un puntino per sessione.
- Premi di Natale (v34, 1 dic – 6 gen): adesivi illustrati per medaglie/trofeo, albero con un addobbo a sessione, temi Nevicata (2) e Natale (5). Da decidere con l'utente dopo le feste: tornare sobri (com'è ora) o colore tutto l'anno. Disegni in `js/data/natale.js`, periodo in `js/season.js`.
- Suoni di inizio più trascinanti (voce `kick`, jingle `start` su "Inizia sessione"). **Da ascoltare sul telefono.**

## Aggiornamento v35 (2026-12-16) – nuova scheda di ROSPOLA
- A "Core, braccia, spalle e schiena" (manubri nella parte 2), B "Glutei, fianchi e gambe" (manubri nella parte 1). Stesso `planId`, carichi e storico conservati.
- Esercizi nuovi: hollow-hold, cento, bird-dog, superman, ponte-una-gamba, abduzione-fianco, abduzione-in-piedi.
- Tolti dalla scheda i blocchi cardio (marcia veloce, mountain climber, squat con raggiungimento): restano nel catalogo.
- La scheda di TOPINO non cambia. **Da provare sul telefono.**
