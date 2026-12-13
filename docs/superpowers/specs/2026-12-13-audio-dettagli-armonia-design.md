# Audio, dettagli, tab Obiettivo e armonia grafica – progetto

Data: 2026-12-13. App: App Palestra (PWA, JS vanilla, nessun build). Lingua UI e commenti: italiano.

## Perché
Chi usa l'app si allena a un metro dal telefono, spesso con le mani occupate. L'utente ha chiesto (parole sue, riassunte):
1. **Suoni più accurati** durante gli esercizi (la voce non è richiesta).
2. **Più armonia grafica**: le schede sono ben separate, ma l'insieme deve sembrare un unico disegno.
3. **Dettagli dell'esercizio** (kg, ripetizioni, serie) in viste strutturate e più belle, non in una riga di testo.
4. **Font più belli da leggere.**
5. **Tab OBIETTIVO**: spiega gli effetti attesi (tabella numerica) se le sessioni vengono fatte — massa, calorie, ecc. — e come verificarli. L'utente ha scelto la versione **con le proprie misure** (peso e vita registrati, confrontati con le attese).
(Già fatto e pubblicato prima di questo progetto: anteprima dell'animazione prima di avviare un esercizio, v22.)

## Obiettivi
- Ogni momento dell'esercizio ha un suono riconoscibile senza guardare lo schermo.
- Il volume si regola dalle Impostazioni.
- Serie, ripetizioni, carico e recupero si leggono a colpo d'occhio.
- Home e schermate hanno spaziature, angoli e dimensioni del testo coerenti, con meno scatole una dentro l'altra.
- Testo più leggibile a distanza.

## Non obiettivi / da non fare
- Nessuna voce parlata, nessun file audio registrato (i suoni restano sintetizzati con Web Audio, quindi funzionano offline).
- Nessun cambio alla logica di sessioni, XP, serie, medaglie, progressione.
- La tab Obiettivo non dà consigli medici né promette risultati: solo intervalli prudenti, dichiarati come stime. Niente messaggi punitivi se le misure sono "sotto" l'atteso.
- Nessun nuovo colore d'accento, niente gradienti, bagliori, ombre dure, emoji (vedi sezione Grafica di CLAUDE.md).
- Nessuna perdita di dati: i soli dati nuovi sono `settings.volume` e `measures` di ogni profilo, con valori predefiniti, completamento in `fillSettings`/`defaultProfile` e test (`tests/persistence.test.js`). Le misure stanno solo in `localStorage` (mai nel repo pubblico) e non fanno parte dei campi che "Ricomincia da zero" ripristina.

## Vincoli da CLAUDE.md
Percorsi relativi; ogni nuovo file di `js/` o `fonts/` va in `ASSETS` di `sw.js`; a ogni rilascio si incrementa `CACHE` in `sw.js` e `APP_VERSION` in `js/version.js` (stesso valore); `npm test` verde prima del push; push su `origin main` dopo ogni parte (mai `--force`); la cartella `material/` non si committa.

## Approcci considerati
**Audio.** (A) solo suoni migliori; (B) suoni migliori più voce italiana (`speechSynthesis`); (C) voce registrata. L'utente ha scelto A. B resta possibile in futuro perché `cues.js` è l'unico punto che produce suoni.

**Armonia.** (A) ritoccare solo i valori (spazi, angoli, testo) tenendo la struttura a schede; (B) in più, raggruppare le schede imparentate in un unico pannello con linee divisorie. Scelta del progettista: B, perché è proprio il "troppo separato" che l'utente nota.

**Font.** Corpo del testo in Atkinson Hyperlegible (pensato per la leggibilità: lettere e cifre ben distinguibili), titoli e numeri grandi restano in Barlow Condensed. Alternativa scartata: una famiglia arrotondata (Figtree), più elegante ma meno leggibile. (Scelta del progettista, proposta all'utente.)

## Parte 1 – Font
- Sostituire `fonts/barlow-400.woff2` e `barlow-600.woff2` con Atkinson Hyperlegible 400 e 700 (woff2, sottoinsieme latino, licenza OFL), aggiornare `@font-face`, `--font`, precaricamenti in `index.html` e `ASSETS`. Il grassetto del testo oggi è 600: mappare sul file 700 o riadattare i pesi.
- Rivedere la dimensione del corpo (oggi 17px) dopo averla vista a schermo: Atkinson ha altezza x grande.
- Se il font non è reperibile in formato woff2 locale, tenere Barlow e dirlo all'utente.

## Parte 2 – Audio (`js/cues.js`, `js/player.js`, impostazioni)
**Motore.** Ogni suono è una lista di "voci" sintetizzate, con timbri diversi dal solo seno di oggi:
- *campana*: somma di parziali (rapporti ~1, 2.76, 5.4) con decadimento esponenziale, per fine serie, fine recupero, fanfara;
- *legno*: seno con caduta rapida di altezza più un breve rumore filtrato, per i tick delle ripetizioni;
- *bip*: seno morbido con attacco e rilascio, per i conti alla rovescia.
Catena: voci → guadagno generale (volume) → compressore → uscita, per evitare saturazioni quando i suoni si sovrappongono.

**Mappa dei suoni** (da affinare ad orecchio sul telefono):
- inizio serie ("via"): due note ascendenti;
- ultimi 3 secondi: tre bip che salgono di altezza (3, 2, 1), timbro diverso in lavoro e in recupero;
- ripetizioni guidate: scendi, tieni, sali con tre altezze riconoscibili; tick morbido a fine ripetizione;
- metà serie a tempo (solo per serie a tempo di almeno 30 s): una nota breve;
- fine serie: campana; fine recupero: arpeggio di tre note che porta all'"via";
- fine sessione: accordo pieno.
Vibrazione invariata.

**Eventi del player.** Aggiungere: `workStart` (inizio di ogni serie, anche dopo un recupero), `half` (metà serie a tempo), e i campi `phase` e `n` (3, 2, 1) su `last3`, in modo che il suono sappia che bip è e se si è in lavoro o recupero. `cueForEvent` e la priorità di `bestCue` vanno aggiornate; con più eventi accumulati dallo sfondo suona ancora un solo segnale.

**Precisione dei tempi.** Oggi il ciclo di aggiornamento è di 100 ms, quindi un bip può arrivare in ritardo fino a 100 ms. Portarlo a ~50 ms mentre lo schermo è visibile (se l'aggiornamento della schermata resta leggero). Programmare i suoni in anticipo sull'orologio audio è un non obiettivo.

**Impostazioni.** Accanto a "Suoni e vibrazione": cursore del volume (0–100, predefinito 80, `settings.volume`, completato in `fillSettings`), con suono di prova al rilascio. Il volume si applica al guadagno generale.

**Verifica.** Test su mappa eventi→suoni, priorità, nuovi eventi del player, `fillSettings`. Prova di rendering con `OfflineAudioContext` in Chrome headless: ogni suono non silenzioso, picco ≤ 0.95. L'ascolto vero lo fa l'utente sul telefono (non verificabile da qui) e le altezze si ritoccano dopo il suo parere.

## Parte 3 – Dettagli dell'esercizio (`js/ui/exercise.js`, `session.js`, `feedback.js`)
- **Riga dei dettagli** al posto della riga grigia: un unico pannello a quattro celle divise da linee sottili: Serie, Ripetizioni (o Durata, per gli esercizi a tempo), Carico (solo con manubri, "per mano"), Recupero. Valori in Barlow Condensed grande, etichetta piccola sotto, testo in frase normale (niente maiuscolo tracciato).
- **Avanzamento delle serie**: segmenti uno per serie, pieni di accento per quelle fatte, con contorno per la corrente, spenti per le prossime, accanto a "Serie 2 di 3". Sostituisce il solo testo.
- **Elenco della sessione**: a destra di ogni esercizio, "3 × 8–12" in condensato e, se c'è, il carico in una piccola etichetta.
- **Schermata del carico** (feedback): numero in condensato grande, tasti − e + grandi, la proposta dell'app evidenziata.
- **Come si fa**: passaggi numerati con numeri grandi in condensato (qui la sequenza è vera), muscoli coinvolti come piccole etichette.
Esempio del pannello:
```
┌───────┬────────┬────────┬──────────┐
│   3   │  8–12  │  4 kg  │   60 s   │
│ serie │ ripet. │ per mano│ recupero │
└───────┴────────┴────────┴──────────┘
▰▰▱  Serie 2 di 3
```

## Parte 4 – Armonia grafica (`style.css`, `home.js` e altre schermate)
- **Scala unica** per spazi (4/8/12/16/24), angoli (18 per i pannelli, 12 per gli elementi dentro) e testo (titoli 56/40/28/22, corpo 17/15/13), usata in tutto il CSS tramite variabili.
- **Home**: livello, settimana e mese in un solo pannello "progressi" con linee divisorie (oggi sono tre schede separate); sopra restano la prossima sessione e le due sessioni. Un solo elemento in accento pieno per schermata (l'azione principale).
- **Altre schermate** (Mese, Medaglie, Strumenti, Impostazioni): stesse scale; le liste di voci imparentate diventano righe dentro un unico pannello.
- Nessuna regressione nei temi Notte e Neon: ricontrollare con screenshot a 412×915.

## Parte 5 – Tab Obiettivo
**Dove.** Sesta voce della barra in basso, "Obiettivo" (icona `target` già presente), percorso `#/p/NOME/goal`; da aggiungere a `TABS`, `TAB_ORDER` e ai test di `navDirection`. Per far stare sei voci, "Impostazioni" si accorcia a "Opzioni" (scelta del progettista).

**Dati.** In ogni profilo, `measures: [{ at: 'AAAA-MM-GG', weightKg, waistCm|null }]` (vuoto di partenza; `fillProfile` scarta voci non valide). Pesi e misure sono dati personali: restano sul telefono; l'esportazione/ripristino dei dati le include perché stanno nel profilo.

**Contenuto della schermata**, dall'alto:
1. *Il tuo obiettivo*: una frase per profilo (TOPINO: massa e postura; ROSPOLA: tonificare e dimagrire).
2. *Cosa aspettarsi in 4 settimane (8 sessioni)*: tabella, una riga per grandezza, colonne "Atteso", "Come lo misuri", "Il tuo risultato". Righe: calorie bruciate nelle sessioni; massa magra; grasso; vita; forza (kg sollevati). Gli intervalli stanno in `js/data/goals.js` (dati, non codice), per profilo, con una nota sulle ipotesi (principiante, 2 sessioni a settimana, alimentazione adeguata).
3. *I tuoi numeri*: campi peso (kg) e vita (cm) con "Registra"; ultime misure in elenco; variazione dalla prima misura del mese.
4. *Come verificare*: pochi passi pratici (peso al mattino a digiuno e sempre alle stesse condizioni, vita sempre nello stesso punto, una misura a settimana per il peso e una ogni 4 settimane per la vita, foto di profilo a inizio e fine mese, confronto dei kg sollevati) più l'avviso "sono stime, non un consiglio medico".

**Calcoli** (funzioni pure in `js/goals.js`, con test prima del codice):
- Calorie di una sessione = MET × peso (kg) × ore, con MET in intervallo 3.5–5.0 per allenamento con pesi/corpo libero (valori da verificare sul Compendium of Physical Activities: scelta del progettista), durata reale registrata della sessione o, in mancanza, la stima `estimateMinutes`. Si mostra un intervallo, mai un numero secco. Senza peso inserito non si inventa: si invita a inserirlo.
- Attesi scalati sulle sessioni davvero fatte nel ciclo / 8.
- Confronto con le misure: a ogni riga una dicitura neutra ("In linea", "Ancora presto per dirlo", "Un po' sotto: contano anche alimentazione e sonno"), mai rosso né rimproveri. "Ancora presto" finché non c'è almeno una misura a inizio ciclo e una dopo 3 settimane. Il peso oscilla anche di ±1 kg al giorno: se ne tiene conto con una tolleranza.

**Intervalli di partenza proposti** (da ritoccare dal realizzatore con fonti prudenti): massa magra +0.2–0.5 kg (TOPINO) e +0.1–0.3 kg (ROSPOLA) in 4 settimane; calorie: 8 sessioni da 60 minuti, circa 1960–2800 kcal totali per una persona di 70 kg (formula MET × kg × ore); grasso: l'allenamento da solo vale circa 0.2–0.3 kg, il resto dipende dalla dieta; vita ROSPOLA da −0.5 a −2 cm, TOPINO stabile ±1 cm; kg sollevati +5–15% sugli esercizi principali nel mese.

## Ordine e rilascio
1. Font → 2. Audio → 3. Dettagli esercizio → 4. Tab Obiettivo → 5. Armonia (per ultima, così copre anche la nuova tab). Dopo ogni parte: test, screenshot, incremento versione (da v23), commit con la firma, push.

## Lasciato al realizzatore
Testi esatti e numeri finali della tab Obiettivo (entro gli intervalli prudenti sopra); come disporre la tabella su 412px di larghezza (righe impilate o celle);
Valori esatti di frequenze, durate e guadagni; dimensioni del testo e spazi finali; se l'avanzamento delle serie sta meglio come segmenti o come punti; come nominare i nuovi campi degli eventi.
