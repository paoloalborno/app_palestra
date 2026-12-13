# Handoff – App Palestra

## Obiettivo e contesto
App per Android, realizzata come PWA (web app installabile) con Claude Code. Fase 1 conclusa: app di esempio con una sola schermata "Work in progress", pubblicata e installata sul telefono dell'utente. Prossima fase: l'utente descrive come deve funzionare l'app vera e la sviluppiamo sopra questa base.

## Requisiti
- Android, installabile dalla schermata Home, a schermo intero, funzionante offline.
- Gratuita: nessun costo di hosting o di store.
- Aggiornabile subito senza reinstallare.
- **Requisiti funzionali dell'app: non ancora forniti.** L'utente li descriverà all'inizio della nuova chat.

## Criteri di accettazione (fase 1, soddisfatti)
- Il sito risponde in HTTPS e Chrome desktop headless non riporta errori di installabilità.
- Sul telefono, da Chrome, compare "Installa app" e l'app si installa (confermato dall'utente: "funziona").

## Decisioni architetturali
- **PWA vanilla (HTML/CSS/JS, nessun build)**: è l'opzione più veloce, suggerita dall'utente stesso; sufficiente finché non servono Bluetooth o sensori in background. Se serviranno, valutare Capacitor/app nativa.
- **GitHub Pages su repo pubblico**: è gratis; il repo privato con Pages richiede un piano a pagamento. L'utente ha accettato il repo pubblico. Quindi **nel repo non vanno mai messi segreti o dati personali**.
- **Service worker network-first con fallback cache**: aggiornamenti immediati e offline. Se aggiungi file da usare offline, aggiornali in `ASSETS` e incrementa `CACHE` (ora `palestra-v2`).
- **Icone separate**: `icon-*` (any, quadrato arrotondato) e `maskable-*` (a tutto sfondo, contenuto nella safe zone). Con un'unica immagine come "any maskable" Android la metteva su sfondo bianco o la tagliava.
- **Percorsi relativi** (`./`, `icons/…`) perché il sito vive in `/app_palestra/`.

## Alternative scartate
- **Hosting su Wi-Fi locale**: Chrome non permette l'installazione senza HTTPS (verrebbe solo un collegamento).
- **Vercel/Netlify**: non installati; GitHub Pages bastava, essendo `gh` già autenticato.
- **App nativa / Capacitor**: troppo per un esempio. Da rivalutare solo se servono funzioni hardware.

## Stato attuale
- Fatto: app esempio, CLAUDE.md, manifest, service worker, icone, deploy su Pages, installazione verificata dall'utente, `.gitignore` con `material/`.
- Rotto: niente.
- Nota sul debug passato: "Installa app" non compariva perché l'utente era sulla pagina del repo (`github.com`) o nell'app GitHub, non sul sito (`github.io`). Il sito era a posto.

## Stack, vincoli e convenzioni
- HTML + CSS + JS vanilla; nessuna dipendenza.
- UI e commenti in italiano.
- Deploy: push su `main` → Pages ripubblica in circa 1 minuto.
- Ambiente: Windows 11, `gh` autenticato come `paoloalborno`, Node 24, Chrome installato (utile per verificare l'installabilità via DevTools Protocol, `Page.getInstallabilityErrors`).
- Tono dell'utente: vuole velocità e soluzioni semplici ("velocissimo").

## Artefatti
- Cartella progetto: `C:\Users\onlym\Desktop\SVILUPPO\app_palestra`
- File: `index.html`, `style.css`, `manifest.json`, `sw.js`, `icons/`, `CLAUDE.md`, `README.md` (vuoto)
- Sito: https://paoloalborno.github.io/app_palestra/
- Repo: https://github.com/paoloalborno/app_palestra (`main`)
- `material/`: screenshot dell'utente dal telefono (screen_1, screen_2), **solo locale, non committare**.

## Domande aperte
- Come deve funzionare l'app (funzioni, schermate, dati)?
- I dati vanno salvati solo sul telefono (localStorage/IndexedDB) o serve un backend/sincronizzazione? Con il repo pubblico, niente dati sul repo.
- Serve il design in stile Material? L'utente ha nominato "material" solo come nome della cartella degli screenshot, non come richiesta di stile.
- Servono notifiche, o accesso a hardware che le PWA non coprono bene?

## Prossimi passi
1. Aprire la nuova chat nella cartella del progetto e farsi descrivere dall'utente il funzionamento dell'app.
2. Tradurre la descrizione in requisiti e schermate, poi scegliere dove salvare i dati.
3. Sviluppare per piccoli passi, con push su `main` e verifica sul telefono dopo ogni passo.
