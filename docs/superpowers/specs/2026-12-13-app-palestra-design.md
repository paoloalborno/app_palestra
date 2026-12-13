# App Palestra – Design

Data: 2026-12-13 · Stato: approvato dall'utente (con la correzione "mese = 4 settimane") · Lingua UI e commenti: italiano

## Intento e perché
Due persone, **TOPINO** e **ROSPOLA**, si allenano a casa una accanto all'altra, in circa 8 m², su due tappetini. Non vanno in palestra: sono sportivi ma senza esperienza di sala pesi, e TOPINO è "scarso" a corpo libero. Servono due schede da circa 1 ora, 2 sessioni a settimana, e un'app che le guidi in modo che **non si sbagli l'esercizio** e **ci si diverta a tornare**.

- **TOPINO** – obiettivo primario: **crescere di massa** (spalle, braccia, petto, addominali). In più, **postura** (è un po' ingobbito, ha un leggero problema cervicale).
- **ROSPOLA** – obiettivo: **dimagrimento e tonificazione** di glutei, gambe, braccia, addome.
- La parte che sta più a cuore a chi la usa: una **gamification fatta bene** (obiettivi, medaglie, premi).

Si parte dalla PWA già online e installata (`https://paoloalborno.github.io/app_palestra/`) e la si aggiorna. Resta una PWA vanilla senza build.

## Definizione di "mese"
Il "mese" è un **ciclo di 4 settimane di allenamento** (8 sessioni), non il mese di calendario. Parte quando si avvia il ciclo (alla prima sessione, o a mano da Impostazioni) e finisce alla fine della quarta settimana (lun–dom). Obiettivo, trofeo e scheda vengono riferiti al ciclo; a fine ciclo si imposta il successivo.

## Obiettivi
1. Scelta profilo (TOPINO / ROSPOLA). Subito dopo si vedono le **2 sessioni della settimana** (A e B, circa 60').
2. Ogni **esercizio è lanciabile da solo**, oppure si fa partire l'intera sessione in ordine.
3. Per ogni esercizio: **figura animata**, serie × ripetizioni o tempo, recupero, **segnali sonori** (e vibrazione) che dicono quando la serie è finita, e indicazioni per non sbagliare.
4. Sezione **Strumenti** con ciò che serve (e il facoltativo da comprare).
5. **Gamification**: XP, livelli, serie settimanale, medaglie, trofei, premi, obiettivo mensile.
6. **Obiettivo mensile** impostabile; in futuro si aggiorna la scheda in base ai dati raccolti.
7. **Gli aggiornamenti dell'app non cancellano mai i progressi.**

## Non-obiettivi
- Nessun server, account, login o sincronizzazione tra telefoni. Ognuno ha il proprio telefono e i propri dati.
- Nessuna generazione automatica della scheda: la scheda del mese dopo la scrivo io sulla base dei dati che l'app raccoglie (vedi "Dati per la nuova scheda").
- Niente alimentazione/calorie, nessuna notifica push, nessun riconoscimento delle ripetizioni via sensori o camera.
- Nessun confronto/classifica tra i due profili.
- Niente foto o video.

## Anti-obiettivi (sarebbe un fallimento anche se "funziona")
- Esercizi spiegati male o pericolosi (figure sbagliate, indicazioni vaghe).
- Perdere XP/medaglie/storico dopo un aggiornamento o un riavvio.
- Gamification che colpevolizza (serie azzerate per un giorno saltato, notifiche rimprovero) o che appesantisce l'allenamento.
- Schermate illeggibili da 1–2 metri con il telefono appoggiato a terra.
- Schede troppo dure per chi parte da zero (soprattutto TOPINO a corpo libero).
- Dati personali nel repo (è pubblico): solo i soprannomi TOPINO/ROSPOLA.

## Vincoli
- **Spazio:** ~8 m², due tappetini affiancati, due persone che si allenano in contemporanea.
- **Attrezzatura attuale:** tappetini, sedie, **una sola coppia di manubri regolabili, 2–8 kg per braccio** (pesi a vite), **condivisa** tra i due. Niente panca, niente elastici per ora.
- **Acquisti facoltativi** (sezione Strumenti): elastici (resistance band), panca. L'app indica cosa sbloccano e come si fa senza.
- **Basso impatto:** niente salti. Cardio a basso rumore (condominio) e basso rischio.
- **Carichi bassi:** con 8 kg per braccio il peso non basta a far crescere petto e gambe; la progressione usa le altre leve (vedi "Progressione").
- **PWA:** HTML/CSS/JS vanilla, percorsi relativi, service worker network-first, funziona offline, niente dipendenze, nessun build. Ogni nuovo file va in `ASSETS` di `sw.js` e si incrementa `CACHE`.
- Ognuno usa il proprio telefono, quindi **una sola persona per telefono**; la scelta profilo resta comunque disponibile (anche per provare l'altra scheda).
- Salute: non è consulenza medica. L'app mostra un avviso breve al primo avvio ("se senti dolore, fermati"). Per la cervicale gli esercizi sono lievi e senza carico sul collo.

## Approcci considerati (figure)
- **A. Omino generato da pose (scelto)** – ogni esercizio ha 2–3 pose; un renderer SVG disegna il corpo a manichino con arti spessi arrotondati e anima il passaggio tra le pose. Leggero, offline, stile uniforme, correzioni rapide. Rischio: pose rigide o sbagliate. Mitigazione: pagina di revisione (vedi sotto).
- B. Un SVG disegnato a mano per ogni esercizio – più curato ma circa 40 disegni e ogni correzione richiede di ridisegnare. Scartata.
- C. Immagini generate o foto – nessuna fonte libera e coerente, repo pubblico. Scartata.

Scelta dell'utente: **A, "semplici, con dettagli per non sbagliare"**.

## Esperienza utente (scelte decise)
**Flusso:** scelta profilo → home del profilo → sessione (lista esercizi) → esercizio → fine sessione.
```
[ TOPINO ]  [ ROSPOLA ]
   ↓
Ciao TOPINO · Lv 3 ▓▓▓░ 240/400 XP · 🔥 settimana 2
Mese: 3/8 sessioni ▓▓▓░░░░░
▸ Sessione A · Petto & spalle   · 60'  ← "Prossima"
▸ Sessione B · Schiena, braccia · 60'
Strumenti · Medaglie · Impostazioni
```
- **Home del profilo:** livello e XP, obiettivo del mese, le 2 sessioni (con evidenziata la "prossima" in alternanza A→B), accesso a Strumenti, Medaglie, Impostazioni (backup, scelta profilo).
- **Sessione:** riscaldamento ~8', parte 1 ~22', **schermata "Cambio manubri"** ~2' (dice chi li prende e con quanti kg, e aspetta il tocco "Pronto"), parte 2 ~22', defaticamento ~5'. Ogni parte è etichettata "con manubri" o "senza manubri"; in alto: "Fate la stessa sessione insieme". Pulsante "Inizia sessione" per farla tutta guidata, e ogni esercizio con tocco singolo per **farlo da solo**.
- **Schermata esercizio** (leggibile a 1–2 m, tocchi grandi): figura animata a 2 pose con frecce di direzione e muscoli evidenziati; titolo; serie × ripetizioni o tempo; cronometro/contatore grande; recupero; 3 indicazioni "come farlo", 1–2 "errori comuni", variante più facile e più difficile; pulsanti Avvia/Pausa/Salta.
- **Modalità ripetizioni guidata** (predefinita per gli esercizi a ripetizioni): metronomo con tempo di esecuzione (es. 3 s discesa – 1 s pausa – 1 s salita), contatore delle ripetizioni, beep per fase; **doppio beep alla fine della serie**. Alternativa manuale: "Fatto" a fine serie. Per gli esercizi a tempo: conto alla rovescia con beep negli ultimi 3 secondi e beep lungo alla fine.
- **Recupero:** timer con conto alla rovescia, +15 s / salta.
- **Segnali:** suoni con Web Audio (tick, 3-2-1, doppio beep fine serie, fanfara fine sessione), vibrazione dove disponibile, interruttore audio. Schermo sempre acceso durante la sessione (Wake Lock).
- **Dopo ogni esercizio:** "Com'è andata?" Facile / Giusto / Troppo duro (e kg usati, se manubri).
- **Stile:** scuro (`theme-color #111827`), un colore per profilo (TOPINO ambra, ROSPOLA rosa: scelta mia), font grandi, animazioni leggere. Aspetto curato, non da "form".
- **Navigazione:** routing a hash (`#/…`) così il tasto Indietro di Android funziona.

## Figure: dettagli del sistema
- **Pose per angoli, non per coordinate:** ogni posa è un set di angoli (busto, collo, spalle, gomiti, anche, ginocchia, caviglie) con **lunghezze delle ossa fisse** (cinematica diretta). Il corpo non si deforma tra una posa e l'altra e le proporzioni sono sempre giuste.
- **Viste:** laterale, frontale, dall'alto dove serve. Il corpo è un manichino a segmenti spessi arrotondati, con testa, mani e piedi semplici.
- **Scena:** tappetino, sedia, parete, manubrio (attaccato al polso) disegnati come oggetti.
- **"Dettagli per non sbagliare":** muscoli bersaglio evidenziati con il colore del profilo; **frecce** sulla direzione del movimento; linee guida (schiena dritta, ginocchia sopra i piedi) come tratteggio; una riga di testo per ogni punto critico.
- **Pagina di revisione** (`#/figure`, non nel menu): mostra tutte le pose di tutti gli esercizi in griglia. Serve a verificare a occhio ogni figura prima di rilasciare.

## Gamification (progetto)
Regola d'oro: premiare l'azione e la costanza, **mai punire**. Con 2 sessioni a settimana, conta la **settimana**, non il giorno.
- **XP:** +10 per serie completata, +20 per esercizio completato, +5 per il "com'è andata?", +100 per sessione completa, +50 per settimana completa. Un esercizio fatto da solo dà XP ma non conta come sessione.
- **Livelli** per profilo (curva crescente morbida, titoli con nomi divertenti, uno per livello); barra XP sempre visibile.
- **Serie settimanale:** conta le settimane consecutive (lun–dom) con entrambe le sessioni fatte. Una settimana mancata non azzera tutto: c'è **uno "scudo"** per settimana mancata ogni 4 settimane completate.
- **Medaglie** (bronzo/argento/oro dove ha senso), in una bacheca con quelle bloccate in grigio e il criterio visibile. Esempi: prima sessione; 5/10/25 sessioni; settimana perfetta; 2/4/8 settimane di fila; mese completato; **primo salto di livello di un esercizio** (es. da piegamenti sulla sedia a piegamenti sulle ginocchia, importante per far sentire i progressi a TOPINO); nuovo carico massimo; "provati tutti gli esercizi".
- **Obiettivo mensile (ciclo di 4 settimane) = campagna:** barra di avanzamento sulle sessioni previste (predefinito 8), più un obiettivo personale in testo libero (es. "10 piegamenti standard") e un **premio reale scelto da loro** (es. "pizza insieme"). Fine ciclo: cerimonia, **trofeo** (bronzo/argento/oro a seconda di quanta parte dell'obiettivo è stata raggiunta), riepilogo, impostazione del mese dopo.
- **Premi in-app:** sbloccano temi di colore, titoli, cornici del profilo.
- **Fine sessione:** suono di vittoria, coriandoli, riepilogo (XP, tempo, medaglie nuove, progressi di livello).
- **Nessuna notifica**; messaggi di incoraggiamento, anche dopo una settimana saltata.

## Progressione e dati
- **Leve di progressione, in ordine:** più ripetizioni (fino al massimo dell'intervallo) → più tempo sotto tensione (discesa lenta, pausa) → variante più difficile (es. piegamenti più inclinati → ginocchia → standard) → più kg, a passi da 1 kg. Il peso non è la prima leva.
- **Carichi di partenza bassi** (2–3 kg per le spalle e le braccia, 4–5 kg per i grandi gruppi), modificabili dall'utente.
- **Suggerimento:** dopo 2 sessioni consecutive con "Facile" per un esercizio, l'app propone di salire di un livello; con "Troppo duro" propone di scendere.
- **Storage:** `localStorage` sul telefono, con **chiave di versione** dei dati e migrazioni. Si salva per profilo: XP, livello, storico serie (con kg, ripetizioni, feedback), medaglie, serie settimanale, obiettivi mensili, impostazioni. Il service worker non tocca mai lo storage: bump di `CACHE` ≠ perdita dati. **Test obbligatorio**: salvare dati, aggiornare l'app, verificare che ci siano ancora.
- **Backup:** "Esporta" (file JSON) e "Importa" nelle impostazioni, perché Chrome può svuotare i dati se si pulisce il browser.
- **Dati per la nuova scheda:** a fine mese un riepilogo copiabile (sessioni fatte, esercizi per cui il feedback era facile/duro, kg raggiunti, obiettivo personale) da incollare in chat per costruire la scheda successiva.
- **Scheda versionata:** ogni scheda ha un id (es. "dic-2026"); lo storico fa riferimento agli esercizi per id, così una scheda nuova non rompe lo storico.

## Le schede (contenuto iniziale, mese 1)
Ogni sessione: riscaldamento ~8' → parte 1 ~22' → cambio manubri ~2' → parte 2 ~22' → defaticamento ~5' (totale stimato 55–65'). Core e postura stanno dentro le parti. Serie/ripetizioni/recuperi esatti sono del builder, nei limiti indicati.

### TOPINO (massa + postura; ripetizioni 8–12, discesa lenta, recupero 60–90 s)
**Sessione A.** Riscaldamento (gatto-cammello, cerchi di spalle, "libro aperto", angeli sul pavimento). *Parte 1, con manubri:* floor press sdraiato a terra, alzate laterali, shoulder press seduto su sedia, tricipiti sopra la testa. *Parte 2, senza:* piegamenti **inclinati su sedia** (poi ginocchia, poi standard), dip su sedia (gambe piegate), chin tuck sdraiato (leggero), plank, dead bug. Defaticamento (petto, collo laterale lievissimo, posizione del bambino).
**Sessione B.** Riscaldamento come A. *Parte 1, senza:* ponte glutei, squat a corpo libero, crunch lento, plank laterale, alzate gambe. *Parte 2, con manubri:* rematore a un braccio con appoggio su sedia, Y-T-W prono (1–2 kg), alzate posteriori, curl bicipiti, curl a martello. Defaticamento (quadricipiti, glutei, schiena).
Con una sola coppia, squat goblet e stacco rumeno di TOPINO sono usciti dalla scheda (scelta mia: non c'è tempo per tenerli e non sono tra le sue priorità). Niente carico sul collo; per la postura: scapole indietro e giù, mento lievemente rientrato.

### ROSPOLA (dimagrimento + tonificazione; ripetizioni 12–20, recupero 30–45 s, cardio a basso impatto)
**Sessione A.** Riscaldamento (marcia sul posto, cerchi d'anca, attivazione glutei). *Parte 1, senza:* donkey kick, fire hydrant, **circuito cardio ~5'** (marcia veloce, mountain climber controllati, squat con raggiungimento), plank, bicycle crunch, alzate gambe. *Parte 2, con manubri:* squat goblet, ponte glutei con manubrio sul bacino, affondo indietro, stacco rumeno. Defaticamento (quadricipiti, glutei, posizione del bambino).
**Sessione B.** Riscaldamento (marcia sul posto, cerchi di spalle, cerchi d'anca). *Parte 1, con manubri:* squat sumo con manubrio, rematore con manubri, shoulder press seduta, curl bicipiti, kickback tricipiti. *Parte 2, senza:* piegamenti inclinati su sedia, affondo bulgaro (piede dietro su sedia **contro il muro**), circuito cardio ~5', dead bug, plank laterale, russian twist. Defaticamento (petto, schiena, posizione del bambino).

I due tappetini restano affiancati; distanza minima indicata nella sezione Strumenti.

## Strumenti (contenuto della sezione)
- **Servono:** 2 tappetini, 2 sedie robuste, manubri regolabili con i pesi a vite (2–8 kg per braccio), un asciugamano, acqua. Spazio minimo per persona.
- **Facoltativi da comprare:** una **seconda coppia di manubri** (elimina il cambio a metà sessione), elastici (per rematore, alzate laterali, face pull: più sicuri per la cervicale di TOPINO) e panca (floor press più ampio, rematori, step-up). Per ognuno: cosa sblocca e come si fa senza. La scheda del mese 1 **non li richiede**.
- **Sicurezza:** sedia sempre contro il muro quando si carica (dip, bulgaro), stringere bene i pesi a vite prima di ogni serie.

## Architettura (indicazioni, non vincoli stretti)
- File: `index.html`, `style.css`, moduli ES in `js/` (storage, dati esercizi, dati schede, renderer figure, audio, player, gamification, schermate). Percorsi relativi, router a hash.
- Il contenuto (esercizi e schede) è **dati**, non codice: cambiare la scheda del mese dopo significa modificare i dati.
- Aggiornare `CLAUDE.md` (stato, struttura) a lavoro finito.

## Criteri di accettazione
1. Dal telefono si sceglie il profilo e si vedono subito le 2 sessioni.
2. Ogni esercizio parte da solo e a fine serie suona il segnale; il recupero suona; la fine sessione ha la celebrazione.
3. Ogni esercizio ha una figura animata corretta, verificata dalla pagina di revisione.
4. Dopo un aggiornamento (bump di `CACHE`) XP, medaglie e storico sono intatti.
5. Funziona offline; "Installa app" funziona ancora; Indietro di Android non chiude l'app per sbaglio.
6. Nessuna scheda dura oltre 65' o meno di 55'.
7. Con una sola coppia di manubri, in ogni parte di ogni sessione **uno solo** dei due profili ha esercizi con manubri (verificato da test sulle schede).
8. Medaglie, livelli, serie settimanale e obiettivo mensile si aggiornano correttamente (verificato con test sulla logica).

## Una sola coppia di manubri: sessioni a metà alternate
Scelta dell'utente: **1 coppia sola, condivisa**.
- I due fanno **la stessa lettera di sessione insieme** (A con A, B con B), ognuno sul proprio telefono.
- Ogni sessione = riscaldamento (senza manubri) → **parte 1** → **cambio manubri** (~2') → **parte 2** → defaticamento (senza manubri).
- In ogni parte **una sola persona usa i manubri**; l'altra fa esercizi a corpo libero o con la sedia. Al cambio si passano i manubri e si regolano i pesi a vite (l'app ricorda quali pesi servono).
- TOPINO ha i manubri nella parte 1 della sessione A e nella parte 2 della B; ROSPOLA al contrario (scelta mia: nessuno ha sempre i manubri a fine sessione).
- Le parti corrispondenti dei due profili durano uguale (±4 minuti) per non far aspettare nessuno. Il cambio si conferma con un tocco "Pronto/a": nessun collegamento tra i telefoni.
- Una **seconda coppia di manubri** è l'acquisto facoltativo più utile (elimina il cambio).

## Cosa resta al builder
Serie/ripetizioni/recuperi esatti per esercizio, curva dei livelli e relativi titoli, elenco finale delle medaglie, suoni esatti, scelta dei colori, grafica dei coriandoli, struttura dei moduli, test.
