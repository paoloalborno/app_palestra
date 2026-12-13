# Handoff – App Palestra

## Obiettivo e contesto
PWA per Android (HTML/CSS/JS vanilla, nessun build) per due persone che si allenano in casa, ~8 m², due tappetini affiancati, sedie e **una sola coppia di manubri regolabili 2–8 kg per mano**, condivisa. Profili:
- **TOPINO**: crescere di massa (spalle, braccia, petto, addominali) + postura; cervicale leggermente delicata; principiante a corpo libero, quindi si parte facile.
- **ROSPOLA**: dimagrire e tonificare (glutei, gambe, braccia, addome); cardio a basso impatto.
Ognuno usa il proprio telefono: nessun server, dati solo in `localStorage`.

## Stato attuale (v1, completa)
- Scelta profilo → home con le 2 sessioni settimanali (A/B, ~60'), "Prossima" in alternanza, livello/XP, serie, mese, accesso a Strumenti, Medaglie, Impostazioni.
- 46 esercizi con figura animata a scheletro (2–3 pose, frecce, muscoli evidenziati), 3 indicazioni, errori comuni, versione più facile/difficile. Ogni esercizio si lancia da solo oppure dentro la sessione.
- Esercizio: serie, ripetizioni guidate (discesa/pausa/salita) o manuali, timer a tempo, recupero con +15 s, cambio lato, suoni + vibrazione + schermo acceso, feedback Facile/Giusto/Troppo duro e suggerimento di progressione (ripetizioni → tempo sotto tensione → variante → kg, max 8).
- Sessione = riscaldamento → parte 1 → **Cambio manubri** (schermata con chi li prende e quanti kg) → parte 2 → defaticamento; si può interrompere e riprendere.
- Gamification: XP, livelli con titoli per profilo, serie settimanale con scudo, 8 medaglie (alcune bronzo/argento/oro), premi sbloccabili (temi Notte/Neon, titolo, cornice), celebrazione con coriandoli, **mese = 4 settimane (8 sessioni)** con obiettivo personale, premio reale, trofeo e testo "Dati per la nuova scheda" da copiare.
- Strumenti (cosa serve, facoltativi da comprare e come fare senza, sicurezza), Impostazioni (audio, esporta/importa backup, versione).
- Offline e installabile; gli aggiornamenti non toccano i dati (testato: `tests/persistence.test.js` e prova con cambio di `CACHE`).

## Come si lavora
- `npm test` (≈180 test). Server locale `node tools/serve.mjs`. Vedi `CLAUDE.md` per struttura e regole.
- Le schede sono **dati** in `js/data/plans.js`; gli esercizi in `js/data/ex/`. Nuova scheda del mese = nuovo `planId` e nuovi dati; `tests/data.test.js` controlla durate (55–65'), una sola coppia di manubri per parte e bilanciamento ±4' tra i due profili.
- Dopo ogni modifica pubblicabile: `ASSETS` e `CACHE` in `sw.js`, test verdi, push su `main`.

## Decisioni importanti
- Omino a scheletro generato da pose (scelta dell'utente: "semplici, con dettagli per non sbagliare") invece di disegni a mano.
- Una sola coppia di manubri → sessioni "a metà alternate": TOPINO ha i manubri nella parte 1 della A e nella parte 2 della B, ROSPOLA al contrario.
- Il timer calcola dall'orologio (non dai tick): resta corretto con lo schermo spento o l'app in background.
- Gamification senza colpe: la serie ha uno scudo, i messaggi sono gentili, il trofeo del mese non è mai "assente" (almeno bronzo).
- Profile.steps/theme e route `cycle` aggiunti rispetto al piano iniziale. Y-T-W prono è senza pesi nel mese 1 (i manubri partono da 2 kg).
- I dati letti da localStorage o da un backup vengono sempre "puliti" (`fillProfile` in `js/storage.js`): un file con tipi sbagliati non può bloccare l'app; una copia precedente si ripristina da Impostazioni.

## Rimandato dalla revisione finale (minori, nessuno blocca l'uso)
- doppio tocco nello stesso punto dei pulsanti dell'esercizio (Avvia→Pausa, ultima "Serie fatta" → "Salta" del feedback): ignorare i tocchi per ~400 ms dopo ogni cambio di stato
- riaprire un esercizio già fatto dall'elenco della sessione crea un nuovo "solo:" (XP e feedback di nuovo; due "Facile" nella stessa sessione fanno scattare "Sali")
- se l'orologio del telefono torna indietro, il recupero resta fermo finché non si recupera il salto (spostare phaseStart)
- medaglia "Più forte di ieri": confronta massimo e minimo dei kg, quindi scendere da 3 a 2 kg la fa vincere (meglio confrontare col primo kg registrato)
- alcune varianti "più difficile" (dead-bug, russian twist, affondo bulgaro) suggeriscono manubri quando li ha l'altro profilo; crunch con "mani dietro la testa" poco adatto alla cervicale di TOPINO
- "kg per mano" mostrato anche per esercizi con un solo manubrio (goblet, sumo, tricipiti)
- in TOPINO A parte 1 i pesi cambiano 3→2→3→2 kg (cambi di disco non contati nella stima di 64 minuti): ordinare per kg
- la vibrazione ignora l'interruttore "Suoni e vibrazione" (solo il suono viene silenziato)
- due finestre aperte insieme (scheda + app installata): store.update riscrive lo stato in memoria su localStorage senza rileggerlo (rileggere con load() dentro update, o ascoltare l'evento storage)
- varie: #/figure mostra ancora "In arrivo"; una sessione a metà non si può ricominciare da capo (solo riprendere); "← Indietro" usa history.back() anche senza cronologia; lo schermo resta acceso sull'elenco dopo un esercizio da solo; il service worker mette in cache anche risposte non riuscite; nel feedback si può scegliere 1 kg (sotto il minimo dei manubri)

## Da fare / idee
- La scheda del mese 2: l'utente porta i "Dati per la nuova scheda" copiati dal mese 1.
- Possibili: passo "+secondi" nella progressione degli esercizi a tempo; scelta tra più titoli; circuito a giri per il cardio di ROSPOLA (ora sono 3 blocchi a tempo consecutivi); nomi leggibili nel riepilogo "Dati per la nuova scheda".
- Verifica sul telefono reale di suoni, vibrazione e schermo acceso (in prova automatica non si sentono).
