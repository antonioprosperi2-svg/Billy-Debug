🇬🇧 [Read in English](README.md)

![Billy-Debug](https://beeenginejs.com/wp-content/uploads/2026/12/006bdc8b4ec868b21ae2199325cd8d391628ea632df0319d739286adf53bc2ca.png)
# Billy Debug

**Versione 0.1.67**. Il gioco è giocabile nel browser su PC e, in orizzontale, su telefono. Si può aprire su GitHub Pages.

Billy Debug è un platform 2D. Billy è il figlio di [BeeEngine](https://www.npmjs.com/package/beeengine) e di BeeLadybug: attraversa livelli fatti di codice e sistema i bug con la chiave inglese. BeeEngine è il motore che esegue il gioco. BeeLadybug è la compagna di debug di BeeEngine, la console e l'overlay delle hitbox inclusi nel motore. Billy eredita entrambi: un personaggio che cammina nel codice, e un mondo che sembra una scheda in riparazione.

Questo repository è il gioco. Non è un fork del motore.

## Questa versione (0.1.67)

Il livello 01, Boot Sequence, è il primo stage giocabile.

- Barra di caricamento: la schermata iniziale compare appena si apre la pagina, con una barra che segue i file davvero scaricati, da 0% a 100%. PLAY prende il suo posto appena tutto è pronto, senza attese aggiunte. Un file che non si carica non ferma la barra. In basso c'è la scritta **Powered by BeeEngine**.
- I livelli si caricano quando servono: all'avvio il gioco scarica solo i file comuni e il prossimo livello da giocare. La mappa carica gli altri quando li scegli, e intanto mostra LOADING LEVEL. Se un livello non si carica, la mappa lo dice e puoi riprovare.
- I suoni lenti non bloccano il gioco: dopo 4 secondi parte senza, e li usa appena arrivano.
- Sfondo del livello 01 più leggero: l'immagine ora è in WebP, 88 KB invece di 485 KB, alle stesse dimensioni.
- Prima partita: senza livelli superati, Play porta subito al livello 01. Dopo apre la mappa dei livelli.
- Mappa dei livelli: una mappa con cinque livelli. Quelli superati e il prossimo sono accesi e si possono giocare, gli altri mostrano un lucchetto. Tocca un livello, oppure usa le frecce e Invio. Superare un livello sblocca il successivo, e il browser se lo ricorda. I livelli non ancora pronti mostrano COMING SOON.
- Checkpoint: un livello può avere più terminali. Ognuno si accende di verde quando Billy lo supera, e dopo aver perso una vita Billy riparte dall'ultimo raggiunto. Retry e Restart level riportano all'inizio del livello e li spengono tutti. Per metterli in Tiled, aggiungi un punto chiamato `checkpoint` per ciascuno in un qualsiasi livello di oggetti (in un livello lungo ne bastano 2 o 3). Se non ce n'è nessuno, il gioco ne mette uno su un terreno sicuro verso la metà.
- Animazioni: bit e checkpoint sono animati, ci sono effetti per salti, atterraggi e colpi, e i nemici del livello 01 hanno nuove pose di camminata, colpito e sconfitto.
- Bit e punteggio: ogni partita di un livello comincia con tutti i bit, i potenziamenti e gli oggetti al loro posto, sia che parta dalla mappa, dalla schermata di fine livello, o con Riprova o Ricomincia livello. Ogni bit vale 10 punti. Il browser conserva il risultato migliore di ogni livello, mostrato sotto il suo pulsante sulla mappa (per esempio 27 / 29), e il punteggio totale è la somma di questi risultati: rigiocare un livello dà punti solo se superi il tuo record, e il punteggio non scende mai. I salvataggi fatti prima della 0.1.59 mantengono i livelli sbloccati e il punteggio.
- Pausa: tocca il pulsante vicino a 🔊, oppure premi Esc. Il livello si ferma e un menu offre Continua, Ricomincia livello (con 3 vite) e Torna al titolo. Si usa con il touch, con il mouse o con le frecce e Invio. La musica continua, e il pulsante mute funziona ancora.
- Uscita dal gioco: con il tasto Home, lo schermo spento o un'altra scheda, tutti i suoni si fermano e il livello apre il menu di pausa. Riparte solo da Continua. Se la finestra perde solo il focus, il livello va in pausa e la musica continua.
- Avvio più veloce: immagini, suoni e mappa si caricano insieme. Su una connessione 4G simulata, il tempo per arrivare alla schermata iniziale è passato da circa 6,6 a 3,6 secondi.
- Il gioco ha cinque livelli. `src/levels.js` elenca ogni livello con nome, mappa, sfondo, nemici, musica e frasi iniziali. Nella schermata di fine livello, Avanti o Invio aprono la mappa dei livelli, e finire un livello sblocca il successivo. Per provare un livello senza sbloccarlo, aggiungi alla fine dell'indirizzo `?test=1` per giocare tutti i livelli in ordine dal primo, oppure `?level=2`, `?level=3`, `?level=4` o `?level=5` per partire da quel livello. I link di prova hanno progressi separati, che ripartono da zero quando chiudi la scheda.
- Il livello 04, Data Volcano, ha la sua mappa in `maps/livell4.json`: piattaforme, fossi, un ponte di metallo, 30 bit, nemici, un Core Energia e il traguardo. Apri il file con Tiled per modificarla.
- Il livello 05, System Fortress, è l'ultimo livello del mondo 1: un breve tratto a piattaforme con 20 bit, un checkpoint e nemici, poi l'arena del boss; vedi [Combattimento col boss](#combattimento-col-boss).
- Il livello 06, Router Gate, il primo del capitolo 2 “Dentro la Rete”, in cui Billy entra in internet, è una bozza: i giocatori non lo vedono. Usa `maps/world2-1.json`, un breve percorso di partenza da completare in Tiled, con `assets/tileset-world2-1.png`, `bg-world2-1.webp`, `enemies-world2-1.png` e il brano `music-world2-level1`. Apri il gioco con `?level=6` per provarlo.
- Piattaforme glitch: piattaforme che si spengono e si riaccendono finché Billy raggiunge il loro terminale; vedi [Piattaforme glitch e terminali](#piattaforme-glitch-e-terminali).
- Power-up: toccando un Core Energia, Billy diventa Billy Robotico per 9 secondi. È un po' più veloce e sconfigge i nemici che tocca. Negli ultimi 2 secondi lampeggia, poi torna normale. I burroni costano comunque una vita. Perdere una vita o ricominciare toglie il potere e rimette i core al loro posto. Per piazzarne uno in Tiled, aggiungi un oggetto chiamato `powerup` in un qualsiasi livello di oggetti. I livelli che non ne hanno funzionano come prima.
- Il livello 02 ora finisce come il livello 01, con la chiave accanto al computer.
- Doppio salto: dal livello 01 Billy può saltare ancora una volta in aria, con un suono dedicato. Lo recupera quando atterra. Funziona con la tastiera e con il pulsante touch.
- Sui PC senza schermo tattile, i pulsanti per camminare e saltare non coprono più le piattaforme in basso. I comandi da tastiera restano invariati. Sullo schermo tattile puoi ancora tenere premuta una direzione con un dito e saltare con un altro.
- Schermata iniziale: il gioco si apre con il logo, Billy e un pulsante Play. Play, Invio o Spazio avviano il gioco. La musica del titolo parte dopo il primo tasto o tocco, perché fino ad allora i browser tengono bloccato l'audio. Qui i pulsanti touch per camminare e saltare restano nascosti.
- Home, nella schermata **BUG 1/5 FIXED!**, apre la schermata iniziale. Retry riavvia il livello appena finito.
- Suono di Game Over: parte una volta quando si perde l'ultima vita. Il pulsante mute silenzia anche questo.
- Il ragno pattuglia il passaggio in basso alla fine del livello 01. Lì il soffitto è più alto, così Billy può saltargli sopra.
- Feedback quando si perde una vita: parte il suono hurt, lo schermo lampeggia di rosso e Billy lampeggia e fa un saltello per circa 0,5 secondi prima di ripartire. L'ultima vita porta ancora subito al Game Over. Il pulsante mute silenzia anche il suono hurt.
- HUD delle vite: il livello 01 parte con 3 vite. Un pannello in alto a sinistra, dove c'era la scritta BILLY DEBUG, mostra Billy e tre coccinelle. Una vita rimasta usa la coccinella piena, e una vita persa usa la coccinella vuota. Toccare un nemico di lato, o cadere sotto il mondo, costa 1 vita. Dopo una breve pausa Billy riparte dall'inizio, o dal checkpoint se è acceso, i nemici si resettano, e lampeggia mentre è protetto. Game Over compare solo quando tutte e 3 le vite sono perse. Retry e Invio riportano 3 vite. L'HUD resta nascosto sulla schermata Game Over e durante la sequenza dell'obiettivo.
- Obiettivo del livello 01: una chiave inglese fluttua sul punto `goal` di `maps/livell1.json`. Quando Billy la tocca, si ferma, guarda a destra e digita al computer per circa 1,5 secondi. Il computer è un arredo del layer `arredi`: viene disegnato e non è solido. Poi la chiave sparisce, Billy alza la chiave inglese, parte l'effetto di teletrasporto e lo schermo sfuma su **BUG 1/5 FIXED!** con i bit raccolti. Retry riavvia il livello 01 e Home apre la schermata iniziale. Prendere la chiave riproduce il suono del premio. Durante quella sequenza i nemici non possono ferire Billy, e lui non può cadere. Se la mappa non ha un oggetto `goal`, il livello si gioca come prima.
- Effetti sonori di premio e di salto sul nemico. Raccogliere un bit riproduce il suono del premio, e saltare su un nemico riproduce il suono dello stomp. Un colpo di lato non riproduce lo stomp. Se i premi arrivano in fretta, il suono riparte invece di sovrapporsi.
- Pulsanti touch 3D più grandi, disegnati dalle immagini, con un'area di tocco più ampia. Sinistra e destra stanno in basso a sinistra, il salto in basso a destra, e un pulsante premuto si disegna più piccolo e più scuro. I pulsanti sono semitrasparenti, così il livello si vede anche sotto, e quello premuto è più pieno.
- Il salto non fa più scendere le piattaforme del livello 01. La telecamera segue ancora Billy a sinistra e a destra.
- Sul telefono in orizzontale, il salto non sposta più tutta la vista di gioco. Canvas, HUD e pulsanti touch restano fermi.
- Billy riproduce un suono di salto quando il salto parte davvero, anche se era stato premuto poco prima. I passi si sentono mentre cammina a terra. Raccogliere un bit riproduce il suono del premio, e sconfiggere un nemico saltandoci sopra riproduce il suono dello stomp.
- Il livello 01 riproduce la sua musica in loop. Tocca 🔊 o premi M per silenziare o riattivare. La scelta resta dopo un ricaricamento. Il pulsante mute silenzia anche salto, passi, premio e stomp.
- Quando tutte le vite sono perse, un menu Game Over offre Retry e Level map. Retry riavvia lo stesso livello con 3 vite. Level map apre la mappa e i livelli sbloccati restano sbloccati. Si usa con il touch, con il mouse o con le frecce e Invio o Spazio. Esc apre la mappa.
- Il livello 01 ha quattro nemici: ragno, coccinella, drone e bruco. Saltargli sopra li sconfigge. Toccarli di lato costa 1 vita.
- All'inizio del livello 01 Billy si presenta con un breve dialogo BeeDialogue.
- Un salto premuto poco prima di atterrare viene ricordato e Billy salta appena tocca terra.
- Cadere nel fosso costa 1 vita. Se restano vite, Billy riparte dall'inizio o dal checkpoint, e i bit raccolti in questa partita restano raccolti.
- Il casco e la testa di Billy restano interamente visibili ai bordi sinistro e destro del livello 01.
- Billy sta sul terreno e sulle piattaforme. Non le attraversa cadendo. Il suo riquadro di collisione segue gli stivali visibili, così inizia a cadere appena gli stivali lasciano un bordo. Resta fermo sulla piattaforma, senza tremolio.
- Cammina a sinistra e a destra, e salta. Il movimento è più deciso: camminata più veloce, salita scattante e caduta più pesante. Billy non può uscire dalla cima del livello.
- Idle, corsa, salto, caduta e atterraggio partono da un unico sprite sheet. Si capovolge in orizzontale quando va a sinistra.
- Il livello 01 si carica dalla mappa Tiled JSON `maps/livell1.json`. `BeeTilemapLoader` disegna `assets/tileset.png` sopra lo sfondo `assets/bg-level1.webp`. L'immagine riempie l'altezza della vista e scorre piano dietro le piattaforme. Una copia sì e una no è specchiata, così i bordi si incontrano senza una cucitura verticale. I tile solidi del layer `platforms` diventano piattaforme invisibili, così Billy può starci sopra.
- La scheda del browser e la scorciatoia della schermata Home usano l'icona di Billy Debug `assets/favicon.png`.
- Il livello 01 ha premi collezionabili da `assets/reward-bit.png`, messi sui punti `rewards` di `maps/livell1.json`. Fluttuano piano e spariscono quando Billy li tocca, senza bloccarlo. Un contatore in alto a destra mostra quanti ne ha raccolti.
- I controlli sono sulla pagina. Sul telefono il gioco si gioca in orizzontale e riempie lo schermo visibile. Il primo tocco entra a schermo intero, così le barre del browser non coprono i pulsanti. BeeTouchControls disegna le immagini `assets/touch-left.png`, `assets/touch-right.png` e `assets/touch-jump.png`: in basso a sinistra sinistra e destra camminano, e in basso a destra il salto. L'area di tocco è più grande del disegno. Due dita possono tenere una direzione e saltare insieme. In verticale la pagina chiede di girare il telefono. Aggiungere Billy Debug alla schermata Home lo apre senza le barre del browser.

Non in questa versione: il suono di atterraggio. `assets/tiles.jpeg` è un riferimento di stile. È un JPEG senza trasparenza, non viene ritagliato e il gioco non lo disegna.

## Piattaforme glitch e terminali

Una piattaforma glitch è solida per 1,6 s, lampeggia per 0,5 s come avviso (è ancora solida), poi si spegne per 1,0 s, e ricomincia. Se si spegne sotto Billy, lui cade. Non si riaccende finché Billy è dentro il suo spazio.

Un terminale è un piccolo schermo con un **404** rosso. Quando Billy lo tocca diventa verde, mostra **200 OK** e compare **BUG FIXED!**. Ogni terminale ripara solo la piattaforma glitch più vicina, a sinistra o a destra. Quella piattaforma resta solida anche se perdi una vita. Retry, Restart level e riaprire il livello dalla mappa la rompono di nuovo.

Per aggiungerli in Tiled (non servono nomi né proprietà):

1. Seleziona il livello oggetti `glitch` e disegna dei rettangoli con lo strumento Rettangolo. Ogni rettangolo è una piattaforma glitch:
   - sopra dei tile di terreno, sono quei tile a glitchare: lampeggiano, spariscono e tornano;
   - nel vuoto, lì viene disegnata una piattaforma nuova.
2. Seleziona il livello oggetti `terminal` e aggiungi dei punti con lo strumento Punto, sul terreno o poco sopra. Ogni punto è un terminale.
3. Metti il terminale più vicino alla piattaforma che deve riparare che a qualsiasi altra.
4. Salva la mappa in JSON e ricarica il gioco.

Tutte e cinque le mappe hanno già i due livelli. Una piattaforma che nessun terminale ha come più vicina non si ripara mai. I rettangoli sono arrotondati alla griglia di 32 px. Controlla che ogni terminale si possa raggiungere mentre la sua piattaforma è ancora guasta. I nemici ignorano il glitch: tienili lontani dalle piattaforme glitch.

## Combattimento col boss

Nel livello 05, entrando nell'arena si chiude la strada del ritorno e si sveglia **B.S.O.D.**; in alto compare la sua barra della vita. Il gioco si ferma su un pannello che spiega il combattimento, finché premi Salto. Dopo una vita persa non ricompare.

1. Il boss fluttua a destra e sinistra, poi carica l'attacco.
2. Piovono pop-up di errore (**ERROR 404**, **FATAL**). Un segno in alto e a terra mostra dove cadrà ognuno. Toccarne uno costa una vita.
3. Il boss si surriscalda e resta stordito a terra per 4 secondi, e compare un adattatore dorato.
4. Prendi l'adattatore e tocca il boss stordito. Perde 1 dei suoi 3 punti vita. Se il boss si risveglia prima, Billy tiene l'adattatore per la volta dopo.

Dopo il terzo colpo il sistema si riavvia, compare **SYSTEM RESTORED!**, il boss sparisce e compare la chiave inglese del traguardo. Perdere una vita durante il combattimento riporta Billy al checkpoint dell'arena e ridà al boss tutta la vita. Il Game Over fa ricominciare tutto il livello. Fanno male solo i pop-up: il corpo del boss no.

L'arena è il livello oggetti `boss` in `maps/livell5.json`: un rettangolo chiamato `arena`, largo una schermata, col bordo inferiore sul pavimento; un punto chiamato `respawn`; e dei punti chiamati `adapter`. I tempi sono nell'elenco `PHASES` di `src/boss.js`, pronto per altre fasi. Le pose di `assets/boss-bsod.png` sono nell'elenco `POSES` dello stesso file.

## Controlli

Prima fai clic sul gioco, così la pagina ha il focus della tastiera.

| Input | Azione |
| --- | --- |
| Pulsante Play, Invio o Spazio | Avvia dalla schermata iniziale |
| Frecce sinistra / destra, oppure A / D | Cammina |
| Spazio | Salta |
| Freccia su, oppure W | Salta (anche BeePlayer legge questi tasti) |
| Pulsanti sinistra / destra in basso a sinistra | Cammina |
| Pulsante salto in basso a destra | Salta |
| Tocca il pulsante pausa, oppure premi Esc | Mette in pausa o riprende |
| Tocca 🔊, oppure premi M | Silenzia o riattiva la musica |

Sul telefono, giralo in orizzontale. Il primo tocco sul gioco entra a schermo intero e nasconde le barre del browser. Il gioco riempie lo schermo visibile e mantiene le proporzioni 960×540, anche dopo essere usciti dallo schermo intero e dopo aver girato il telefono. Tieni premuti insieme una direzione e il pulsante azione per saltare mentre cammini. In verticale, la pagina chiede di girare il telefono. Aggiungi Billy Debug alla schermata Home per aprirlo in orizzontale senza le barre del browser. I pulsanti sullo schermo sono `BeeTouchControls` di BeeEngine, attivati con `enableTouchControls()` e disposti in `src/touch-controls.js`. Usano le immagini 3D dei pulsanti, e una pressione disegna il pulsante più piccolo e più scuro. Se un'immagine non si carica, restano i vecchi pulsanti a cerchio. I controlli da tastiera e il layout della pagina restano gli stessi su PC.

## Installazione

Requisiti: Node.js 18 o successivo.

```bash
npm install
```

Il comando installa BeeEngine 2.16.0 da npm in `node_modules/beeengine`. Non serve un bundler. La pagina carica il motore con una import map in `index.html`.

## Avvio

La pagina è un modulo ES. Aprila tramite un server locale. Un URL `file://` non carica il gioco.

### npm start

`npm start` esegue `scripts/serve.js`, un server statico scritto con il modulo `http` di Node. Non aggiunge dipendenze.

```bash
npm start
```

Poi apri http://127.0.0.1:8080

Imposta `PORT` se 8080 è occupata:

```bash
# Windows PowerShell
$env:PORT = 8090; npm start
```

### Live Server

1. Apri questa cartella in VS Code.
2. Installa l'estensione [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) se non ce l'hai già.
3. Fai clic destro su `index.html` e scegli **Open with Live Server**.

Live Server deve servire la radice del progetto. La import map punta `beeengine` a `./node_modules/beeengine/BeeEngine.js`, e lo sheet di Billy è `assets/billy.png`. Entrambi i percorsi sono relativi a quella radice.

Usa un Chrome, Edge o Firefox aggiornato. La pagina si appoggia alle import map.

### GitHub Pages

`.nojekyll` è nella radice del progetto, così GitHub Pages pubblica i file così come sono, compreso `node_modules/beeengine`. Apri l'indirizzo GitHub Pages del sito in un browser su PC o su telefono. Quella pagina è il gioco.

## Build per i portali

Per Yandex Games c'è una seconda pagina, `portal.html`: solo il gioco, grande quanto la finestra permette in 16:9, centrato sul nero, senza intestazione, testi, piè di pagina né scorrimento. Il telefono in verticale mostra ancora "Turn your phone sideways". La pagina `index.html` del sito non la carica. `gamemonetize.html` è la stessa pagina per [GameMonetize](#gamemonetize), e `gamepix.html` quella per [GamePix](#gamepix).

```bash
npm run build:portal
```

Il comando crea `dist/billy-debug-yandex.zip`, `dist/billy-debug-gamemonetize.zip` e `dist/billy-debug-gamepix.zip`. Quello per Yandex è pronto da caricare, con `index.html` in cima e solo i file che servono per giocare. Gli stessi file sono in `dist/portal/`. Per provarli, avvia `npm start` e apri `http://127.0.0.1:8080/dist/portal/`.

La pagina per il portale usa l'[SDK di Yandex Games](https://yandex.com/dev/games/doc/en/sdk/sdk-about) (`src/yandex.js`):

- Carica `/sdk.js`, che Yandex mette accanto a un gioco caricato, e chiama `YaGames.init()`.
- Chiama `LoadingAPI.ready()` quando la schermata iniziale ha finito di caricare e si può premere PLAY.
- Chiama `GameplayAPI.start()` e `stop()` quando un livello si gioca, va in pausa o si lascia.
- Legge `ysdk.environment.i18n.lang` e mostra il gioco in russo (`ru`) o in italiano (`it`). Con ogni altra lingua resta l'inglese, quella predefinita. I testi sono in `src/i18n.js`.
- Con `game_api_pause`, per esempio durante una pubblicità, il gioco e l'audio si fermano, e ripartono con `game_api_resume`. Un livello torna nel suo menu di pausa.

Senza SDK, per esempio su un server locale, il gioco funziona come al solito e la console segnala che `/sdk.js` non c'è. Il gioco non mostra pubblicità proprie. Il sito è in inglese: non carica l'SDK.

### GameMonetize

`dist/billy-debug-gamemonetize.zip` ha `index.html` in cima, e gli stessi file sono in `dist/gamemonetize/`. Nel modulo di GameMonetize il gioco è largo **960** e alto **540**.

La pagina usa l'[SDK HTML5 di GameMonetize](https://gamemonetize.com/sdk) (`src/gamemonetize.js`), che solo questa build carica:

- Chiede una pubblicità (`sdk.showBanner()`) quando si preme Play nella schermata iniziale, quando si finisce un livello e al Game Over. Non la chiede mai mentre si gioca. L'SDK tiene un suo tempo minimo tra due annunci, quindi non ogni richiesta ne mostra uno.
- Con `SDK_GAME_PAUSE` il gioco e l'audio si fermano, e ripartono con `SDK_GAME_START`. Un annuncio arrivato in ritardo, durante il gioco, lascerebbe il livello nel menu di pausa.
- Se l'SDK non si carica, il gioco funziona come al solito.

Questa build è solo in inglese e non carica l'SDK di Yandex.

### GamePix

`dist/billy-debug-gamepix.zip` ha `index.html` in cima, e gli stessi file sono in `dist/gamepix/`. Il codice non richiede un game ID.

La pagina usa l'[SDK v3 di GamePix](https://partners.gamepix.com/sdk/doc/javascript) in modalità manuale (`src/gamepix.js`), che solo questa build carica:

- Comunica la percentuale di caricamento, poi `loaded()` quando la schermata iniziale è pronta e `gameStart()` quando comincia il primo livello.
- Chiede una pubblicità quando si finisce un livello e al Game Over, mai mentre si gioca. Non ha pubblicità con premio.
- Con il `pause` dell'SDK il gioco e l'audio si fermano, e ripartono con `resume`.
- L'SDK si carica prima del gioco, così GamePix può conservare i salvataggi in `localStorage`. Se non si carica, il gioco funziona come al solito.
- Come richiede GamePix, non c'è la schermata "Turn your phone sideways": in verticale l'immagine orizzontale si adatta alla larghezza. Un clic fuori dal gioco non lo mette in pausa.

Questa build è solo in inglese.

## Struttura del progetto

```text
Billy-Debug/
├── .nojekyll                  # GitHub Pages tiene node_modules e la import map
├── index.html                 # pagina, import map, canvas, controlli
├── portal.html                # pagina con il solo gioco per Yandex Games
├── gamemonetize.html          # pagina con il solo gioco per GameMonetize
├── gamepix.html               # pagina con il solo gioco per GamePix
├── manifest.webmanifest       # schermata Home: schermo intero, orizzontale
├── package.json               # versione 0.1.67, dipendenza beeengine ^2.16.0
├── package-lock.json
├── CREDITS-AUDIO.md           # crediti di musica e suoni
├── assets/
│   ├── billy.png              # sheet 1024×1024, 4×4 frame da 256×256
│   ├── billy-typing.png       # sheet 1024×256, 4 frame da 256×256, Billy che digita
│   ├── favicon.png            # icona 512×512 per la scheda e la schermata Home
│   ├── fx-teleport.png        # sheet 1536×256, 6 frame da 256×256, effetto teletrasporto
│   ├── goal-wrench.png        # sheet 128×32, 4 frame da 32×32, chiave inglese fluttuante
│   ├── billy-powerup.png      # sheet 1024×1024, Billy Robotico, stessa griglia di billy.png
│   ├── powerup-core.png       # Core Energia 128×128, il power-up
│   ├── hud-billy.png          # sheet 192×68, 4 frame da 48×68, Billy idle dell'HUD
│   ├── hud-lives-panel.png    # pannello HUD delle vite 196×96
│   ├── life-ladybug.png       # sheet 64×32, 2 frame da 32×32, vita piena e vita persa
│   ├── reward-bit.png         # premio collezionabile 128×128
│   ├── touch-left.png         # pulsante touch sinistra 128×128
│   ├── touch-right.png        # pulsante touch destra 128×128
│   ├── touch-jump.png         # pulsante touch salto 128×128
│   ├── tiles.jpeg             # riferimento di stile, non usato come texture
│   ├── tileset.png            # tile disegnati dal livello 01
│   ├── enemies-level1.png     # ragno, coccinella, drone e bruco
│   ├── bg-level1.webp         # sfondo parallasse del livello 01
│   ├── bg-level4.webp         # sfondo parallasse del livello 04
│   ├── tileset-level4.png     # tile del livello 04
│   ├── enemies-level4.png     # nemici del livello 04
│   ├── bg-level5.webp         # sfondo parallasse del livello 05
│   ├── tileset-level5.png     # tile del livello 05
│   ├── enemies-level5.png     # nemici del livello 05
│   ├── boss-bsod.png          # sheet 1024×512, 4×2 frame da 256×256, il boss
│   ├── boss-projectiles.png   # sheet 256×64, 4 frame da 64×64, pop-up e adattatore dorato
│   ├── title-bg.webp          # sfondo della schermata iniziale
│   ├── title-logo.png         # logo del gioco 508×258
│   ├── title-press-play.png   # scritta PRESS PLAY 246×30
│   ├── ui-button-round.png    # pulsante rotondo vuoto per la mappa dei livelli
│   ├── ui-lock.png            # lucchetto dei livelli chiusi
│   ├── world-map.webp         # sfondo della mappa dei livelli
│   ├── ui-play.png            # pulsante Play
│   ├── ui-gameover.png        # titolo Game Over
│   ├── ui-retry.png           # pulsante Retry
│   ├── ui-home.png            # pulsante Home
│   └── audio/
│       ├── music-title.ogg    # musica della schermata iniziale
│       ├── music-title.mp3    # musica della schermata iniziale per i browser senza Ogg
│       ├── music-level1.ogg   # musica del livello 01
│       ├── music-level1.mp3   # musica del livello 01 per i browser senza Ogg
│       ├── sfx-doublejump.ogg # suono del doppio salto
│       ├── sfx-doublejump.mp3 # suono del doppio salto per i browser senza Ogg
│       ├── sfx-jump.ogg       # suono del salto
│       ├── sfx-jump.mp3       # suono del salto per i browser senza Ogg
│       ├── sfx-step.ogg       # suono dei passi
│       ├── sfx-step.mp3       # suono dei passi per i browser senza Ogg
│       ├── sfx-reward.ogg     # suono del premio
│       ├── sfx-reward.mp3     # suono del premio per i browser senza Ogg
│       ├── sfx-stomp.ogg      # suono del salto sul nemico
│       ├── sfx-stomp.mp3      # suono del salto sul nemico per i browser senza Ogg
│       ├── sfx-hurt.ogg       # suono della vita persa
│       ├── sfx-hurt.mp3       # suono della vita persa per i browser senza Ogg
│       ├── sfx-gameover.ogg   # suono di Game Over
│       └── sfx-gameover.mp3   # suono di Game Over per i browser senza Ogg
├── maps/
│   ├── livell1.json           # mappa Tiled del livello 01
│   ├── livell2.json           # mappa Tiled del livello 02
│   ├── livell3.json           # mappa Tiled del livello 03
│   ├── livell4.json           # mappa Tiled del livello 04
│   └── livell5.json           # mappa Tiled del livello 05
├── src/
│   ├── main.js                # avvio, file comuni, tastiera e controlli touch
│   ├── loading-screen.js      # primo script della pagina: sfondo del titolo, barra di caricamento e credito
│   ├── level-loader.js        # carica ogni livello quando serve
│   ├── i18n.js                # testi in inglese, russo e italiano
│   ├── progress.js            # livelli superati, risultati migliori e punteggio, salvati nel browser
│   ├── checkpoint.js          # terminale del checkpoint
│   ├── world-map.js           # mappa dei livelli
│   ├── title.js               # schermata iniziale
│   ├── glitch.js              # piattaforme glitch e terminali
│   ├── boss.js                # il combattimento con il boss B.S.O.D.
│   ├── powerup.js             # power-up e Billy Robotico
│   ├── pause.js               # pulsante e menu di pausa
│   ├── touch-controls.js      # pulsanti del telefono disegnati dalle immagini
│   ├── levels.js              # elenco dei livelli e dei loro file
│   ├── level.js               # un livello dalla sua mappa Tiled, sfondo, collisioni, schermata finale
│   ├── billy.js               # sheet, clip, animator
│   ├── enemies.js             # nemici del livello 01, pattuglia e disegno
│   ├── circuit-platform.js    # piattaforme disegnate come schede
│   └── style.css
└── scripts/
    ├── serve.js               # server statico locale (npm start)
    ├── build-portal.js        # crea le tre build per i portali e i loro zip (npm run build:portal)
    └── zip.js                 # scrive gli zip
```

Frame di `assets/billy.png`:

| Riga | Frame | Uso in 0.1.67 |
| --- | --- | --- |
| 1 | 0–3 | Idle |
| 2 | 4–7 | Corsa |
| 3 | 8–11 | Salto, caduta e atterraggio |
| 4 | 12–15 | Posa di vittoria con la chiave, riprodotta una volta all'obiettivo del livello 01 |

## Crediti

- **Billy Debug** — Copyright (c) 2026 Antonio Prosperi. Tutti i diritti riservati. Vedi [LICENSE](LICENSE). Le versioni fino alla 0.1.32 compresa sono state pubblicate con licenza MIT.
- **Collaboratori** — [Controller+](https://github.com/controller-plus) ha nascosto i pulsanti per camminare e saltare sui PC senza schermo tattile (#28).
- **CraftPix.net** — la grafica degli ambienti dei livelli (`tileset-green.png`, `objects-green.png`) è composta da asset gratuiti di [CraftPix.net](https://craftpix.net/file-licenses/), usati solo all'interno di questo gioco, non coperti dalla licenza del repository e non riutilizzabili. Personaggi, nemici, bit e checkpoint sono originali di Antonio Prosperi.
- **BeeEngine 2.16.0** — Copyright (c) 2026 Antonio Prosperi. Licenza MIT. Il gioco importa il pacchetto `beeengine` e non lo modifica.
  - npm: https://www.npmjs.com/package/beeengine
  - sorgente: https://github.com/antonioprosperi2-svg/BeeEngine-V2.0
- **BeeLadybug** fa parte di BeeEngine (console di debug e overlay delle hitbox). Nella fiction del gioco Billy ne è il figlio. Questa versione non accende l'overlay. In BeeEngine si apre con F2 dopo `enableLadybug()`.
- **Audio** — La musica del livello 01 e gli effetti sonori previsti sono elencati in [CREDITS-AUDIO.md](CREDITS-AUDIO.md).

Bug e funzioni del motore appartengono al progetto BeeEngine (BeeEngine-V2.5.0), non a modifiche sotto `node_modules/beeengine`.

## Altri documenti

- [CHANGELOG.md](CHANGELOG.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SECURITY.md](SECURITY.md)
