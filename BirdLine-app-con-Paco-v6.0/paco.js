/* =======================================================================
   PACO - il pappagallo assistente di BirdLine 🦜
   - con l'intelligenza artificiale (Supabase Edge Function "paco", vedi config.js)
     risponde a qualsiasi domanda sull'app e sugli animali, in modo divertente
   - senza internet o se il servizio AI non risponde: risposte preimpostate
   - consigli su prodotti: rimanda a La Voliera di Barbiani
   ======================================================================= */
(function () {
  'use strict';

  var SHOP = 'https://lavolieradibarbiani.it/';
  var CFG = window.BL_CONFIG || {};

  /* ---------- in quale pagina siamo ---------- */
  var path = location.pathname.toLowerCase();
  var APP = path.indexOf('volatili') >= 0 ? 'volatili'
          : path.indexOf('index-cani') >= 0 ? 'cani'
          : path.indexOf('index-gatti') >= 0 ? 'gatti'
          : path.indexOf('index-rettili') >= 0 ? 'rettili'
          : path.indexOf('index-roditori') >= 0 ? 'roditori'
          : path.indexOf('index-pesci') >= 0 ? 'pesci'
          : path.indexOf('index-invertebrati') >= 0 ? 'invertebrati'
          : path.indexOf('storico') >= 0 ? 'storico'
          : path.indexOf('hub') >= 0 ? 'hub'
          : 'login';
  var inApp = ['hub', 'login', 'storico'].indexOf(APP) < 0;

  // nomi che cambiano da una categoria all'altra
  var L = {
    volatili:     { animale: 'esemplare', info: 'Info specie', giovane: 'Pullo', specie: 'specie' },
    cani:         { animale: 'cane',      info: 'Info razza',  giovane: 'Cucciolo', specie: 'razza' },
    gatti:        { animale: 'gatto',     info: 'Info razza',  giovane: 'Gattino', specie: 'razza' },
    rettili:      { animale: 'esemplare', info: 'Info specie', giovane: 'Giovane', specie: 'specie' },
    roditori:     { animale: 'esemplare', info: 'Info specie', giovane: 'Giovane', specie: 'specie' },
    pesci:        { animale: 'pesce',     info: 'Info specie', giovane: 'Avannotto', specie: 'specie' },
    invertebrati: { animale: 'esemplare', info: 'Info specie', giovane: 'Giovane', specie: 'specie' }
  }[APP] || { animale: 'animale', info: 'Info specie', giovane: 'Giovane', specie: 'specie' };

  /* ---------- utilità ---------- */
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function has(t, words) {
    for (var i = 0; i < words.length; i++) if (t.indexOf(words[i]) >= 0) return true;
    return false;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function getGlobal(name) {
    // le costanti dell'app sono dichiarate nello script classico della pagina
    try { return (0, eval)('typeof ' + name + ' !== "undefined" ? ' + name + ' : null'); }
    catch (_) { return null; }
  }

  /* =======================================================================
     PRODOTTI E ALIMENTAZIONE -> La Voliera di Barbiani
     ======================================================================= */
  var FOOD_WORDS = ['mangim', 'cibo', 'cibi', 'pappa', 'pappe', 'prodott', 'integrator', 'vitamin',
    'compr', 'acquist', 'negozio', 'shop', 'voliera', 'barbiani', 'antiparassit', 'fieno', 'camole',
    'pastonc', 'pastone', 'semi ', 'semini', 'crocchett', 'scatolett', 'alimentaz', 'nutri', 'dieta',
    'cosa gli do', 'cosa le do', 'cosa do', 'cosa dare', 'cosa posso dare', 'da mangiare', 'cosa mangia',
    'cosa devo dare', 'cosa gli posso', 'cosa le posso', 'consigliami', 'mi consigli', 'mi serve un', 'dove trovo', 'dove compro'];

  // parole per riconoscere il gruppo di uccelli quando la specie esatta non è scritta
  var BIRD_GROUPS = [
    { cat: 'psittaciformi', w: ['pappagall', 'cocorit', 'ondulat', 'calopsit', 'inseparabil', ' ara ', 'cenerin', 'amazzon', 'parrocchett', 'conuro', ' lori','cacatu', 'agapornis', 'psittac'] },
    { cat: 'estrildidi', w: ['canarin', 'diamant', 'cardellin', 'lucherin', 'fringuell', 'ciuffolott', 'verdon', 'passero', 'padda', 'estrild', 'fringill'] },
    { cat: 'columbiformi', w: ['colomb', 'piccion', 'tortor', 'quaglia', 'quaglie', 'fagian', 'starn', 'gallin', 'pulcin', 'pernic', 'galliform'] },
    { cat: 'insettivori', w: ['insettivor', 'frugivor', 'merl', 'storn', 'tucan', 'turdid', 'usignol', 'pettiross', 'mainat'] }
  ];
  var BIRD_CAT_NAME = { psittaciformi: 'pappagalli', estrildidi: 'canarini, diamanti e fringillidi', columbiformi: 'colombi, tortore e galliformi', insettivori: 'insettivori e frugivori' };

  // rettili e roditori: parole -> pezzi del nome dei prodotti già presenti nell'app
  var SMALL_GROUPS = [
    { w: ['criceto', 'criceti', 'gerbill'], p: ['criceti', 'gerbilli'], cat: 'conigli-nani-e-roditori' },
    { w: ['cavia', 'cavie', 'porcellin'], p: ['cavie', 'fieno'], cat: 'conigli-nani-e-roditori' },
    { w: ['cincill', 'chinchill'], p: ['chinchilla', 'fieno'], cat: 'conigli-nani-e-roditori' },
    { w: ['conigl'], p: ['fieno'], cat: 'conigli-nani-e-roditori' },
    { w: ['roditor', ' topo', ' topi', ' ratto', ' ratti','scoiattol', 'degu'], p: ['roditori'], cat: 'conigli-nani-e-roditori' },
    { w: ['tartarug', 'testuggin'], p: ['tartarughe'], cat: 'rettili' },
    { w: ['rettil', 'serpent', 'pitone', ' boa ','geco', 'gechi', 'drago', 'sauri', 'iguana', 'camaleont', 'lucertol', 'insetti vivi'], p: ['rettil', 'camole'], cat: 'rettili' }
  ];

  function stageFrom(t) {
    if (has(t, ['pull', 'piccol', 'nidiac', 'imbecc', 'svezz', 'neonat', 'appena nat', 'cuccio', 'gattin', 'giovan', 'baby'])) return 'pullo';
    if (has(t, ['adult', 'mantenimento'])) return 'adulto';
    return null;
  }

  function findBirdCategory(t) {
    var list = getGlobal('SPECIES_LIST');
    if (list) {
      var best = null, bestLen = 0;
      Object.keys(list).forEach(function (cat) {
        list[cat].forEach(function (name) {
          var full = norm(name);
          var base = norm(String(name).split('(')[0]);
          [full, base].forEach(function (n) {
            if (n.length > 3 && (' ' + t + ' ').indexOf(' ' + n) >= 0 && n.length > bestLen) { best = { cat: cat, name: name }; bestLen = n.length; }
          });
        });
      });
      if (best) return best;
    }
    for (var i = 0; i < BIRD_GROUPS.length; i++) {
      if (has(' ' + t + ' ', BIRD_GROUPS[i].w)) return { cat: BIRD_GROUPS[i].cat, name: null };
    }
    // nessuna specie nella domanda: usa quella selezionata nell'app, se c'è
    var st = getGlobal('state');
    var sel = st && st.selectedSpecies;
    if (sel && sel.cat && !has(t, ['in generale', 'altra specie'])) return { cat: sel.cat, name: sel.name || null };
    return null;
  }

  function productLinks(items) {
    var seen = {};
    return items.filter(function (p) { if (seen[p.url]) return false; seen[p.url] = 1; return true; })
      .slice(0, 5)
      .map(function (p) { return '<a class="paco-prod" href="' + esc(p.url) + '" target="_blank" rel="noopener">🛒 ' + esc(p.name) + '</a>'; })
      .join('');
  }
  var shopLink = '<a class="paco-shop" href="' + SHOP + '" target="_blank" rel="noopener">Vai su lavolieradibarbiani.it ↗</a>';

  function answerProducts(t) {
    var stage = stageFrom(t);

    if (APP === 'volatili') {
      var recs = getGlobal('PRODUCT_RECS');
      var found = findBirdCategory(t);
      if (!found || !recs || !recs[found.cat]) {
        pending = 'food';
        return { html: 'Volentieri! 🌾 Per consigliarti i prodotti giusti di <b>La Voliera di Barbiani</b> dimmi:<br>• di quale <b>specie</b> si tratta (es. Calopsite, Canarino, Colombo)<br>• se è un <b>pullo</b> o un <b>adulto</b>.<br>' + shopLink };
      }
      var block = recs[found.cat];
      var items = [];
      var stages = stage ? [stage] : ['pullo', 'adulto'];
      // integratori/antiparassitari richiesti -> prima quelli "salute", altrimenti prima i mangimi
      var health = has(t, ['salute', 'integrator', 'vitamin', 'antiparassit', 'parassit', 'muta', 'reidrat']);
      stages.forEach(function (s) {
        if (!block[s]) return;
        items = items.concat(health ? (block[s].health || []) : (block[s].feed || []));
      });
      var chi = found.name ? '<b>' + esc(found.name) + '</b>' : 'i <b>' + BIRD_CAT_NAME[found.cat] + '</b>';
      var fase = stage === 'pullo' ? ' (pullo)' : stage === 'adulto' ? ' (adulto)' : '';
      pending = null;
      return {
        html: 'Per ' + chi + fase + ' La Voliera di Barbiani consiglia:' + productLinks(items) +
          (stage ? '' : '<span class="paco-small">Se mi dici se è pullo o adulto restringo la scelta.</span>') +
          '<span class="paco-small">Le dosi e la gestione dei pasti le trovi anche in <b>' + L.info + '</b>.</span>' + shopLink
      };
    }

    if (APP === 'rettili' || APP === 'roditori') {
      var promo = getGlobal('PROMO_PRODUCTS') || [];
      var grp = null;
      for (var i = 0; i < SMALL_GROUPS.length; i++) if (has(' ' + t + ' ', SMALL_GROUPS[i].w)) { grp = SMALL_GROUPS[i]; break; }
      if (!grp) {
        pending = 'food';
        return { html: 'Volentieri! 🥬 Dimmi per quale animale cerchi il prodotto (es. criceto, cavia, tartaruga, geco) e ti porto ai prodotti giusti di <b>La Voliera di Barbiani</b>.<br>' + shopLink };
      }
      var matches = promo.filter(function (p) { var n = norm(p.name); return has(n, grp.p); });
      matches.push({ name: grp.cat === 'rettili' ? 'Tutti i mangimi per rettili' : 'Tutti i mangimi per conigli nani e roditori', url: SHOP + 'categoria-prodotto/linea-mangimi/' + grp.cat + '/' });
      pending = null;
      return { html: 'Ecco cosa trovi su La Voliera di Barbiani:' + productLinks(matches) + shopLink };
    }

    // altre categorie e pagine iniziali: rimando al sito
    pending = null;
    return {
      html: 'Per consigli su prodotti e alimentazione ti rimando a <b>La Voliera di Barbiani</b>: lì trovi mangimi, integratori e accessori e puoi chiedere direttamente al negozio. 🛒' +
        (!inApp ? '<span class="paco-small">Se apri la tua categoria (es. Volatili, Rettili, Roditori) posso suggerirti i prodotti specifici.</span>' : '') + shopLink
    };
  }

  /* =======================================================================
     DOMANDE SULL'APP
     ======================================================================= */
  // ogni voce: parole chiave -> risposta (+ eventuale sezione da aprire)
  var TOPICS = [
    { id: 'salute', w: ['malat', 'sta male', 'non mangia', 'sangue', 'diarrea', 'vomit', 'febbre', 'ferit', 'respira male', 'apatic', 'gonfi', 'emergenz', 'urgent', 'muore', 'morto', 'veterinar'],
      a: function () { return '⚠️ Se l\'animale sta male rivolgiti subito a un <b>veterinario esperto in animali esotici</b>' + (APP === 'cani' || APP === 'gatti' ? ' (o al tuo veterinario di fiducia)' : '') + ': io non posso fare diagnosi.<br>In <b>' + L.info + '</b> trovi i <b>segnali di allarme</b> e le <b>attenzioni particolari</b> per ogni ' + L.specie + ', e nel <b>Calendario</b> puoi segnare visite e medicinali.'; },
      go: 'info' },

    { id: 'genera', w: ['genera', 'scheda', 'schede', 'inserire', 'inserisco', 'aggiung esemplar', 'nuovo esemplar', 'nuovo animale', 'registrare un', 'aggiungere un animale', 'aggiungere un esemplare', 'come inizio', 'come si inizia', 'iniziare'],
      a: function () {
        return 'Per inserire nuovi animali vai su <b>🗂️ Inserimento dati</b>:<br>1. cerca o scrivi la ' + L.specie + ' nella barra di ricerca (è obbligatoria)<br>2. scegli il tipo (' + (APP === 'volatili' ? 'Adulto o Pullo' : APP === 'pesci' ? 'Acqua dolce o Acqua marina' : APP === 'invertebrati' ? 'Insetti e aracnidi o Crostacei e molluschi' : 'già impostato per la categoria') + ')<br>3. scrivi quanti esemplari vuoi inserire (max 60) e premi <b>✨ Genera schede</b><br>4. compila le schede e premi <b>💾 Salva dati</b>.';
      }, go: 'dati' },

    { id: 'salva', w: ['salva', 'salvare', 'salvo', 'salvataggio', 'non trovo i dati', 'persi i dati', 'perso i dati', 'dove finiscono'],
      a: function () { return 'Dopo aver compilato le schede premi <b>💾 Salva dati</b>: gli animali passano nello <b>📖 Storico</b>, dove restano in una cartella ciascuno. Le schede di inserimento si svuotano per lasciarti spazio a nuovi inserimenti.'; },
      go: 'dati' },

    { id: 'svuota', w: ['svuota', 'cancella le schede', 'cancellare le schede', 'eliminare le schede', 'elimina le schede', 'ricominciare'],
      a: function () { return '<b>🗑️ Svuota schede</b> cancella solo le schede che stai compilando ora (quelle non ancora salvate). Lo <b>Storico</b> non viene toccato. Attenzione: non si può annullare.'; },
      go: 'dati' },

    { id: 'storico', w: ['storico', 'cartell', 'cronologia', 'archivio', 'venduto', 'vendut', 'in struttura', 'modifica dati', 'modificare i dati', 'eliminare un', 'elimina un', 'eliminare esemplare'],
      a: function () { return 'Nello <b>📖 Storico</b> ogni ' + L.animale + ' salvato ha la sua cartella. Toccala per aprirla e:<br>• <b>➕ Aggiungi peso</b> e <b>➕ Aggiungi pasto</b><br>• <b>➕ Aggiungi informazione</b> o <b>✎ Modifica dati</b><br>• <b>✓</b> per segnarlo come non più in struttura (di nuovo per riattivarlo)<br>• <b>🗑 Elimina</b> per toglierlo.'; },
      go: 'storico' },

    { id: 'peso', w: ['peso', 'pesare', 'pesat', 'grammi', 'crescita'],
      a: function () { return 'Il peso si registra nello <b>📖 Storico</b>: apri la cartella dell\'' + L.animale + ' e premi <b>➕ Aggiungi peso</b>. L\'app mostra sempre l\'ultimo peso inserito. I pesi indicativi per ' + L.specie + ' li trovi in <b>' + L.info + '</b>.'; },
      go: 'storico' },

    { id: 'pasto', w: ['pasto', 'pasti', 'registra il pasto', 'ml ', 'millilitri', 'imbeccat'],
      a: function () { return 'Per registrare un pasto apri la cartella nello <b>📖 Storico</b> e premi <b>➕ Aggiungi pasto</b>: inserisci quantità (ml) e orario. Se vuoi un avviso per il prossimo pasto usa il <b>⏱️ Timer promemoria</b> in Inserimento dati.'; },
      go: 'storico' },

    { id: 'foto', w: ['foto', 'immagine', 'fotografia', 'galleria'],
      a: function () { return 'Puoi mettere una foto su ogni cartella dello <b>📖 Storico</b>: tocca l\'icona <b>📷</b> accanto alla cartella e scegli l\'immagine dalla galleria.'; },
      go: 'storico' },

    { id: 'fisici', w: ['cites', 'dati fisici', 'anello', 'microchip', 'genealog', 'pedigree'],
      a: function () { return APP === 'volatili'
        ? 'Nelle schede trovi il pulsante <b>📋 Dati CITES</b> per inserire i dati del documento. Una volta salvato, li rivedi aprendo la cartella nello Storico.'
        : 'Nelle schede trovi <b>🩺 Dati fisici (facoltativo)</b> per inserire caratteristiche e albero genealogico. Una volta salvato, li rivedi aprendo la cartella nello Storico.'; },
      go: 'dati' },

    { id: 'timer', w: ['timer', 'promemoria', 'sveglia', 'avvis', 'notific', 'ricordami', 'prossimo pasto'],
      a: function () { return 'Il <b>⏱️ Timer promemoria</b> è in fondo a <b>Inserimento dati</b>: scrivi tra quante ore vuoi l\'avviso e per cosa ti serve, poi premi <b>🔔 Attiva timer</b>. Consenti le notifiche quando il telefono lo chiede, altrimenti l\'avviso non arriva. <b>🗑️ Elimina timer</b> lo annulla.'; },
      go: 'dati' },

    { id: 'calendario', w: ['calendario', 'medicin', 'farmac', 'tratta', 'terapia', 'visita', 'visite', 'ripet', 'ricorren', 'ogni giorno', 'ogni settimana', 'ogni mese', 'ogni anno', 'giorni di fila', 'appuntament', 'compleann'],
      a: function () { return 'Nel <b>📆 Calendario</b> tocca un giorno per aggiungere <b>💊 Visite e medicinali</b> (con dosaggio) o <b>📝 Note</b>.<br>• <b>🔁 Ripeti ogni</b> N giorni, settimane, mesi o anni, per quante volte vuoi: le settimane cadono sempre nello stesso giorno della settimana, i mesi nello stesso numero del mese, gli anni nella stessa data.<br>• <b>🔔 Avvisami alle</b>: ricevi una notifica sul telefono a quell\'ora (premi <b>Attiva notifiche</b> in cima al calendario).' + (APP !== 'volatili' ? '<br>• Se inserisci la data di nascita, il compleanno 🎂 compare in automatico e ti arriva un avviso.' : ''); },
      go: 'calendar' },

    { id: 'note', w: ['nota', 'note', 'osservazion', 'appunt'],
      a: function () { return 'Le note puoi metterle in due posti:<br>• nel <b>📆 Calendario</b>, toccando un giorno → <b>📝 Note</b><br>• nella cartella dell\'' + L.animale + ' nello Storico, con <b>✎ Modifica dati</b>.'; },
      go: 'calendar' },

    { id: 'info', w: ['info', 'temperatur', 'umidit', 'sesso', 'sessaggio', 'maschio', 'femmina', 'svezzament', 'guida', 'scheda specie', 'informazion'],
      a: function () { return 'In <b>' + L.info + '</b> cerca la ' + L.specie + ' e trovi, divise tra <b>' + L.giovane + '</b> e <b>Adulto</b>: temperature e umidità, gestione dei pasti, segnali di allarme, come riconoscere il sesso, peso indicativo e attenzioni particolari.'; },
      go: 'info' },

    { id: 'specie', w: ['specie', 'razza', 'non trovo la', 'non c e la', 'manca la', 'cercare'],
      a: function () { return 'Scrivi il nome nella barra di ricerca 🔍: se la ' + L.specie + ' è in elenco la selezioni, altrimenti puoi scriverla tu e usarla lo stesso.'; },
      go: 'dati' },

    { id: 'registrati', w: ['registro', 'registrarmi', 'registrarsi', 'registrazione', 'creare un account', 'creo un account', 'nuovo account', 'iscriver', 'iscrizione'],
      a: function () { return 'Per registrarti:<br>1. ' + (APP === 'login' ? 'tocca' : 'nella pagina di accesso tocca') + ' <b>Registrati</b><br>2. scrivi email e password e premi <b>Registrati</b><br>3. apri l\'email che ti arriva (guarda anche nello <b>spam</b>) e clicca sul link di conferma<br>4. torna qui e premi <b>Accedi</b>.'; } },

    { id: 'emailconferma', w: ['non arriva', 'non mi arriva', 'non e arrivata', 'non ricevo', 'non ho ricevuto', 'link di conferma', 'email di conferma', 'mail di conferma', 'confermare l email', 'non confermato', 'troppe email'],
      a: function () { return 'Se l\'email di conferma non arriva:<br>• controlla la cartella <b>spam</b> o <b>promozioni</b><br>• verifica di aver scritto bene l\'indirizzo<br>• se hai chiesto più email di seguito attendi qualche minuto prima di riprovare.<br>Finché non confermi l\'email non puoi accedere.'; } },

    { id: 'password', w: ['password dimenticata', 'dimenticato la password', 'non ricordo la password', 'recuperare la password', 'cambiare password', 'reimpostare', 'password sbagliata', 'non riesco ad accedere', 'non riesco a entrare', 'non mi fa entrare', 'credenziali'],
      a: function () { return 'Se non riesci ad accedere controlla che email e password siano scritte bene e che l\'account sia stato <b>confermato via email</b>.<br>Se hai dimenticato la password:<br>1. ' + (APP === 'login' ? 'tocca' : 'nella pagina di accesso tocca') + ' <b>Password dimenticata?</b> sotto il pulsante Accedi<br>2. scrivi la tua email e premi <b>Invia link di recupero</b><br>3. apri il link che ti arriva (guarda anche nello <b>spam</b>) e scegli la nuova password.'; } },

    { id: 'account', w: ['account', 'accesso', 'accedere', 'login', 'registr', 'password', 'email', 'senza account', 'salta', 'cloud', 'cambio telefono', 'cambiare telefono', 'altro telefono', 'sincronizz', 'conferma'],
      a: function () { return 'Con un <b>account</b> (email e password) i dati sono salvati sul cloud e li ritrovi su ogni dispositivo. Dopo la registrazione conferma l\'email col link ricevuto (guarda anche nello spam).<br>⚠️ Se usi l\'app <b>senza account</b> i dati restano solo su questo telefono/browser: se lo cambi o cancelli i dati del browser li perdi.'; } },

    { id: 'esci', w: ['esci', 'esco', 'uscire', 'esco dall account', 'uscire dall account', 'logout', 'disconnett', 'cambiare account'],
      a: function () { return APP === 'login' ? 'Non sei ancora entrato: dopo l\'accesso trovi <b>Esci</b> nelle <b>⚙️ Impostazioni</b> in alto a destra.' : 'Per uscire dall\'account tocca <b>⚙️</b> in alto a destra e premi <b>🚪 Esci</b>.'; } },

    { id: 'impostazioni', w: ['impostazion', 'settings', 'documenti', 'istruzioni', 'manuale', 'profilo', 'lingua', 'language', 'tema', 'scuro', 'testo grande', 'esporta', 'importa', 'cancella dati', 'backup'],
      a: function () { return 'Tocca <b>⚙️</b> in alto a destra per aprire le <b>Impostazioni</b>: lingua, account ed Esci, tema chiaro/scuro, dimensione del testo, <b>⬇️ Esporta dati</b> (scarichi una copia; l\'importazione non c\'è), documenti e informazioni sull\'app.'; } },

    { id: 'storicogen', w: ['storico generale', 'storico di tutti', 'tutti gli animali', 'tutte le categorie', 'tutti i miei animali', 'storico completo'],
      a: function () { return 'Nella pagina di scelta delle categorie c\'è la scheda <b>📚 Storico generale</b>: riunisce gli animali salvati in <b>tutte</b> le categorie, con ricerca per nome o specie e filtri per categoria. Tocca un animale per vedere pesi, pasti e note, o per aprirlo nella sua categoria.'; } },

    { id: 'paco', w: ['chi sei', 'come ti chiami', 'sei un robot', 'sei vero', 'paco', 'pico'],
      a: function () { return 'Squaak! Sono <b>Paco</b> 🦜, il pappagallo di BirdLine! Ripeto le cose solo quando servono... servono, servono! 😄 Chiedimi come usare l\'app o un consiglio sui tuoi animali.'; } },

    { id: 'pubblicita', w: ['pubblicit', 'annunc', 'riquadro giallo', 'sponsor', 'offerta'],
      a: function () { return 'I riquadri <b>gialli tratteggiati</b> con la scritta <b>Pubblicità</b> sono annunci dei prodotti di <b>La Voliera di Barbiani</b>: puoi chiuderli con la ✕ e ricompaiono dopo un po\'.'; } },

    { id: 'home', w: ['torna', 'tornare', 'home', 'categori', 'cambiare app', 'altra app', 'quale app', 'scegliere','cani', 'gatti', 'rettili', 'roditori', 'volatili', 'uccelli', 'pesci', 'acquario', 'invertebrat', 'insett', 'ragn', 'tarantol'],
      a: function () { var c = '<b>Cani</b>, <b>Gatti</b>, <b>Rettili</b>, <b>Roditori</b>, <b>Volatili</b>, <b>Pesci</b> e <b>Invertebrati</b>'; return APP === 'login' ? 'Dopo l\'accesso (o dopo <b>Salta e continua senza account</b>) scegli la categoria: ' + c + '. Ogni categoria ha i suoi dati.' : inApp ? 'Con la freccia <b>←</b> in alto a destra torni alla scelta delle categorie: ' + c + ', più lo <b>📚 Storico generale</b>.' : 'Tocca la categoria che ti interessa: ' + c + '. Ogni categoria ha i suoi dati; lo <b>📚 Storico generale</b> li riunisce tutti.'; } },

    { id: 'installa', w: ['install', 'scaricare l app', 'schermata home', 'icona', 'offline', 'senza internet'],
      a: function () { return 'Puoi installare BirdLine come app:<br>• <b>Android</b> (Chrome): menu ⋮ → <b>Installa app</b><br>• <b>iPhone</b> (Safari): Condividi → <b>Aggiungi alla schermata Home</b>.<br>Una volta aperta, funziona anche senza internet.'; } }
  ];

  var GREET = ['ciao', 'salve', 'buongiorno', 'buonasera', 'hey', 'ehi'];
  var THANKS = ['grazie', 'perfetto', 'ok grazie', 'gentile', 'ottimo'];

  var pending = null; // 'food' quando Pico sta aspettando la specie per un consiglio prodotti

  function reply(raw) {
    var t = norm(raw);
    if (!t) return null;

    // stava aspettando la specie per i prodotti: qualsiasi risposta va lì
    if (pending === 'food') {
      var r = answerProducts(t);
      if (pending !== 'food') return r;   // ha capito
      pending = null;                      // non ha capito: non insiste
    }

    // salute prima di tutto
    if (has(t, TOPICS[0].w)) return pack(TOPICS[0]);

    // prodotti / alimentazione (ma "aggiungi pasto" è una domanda sull'app)
    var appFood = has(t, ['aggiung', 'registr', 'segna', 'inserisc', 'timer', 'storico', 'scheda']);
    if (has(t, FOOD_WORDS) && !appFood) return answerProducts(t);

    // argomenti dell'app: vince quello con più parole chiave trovate
    var best = null, score = 0;
    TOPICS.forEach(function (tp) {
      var s = 0;
      tp.w.forEach(function (w) { if (t.indexOf(w) >= 0) s += w.length; });
      if (s > score) { score = s; best = tp; }
    });
    if (best) return pack(best);

    if (has(t, THANKS)) return { html: 'Di nulla, di nulla! 🦜 Squaak! Se ti serve altro sono qui sul mio trespolo.' };
    if (has(t, GREET)) return { html: 'Ciao ciao! 👋🦜 Come posso esserti utile?', chips: true };

    return {
      miss: true,
      html: 'Cra-cra... 🤔 questa non l\'ho capita! Posso aiutarti a usare l\'app (schede, storico, calendario, timer…) oppure consigliarti prodotti di <b>La Voliera di Barbiani</b>. Prova qui sotto:',
      chips: true
    };
  }

  function pack(tp) {
    var out = { html: tp.a(), topic: tp.id };
    if (tp.go && inApp && document.querySelector('.nav-btn[data-view="' + tp.go + '"]')) out.go = tp.go;
    return out;
  }

  var GO_LABEL = { dati: '🗂️ Apri Inserimento dati', storico: '📖 Apri lo Storico', info: 'ℹ️ Apri ' + L.info, calendar: '📆 Apri il Calendario' };

  var CHIPS = inApp
    ? ['Come inserisco un ' + L.animale + '?', 'Come ripeto un promemoria?', 'Come ricevo le notifiche?', 'Cosa gli do da mangiare?']
    : APP === 'login'
    ? ['Come mi registro?', 'Non mi arriva l\'email di conferma', 'Account o senza account?', 'Come installo l\'app?']
    : APP === 'storico'
    ? ['Come cerco un animale?', 'Come modifico i dati?', 'Come esporto i dati?', 'Chi sei?']
    : ['Quale categoria scelgo?', 'Cos\'è lo storico generale?', 'Come installo l\'app?', 'Consigli sui prodotti'];

  var GO_LABEL = { dati: '🗂️ Apri Inserimento dati', storico: '📖 Apri lo Storico', info: 'ℹ️ Apri ' + L.info, calendar: '📆 Apri il Calendario' };

  /* =======================================================================
     INTELLIGENZA ARTIFICIALE (Supabase Edge Function "paco")
     ======================================================================= */
  var history = []; // conversazione per l'AI: [{role, content}]

  function md(text) {
    var h = esc(text);
    h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    h = h.replace(/(https?:\/\/(?:www\.)?lavolieradibarbiani\.it[^\s<)]*)/g, '<a class="paco-shop" href="$1" target="_blank" rel="noopener">$1</a>');
    h = h.replace(/(^|[\s(])((?:www\.)?lavolieradibarbiani\.it)(?![\w\/])/g, '$1<a class="paco-shop" href="' + SHOP + '" target="_blank" rel="noopener">$2</a>');
    return h.replace(/\n/g, '<br>');
  }

  function aiAvailable() {
    return !!(CFG.supabaseUrl && CFG.pacoFunction && navigator.onLine !== false && window.fetch);
  }

  function askAI(question) {
    var token = CFG.supabaseAnonKey;
    var sess = (window.supabase && window.supabase.auth && window.supabase.auth.getSession)
      ? window.supabase.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (s && s.access_token) token = s.access_token; }).catch(function () {})
      : Promise.resolve();
    var st = getGlobal('state');
    var species = st && st.selectedSpecies && st.selectedSpecies.name ? st.selectedSpecies.name : '';
    var msgs = history.concat([{ role: 'user', content: question }]).slice(-10);
    return sess.then(function () {
      var ctrl = window.AbortController ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
      return fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/functions/v1/' + CFG.pacoFunction, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, 'apikey': CFG.supabaseAnonKey },
        body: JSON.stringify({ messages: msgs, page: APP, species: species, lang: document.documentElement.lang || 'it' }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(tm);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (j) {
        if (!j || !j.reply) throw new Error('vuota');
        return j.reply;
      });
    });
  }

  /* =======================================================================
     INTERFACCIA
     ======================================================================= */
  var css = '' +
    '#paco-btn{position:fixed;right:16px;bottom:16px;z-index:9000;width:50px;height:50px;border-radius:50%;border:none;cursor:pointer;' +
      'background:linear-gradient(150deg,#3cb371,#1f7a4d);color:#fff;font-size:26px;box-shadow:0 6px 16px rgba(20,90,50,.35);display:flex;align-items:center;justify-content:center;transition:transform .15s;padding:0;}' +
    '#paco-btn:hover{transform:scale(1.06) rotate(-6deg);}' +
    '#paco-btn .paco-badge{position:absolute;top:-6px;left:50%;transform:translateX(-50%);background:#ee5f5a;color:#fff;font:800 10px/1 system-ui,sans-serif;padding:3px 6px;border-radius:9px;white-space:nowrap;}' +
    '#paco-panel{position:fixed;right:16px;bottom:78px;z-index:9001;width:310px;max-width:calc(100vw - 24px);height:430px;max-height:calc(100vh - 100px);' +
      'background:#fff;border:1px solid rgba(60,179,113,.3);border-radius:18px;box-shadow:0 14px 40px rgba(20,60,40,.25);display:none;flex-direction:column;overflow:hidden;' +
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#2f3a35;}' +
    '#paco-panel.open{display:flex;}' +
    '.paco-head{display:flex;align-items:center;gap:8px;padding:9px 12px;background:linear-gradient(120deg,#3cb371,#1f7a4d);color:#fff;}' +
    '.paco-head .av{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:19px;}' +
    '.paco-head b{display:block;font-size:.92rem;} .paco-head small{opacity:.9;font-size:.68rem;}' +
    '.paco-head button{margin-left:auto;background:transparent;border:none;color:#fff;font-size:1.1rem;cursor:pointer;padding:4px 6px;border-radius:8px;}' +
    '.paco-head button:hover{background:rgba(255,255,255,.15);}' +
    '.paco-body{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px;background:#f5faf7;}' +
    '.paco-msg{max-width:90%;padding:8px 10px;border-radius:13px;font-size:.82rem;line-height:1.42;word-wrap:break-word;}' +
    '.paco-msg.bot{background:#fff;border:1px solid rgba(60,179,113,.22);border-bottom-left-radius:4px;align-self:flex-start;}' +
    '.paco-msg.me{background:#3cb371;color:#fff;border-bottom-right-radius:4px;align-self:flex-end;}' +
    '.paco-prod{display:block;margin-top:5px;padding:6px 8px;border-radius:8px;background:rgba(60,179,113,.10);color:#1f5f3d;text-decoration:none;font-weight:600;font-size:.77rem;}' +
    '.paco-prod:hover{background:rgba(60,179,113,.2);}' +
    '.paco-shop{display:inline-block;margin-top:6px;font-weight:800;font-size:.77rem;color:#ee5f5a;text-decoration:none;word-break:break-all;}' +
    '.paco-shop:hover{text-decoration:underline;}' +
    '.paco-small{display:block;margin-top:5px;font-size:.72rem;color:#7c8a83;}' +
    '.paco-go{display:inline-block;margin-top:6px;border:none;border-radius:9px;padding:6px 9px;background:#1f7a4d;color:#fff;font-weight:700;font-size:.75rem;cursor:pointer;}' +
    '.paco-chips{display:flex;flex-wrap:wrap;gap:5px;align-self:flex-start;}' +
    '.paco-chip{border:1.5px solid rgba(60,179,113,.45);background:#fff;color:#1f5f3d;border-radius:999px;padding:5px 9px;font-size:.74rem;font-weight:600;cursor:pointer;}' +
    '.paco-chip:hover{background:rgba(60,179,113,.12);}' +
    '.paco-typing{align-self:flex-start;color:#7c8a83;font-size:.76rem;padding:2px 4px;}' +
    '#paco-panel .paco-form{display:flex;flex-direction:row;align-items:stretch;gap:6px;padding:8px;margin:0;border-top:1px solid rgba(60,179,113,.2);background:#fff;}' +
    '.paco-form input{flex:1;min-width:0;padding:9px 11px;border-radius:11px;border:1.5px solid rgba(60,179,113,.3);font:inherit;font-size:16px;background:#f5faf7;}' +
    '.paco-form input:focus{outline:none;border-color:#3cb371;}' +
    '.paco-form button{border:none;border-radius:11px;padding:0 13px;background:#3cb371;color:#fff;font-weight:800;cursor:pointer;font-size:1rem;}' +
    '@media(max-width:640px){#paco-panel{right:10px;left:10px;width:auto;max-width:none;bottom:10px;height:min(72vh,520px);max-height:none;}}';

  function build() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var btn = document.createElement('button');
    btn.id = 'paco-btn';
    btn.type = 'button';
    btn.title = 'Chiedi a Paco';
    btn.setAttribute('aria-label', 'Apri Paco, il pappagallo assistente di BirdLine');
    btn.innerHTML = '🦜<span class="paco-badge">Paco</span>';

    var panel = document.createElement('div');
    panel.id = 'paco-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Chat con Paco');
    panel.innerHTML =
      '<div class="paco-head"><div class="av">🦜</div><div><b>Paco</b><small>Il pappagallo di BirdLine</small></div>' +
      '<button type="button" id="paco-close" aria-label="Chiudi">✕</button></div>' +
      '<div class="paco-body" id="paco-body" aria-live="polite"></div>' +
      '<form class="paco-form" id="paco-form" autocomplete="off">' +
      '<input type="text" id="paco-input" placeholder="Chiedi a Paco..." maxlength="500">' +
      '<button type="submit" aria-label="Invia">➤</button></form>';

    document.body.appendChild(panel);
    document.body.appendChild(btn);

    var body = panel.querySelector('#paco-body');
    var input = panel.querySelector('#paco-input');
    var started = false, busy = false;

    function scroll() { body.scrollTop = body.scrollHeight; }

    function addMe(text) {
      var d = document.createElement('div');
      d.className = 'paco-msg me';
      d.textContent = text;
      body.appendChild(d);
      scroll();
    }

    function addBot(r) {
      var d = document.createElement('div');
      d.className = 'paco-msg bot';
      d.innerHTML = r.html;
      if (r.go) {
        var g = document.createElement('button');
        g.type = 'button';
        g.className = 'paco-go';
        g.textContent = GO_LABEL[r.go] || 'Apri';
        g.addEventListener('click', function () {
          var nav = document.querySelector('.nav-btn[data-view="' + r.go + '"]');
          if (nav) nav.click();
          if (window.innerWidth <= 640) close();
        });
        d.appendChild(document.createElement('br'));
        d.appendChild(g);
      }
      body.appendChild(d);
      if (r.chips) addChips();
      scroll();
    }

    function addChips() {
      var wrap = document.createElement('div');
      wrap.className = 'paco-chips';
      CHIPS.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'paco-chip';
        b.textContent = c;
        b.addEventListener('click', function () { wrap.remove(); ask(c); });
        wrap.appendChild(b);
      });
      body.appendChild(wrap);
    }

    function ask(text) {
      text = String(text || '').trim();
      if (!text || busy) return;
      addMe(text);
      var old = body.querySelectorAll('.paco-chips');
      for (var i = 0; i < old.length; i++) old[i].remove();
      var typing = document.createElement('div');
      typing.className = 'paco-typing';
      typing.textContent = 'Paco sta sbattendo le ali… 🪶';
      body.appendChild(typing);
      scroll();

      var local = reply(text) || { html: 'Scrivimi pure la tua domanda 🦜', chips: true };
      // i consigli prodotto hanno link veri al negozio: rispondo subito con quelli
      var useLocal = !aiAvailable() || /paco-prod/.test(local.html);
      if (useLocal) {
        setTimeout(function () { typing.remove(); addBot(local); }, 400);
        history.push({ role: 'user', content: text }, { role: 'assistant', content: local.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
        return;
      }
      busy = true;
      askAI(text).then(function (ans) {
        typing.remove();
        history.push({ role: 'user', content: text }, { role: 'assistant', content: ans });
        addBot({ html: md(ans), go: local.go });
      }).catch(function () {
        typing.remove();
        history.push({ role: 'user', content: text });
        addBot(local); // AI non raggiungibile: risposta preimpostata
      }).then(function () { busy = false; });
    }

    function open() {
      panel.classList.add('open');
      btn.style.display = window.innerWidth <= 640 ? 'none' : 'flex';
      if (!started) {
        started = true;
        addBot({ html: 'Squaak! Ciao, sono <b>Paco</b> 🦜<br>Il pappagallo di BirdLine: chiedimi tutto sull\'app o sui tuoi animali!', chips: true });
      }
      if (window.innerWidth > 640) setTimeout(function () { input.focus(); }, 50);
    }
    function close() {
      panel.classList.remove('open');
      btn.style.display = 'flex';
    }

    // nelle categorie in basso a destra ci sono "Salva dati" e "Svuota schede": Paco si mette sopra
    var actions = document.querySelector('.action-group');
    function place() {
      var gap = window.innerWidth <= 640 ? 12 : 16;
      var h = actions ? actions.getBoundingClientRect().height : 0;
      var b = actions ? gap + h + 10 : gap;
      btn.style.bottom = b + 'px';
      btn.style.right = gap + 'px';
      if (window.innerWidth > 640) {
        panel.style.bottom = (b + 60) + 'px';
        panel.style.maxHeight = 'calc(100vh - ' + (b + 80) + 'px)';
      } else { panel.style.bottom = ''; panel.style.maxHeight = ''; }
      try { document.dispatchEvent(new CustomEvent('paco:placed')); } catch (e) {}
    }
    place();
    window.addEventListener('resize', place);
    if (actions && window.ResizeObserver) new ResizeObserver(place).observe(actions);

    btn.addEventListener('click', function () { panel.classList.contains('open') ? close() : open(); });
    panel.querySelector('#paco-close').addEventListener('click', close);
    panel.querySelector('#paco-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value;
      input.value = '';
      ask(v);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();

  // per i test: window.Paco.reply("domanda")
  window.Paco = { reply: reply };
})();
