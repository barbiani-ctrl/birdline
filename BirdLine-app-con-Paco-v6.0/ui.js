/* =======================================================================
   BirdLine — interfaccia comune a tutte le pagine
   - lingua (italiano predefinito + en, es, fr, de, pt, ar, zh)
   - rotellina ⚙️ sempre in alto a destra e pannello Impostazioni
   - tema chiaro/scuro, dimensione testo, backup, esci, info, cancella dati
   Va incluso nel <head> di ogni pagina:  <script src="ui.js"></script>
   Le traduzioni stanno in lang/<codice>.js
   ======================================================================= */
(function () {
  'use strict';

  var APP_VERSION = '6.0';
  var LANG_KEY = 'birdline_lang';
  var THEME_KEY = 'birdline_theme';      // 'light' | 'dark' | 'auto'
  var SIZE_KEY = 'birdline_textsize';    // 'normal' | 'large' | 'xlarge'
  var SKIP_KEY = 'birdline_skip_auth';
  var SITE_URL = 'https://www.lavolieradibarbiani.it';

  var LANGS = [
    { code: 'it', name: 'Italiano', flag: '🇮🇹' },
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'pt', name: 'Português', flag: '🇵🇹' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    { code: 'zh', name: '中文', flag: '🇨🇳' }
  ];

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var lang = lsGet(LANG_KEY) || 'it';
  if (!LANGS.some(function (l) { return l.code === lang; })) lang = 'it';

  var html = document.documentElement;
  html.setAttribute('lang', lang);
  if (lang === 'ar') html.setAttribute('dir', 'rtl');

  /* ---------------- tema e dimensione testo (subito, senza sfarfallio) ---------------- */
  function applyPrefs() {
    var theme = lsGet(THEME_KEY) || 'light';
    var dark = theme === 'dark' || (theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.classList.toggle('bl-dark', !!dark);
    var size = lsGet(SIZE_KEY) || 'normal';
    html.classList.remove('bl-size-large', 'bl-size-xlarge');
    if (size === 'large') html.classList.add('bl-size-large');
    if (size === 'xlarge') html.classList.add('bl-size-xlarge');
  }
  applyPrefs();

  var css = '' +
    'html.bl-dark{filter:invert(1) hue-rotate(180deg);background:#fff;}' +
    'html.bl-dark img,html.bl-dark video,html.bl-dark canvas,html.bl-dark .bl-keep{filter:invert(1) hue-rotate(180deg);}' +
    'html.bl-dark img.brand-logo,html.bl-dark .logo img.main,html.bl-dark .authgate-logo img:first-child,html.bl-dark #splashScreen img,html.bl-dark img[src*="birdline-"]{filter:none;}' +
    // logo La Voliera: sfondo trasparente, nel tema scuro un leggero alone chiaro rende leggibile la scritta blu
    'html.bl-dark img[src*="voliera-logo"]{filter:invert(1) hue-rotate(180deg) drop-shadow(0 0 1.5px rgba(255,255,255,.85));background:transparent!important;}' +
    'html.bl-size-large body{zoom:1.12;}' +
    'html.bl-size-xlarge body{zoom:1.25;}' +
    '#blTopBar{position:fixed;top:10px;right:12px;z-index:2147483000;display:flex;align-items:center;gap:8px;flex-direction:row;}' +
    'html[dir=rtl] #blTopBar{right:auto;left:12px;}' +
    '#blTopBar > *{flex-shrink:0;}' +
    '.topbar{padding-inline-end:calc(var(--bl-bar-w,110px) + 22px) !important;}' +
    '#blTopBar #backHomeBtn{position:static !important;top:auto !important;right:auto !important;width:40px !important;height:40px !important;}' +
    '#blGear{width:44px;height:44px;border-radius:50%;border:1px solid rgba(139,158,232,.35);background:#fff;' +
      'box-shadow:0 4px 12px rgba(43,47,119,.25);font-size:22px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:transform .25s;}' +
    '#blGear:hover{transform:rotate(30deg);}' +
    '#blLangPick{height:40px;border-radius:20px;border:1px solid rgba(139,158,232,.35);background:#fff;color:#2b2f77;font:700 14px system-ui,sans-serif;' +
      'padding:0 10px;box-shadow:0 4px 12px rgba(43,47,119,.18);cursor:pointer;max-width:160px;}' +
    '#blSetOverlay{position:fixed;inset:0;z-index:2147483600;background:rgba(30,33,70,.45);display:none;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto;}' +
    '#blSetOverlay.open{display:flex;}' +
    '#blSetBox{background:#fff;color:#2b2f45;width:100%;max-width:460px;border-radius:20px;box-shadow:0 20px 50px rgba(0,0,0,.25);margin:40px 0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15px;}' +
    '#blSetBox header{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid #eceefa;}' +
    '#blSetBox header h3{margin:0;font-size:18px;}' +
    '#blSetBox header button{border:none;background:#f1f2fb;border-radius:50%;width:34px;height:34px;font-size:16px;cursor:pointer;}' +
    '#blSetBox section{padding:14px 18px;border-bottom:1px solid #f1f2fb;}' +
    '#blSetBox section:last-child{border-bottom:none;}' +
    '#blSetBox h4{margin:0 0 10px;font-size:14px;color:#2b2f77;}' +
    '#blSetBox .row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;}' +
    '#blSetBox .row:last-child{margin-bottom:0;}' +
    '#blSetBox select{padding:8px 10px;border-radius:10px;border:1.5px solid #d9dcf3;background:#f8f9ff;font-size:14px;color:inherit;}' +
    '#blSetBox .seg{display:flex;gap:6px;flex-wrap:wrap;}' +
    '#blSetBox .seg button,#blSetBox .btn{border:1.5px solid #d9dcf3;background:#f8f9ff;color:#2b2f77;border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px;cursor:pointer;}' +
    '#blSetBox .seg button.on{background:#6b81da;border-color:#6b81da;color:#fff;}' +
    '#blSetBox .btn.primary{background:#2b2f77;border-color:#2b2f77;color:#fff;}' +
    '#blSetBox .btn.danger{background:#fff;border-color:#ee5f5a;color:#d75a56;}' +
    '#blSetBox .note{font-size:12.5px;color:#7a7f9e;margin:6px 0 0;line-height:1.45;}' +
    '#blSetBox .doc-t{width:100%;text-align:start;margin-bottom:6px;}' +
    '#blSetBox .doc-c{white-space:pre-wrap;font-size:13px;line-height:1.5;background:#fafbff;border:1px solid #eceefa;border-radius:10px;padding:10px 12px;max-height:260px;overflow-y:auto;margin-bottom:8px;}' +
    '#blSetBox a{color:#5C6FC2;font-weight:700;}' +
    '#blSetMsg{font-size:13px;font-weight:700;margin-top:8px;min-height:1em;}' +
    '@media(max-width:640px){#blTopBar{top:6px;right:6px;gap:6px;}html[dir=rtl] #blTopBar{left:6px;}#blGear{width:40px;height:40px;font-size:20px;}#blLangPick{height:36px;}}';
  var st = document.createElement('style');
  st.id = 'blUiStyle';
  st.textContent = css;
  (document.head || html).appendChild(st);

  /* ---------------- motore traduzioni ---------------- */
  var DICT = {};      // testo italiano normalizzato -> traduzione
  var PATTERNS = [];  // { re, out } per i testi con {0},{1}...

  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }

  function addDict(code, obj) {
    if (code !== lang) return;
    for (var k in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
      var nk = norm(k);
      DICT[nk] = obj[k];
      if (/\{\d+\}/.test(nk)) {
        var src = nk.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{(\d+)\\?\}/g, '{$1}');
        var order = [];
        src = src.replace(/\{(\d+)\}/g, function (_, n) { order.push(+n); return '(.+?)'; });
        try { PATTERNS.push({ re: new RegExp('^' + src + '$'), out: obj[k], order: order }); } catch (e) {}
      }
    }
  }

  function lookup(core) {
    if (Object.prototype.hasOwnProperty.call(DICT, core)) return DICT[core];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = PATTERNS[i].re.exec(core);
      if (m) {
        var p = PATTERNS[i], vals = {};
        for (var j = 0; j < p.order.length; j++) {
          var v = m[j + 1], tv = Object.prototype.hasOwnProperty.call(DICT, norm(v)) ? DICT[norm(v)] : v;
          vals[p.order[j]] = tv;
        }
        return p.out.replace(/\{(\d+)\}/g, function (_, n) { return vals[n] != null ? vals[n] : ''; });
      }
    }
    return null;
  }

  var SPLIT = /(\n+|:\s+|\.\s+|!\s+|\?\s+|\s+[—–·•→]\s+|\s*\|\s*)/;
  function tr(s) {
    if (lang === 'it' || s == null) return s;
    s = String(s);
    var core = norm(s);
    if (!core || !/[A-Za-zÀ-ÿ]/.test(core)) return s;
    var out = lookup(core);
    if (out == null) {
      // frase composta: traduco i pezzi riconosciuti
      var parts = s.split(SPLIT), any = false;
      if (parts.length > 1) {
        for (var i = 0; i < parts.length; i += 2) {
          var pc = norm(parts[i]);
          if (!pc) continue;
          var sep = parts[i + 1] || '';
          var punct = (sep.match(/^\s*([:.!?])/) || [])[1];
          var t = punct ? lookup(pc + punct) : null;
          if (t != null) { parts[i] = t; parts[i + 1] = sep.replace(/^\s*[:.!?]/, ''); any = true; continue; }
          t = lookup(pc);
          if (t != null) { parts[i] = t; any = true; }
        }
      }
      if (!any) return s;
      out = parts.join('');
    }
    var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    return lead + out + trail;
  }

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 0 };
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var lastSet = new WeakMap();

  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP_TAGS[e.tagName] || e.isContentEditable || (e.hasAttribute && e.hasAttribute('data-noi18n'))) return true;
    }
    return false;
  }
  function doText(n) {
    var v = n.nodeValue;
    if (!v || lastSet.get(n) === v) return;
    if (!n.parentNode || skipEl(n.parentNode)) return;
    var t = tr(v);
    if (t !== v) { lastSet.set(n, t); n.nodeValue = t; }
  }
  function doAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a), mk = '__bl_' + a;
      if (el[mk] === v) continue;
      var t = tr(v);
      el[mk] = t;
      if (t !== v) el.setAttribute(a, t);
    }
    if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) {
      var tv = tr(el.value); if (tv !== el.value) el.value = tv;
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skipEl(root)) return; doAttrs(root); }
    var w = document.createTreeWalker(root, 5 /* element + text */, null);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else if (SKIP_TAGS[n.tagName]) continue;
      else doAttrs(n);
    }
  }

  function startTranslating() {
    if (lang === 'it') return;
    if (document.title) document.title = tr(document.title);
    walk(document.body);
    var mo = new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes') { if (r.target.nodeType === 1 && !skipEl(r.target)) doAttrs(r.target); }
        else for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    var tt = document.querySelector('title');
    if (tt) new MutationObserver(function () { var t = tr(document.title); if (t !== document.title) document.title = t; }).observe(tt, { childList: true });
  }

  // finestre di sistema
  if (lang !== 'it') {
    var _a = window.alert, _c = window.confirm, _p = window.prompt;
    window.alert = function (m) { return _a.call(window, tr(m)); };
    window.confirm = function (m) { return _c.call(window, tr(m)); };
    window.prompt = function (m, d) { return _p.call(window, tr(m), d); };
    var _N = window.Notification;
    if (_N) {
      try {
        var NN = function (title, opts) {
          opts = opts || {};
          if (opts.body) opts.body = tr(opts.body);
          return new _N(tr(title), opts);
        };
        NN.prototype = _N.prototype;
        Object.defineProperty(NN, 'permission', { get: function () { return _N.permission; } });
        NN.requestPermission = function () { return _N.requestPermission.apply(_N, arguments); };
        window.Notification = NN;
      } catch (e) {}
    }
  }

  window.BL_I18N = { add: addDict, t: tr, lang: lang, langs: LANGS };
  window.t = window.t || tr;

  // carica il dizionario della lingua scelta (sincrono, prima del contenuto della pagina)
  if (lang !== 'it' && document.readyState === 'loading') {
    document.write('<script src="lang/' + lang + '.js?v=' + APP_VERSION + '"><\/script>');
  }

  /* ---------------- impostazioni ---------------- */
  var T = function (s) { return tr(s); };

  function authInfo() {
    var email = window.currentUserEmail || null, logged = !!email;
    if (!email) {
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (/^sb-.*-auth-token$/.test(k)) {
            var o = JSON.parse(localStorage.getItem(k));
            if (o && o.user && o.user.email) { email = o.user.email; logged = true; }
          }
        }
      } catch (e) {}
    }
    return { email: email, logged: logged, skipped: lsGet(SKIP_KEY) === '1' };
  }

  function dataKeys() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^(nido_|birdline_)/.test(k) && k !== SKIP_KEY) out.push(k);
      }
    } catch (e) {}
    return out;
  }

  function setMsg(text, ok) {
    var m = document.getElementById('blSetMsg');
    if (!m) return;
    m.textContent = text;
    m.style.color = ok ? '#4C8C55' : '#d75a56';
  }

  function exportBackup() {
    var data = {};
    dataKeys().forEach(function (k) { data[k] = lsGet(k); });
    var payload = { app: 'BirdLine', version: APP_VERSION, created: new Date().toISOString(), data: data };
    var blob = new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    var d = new Date();
    a.download = 'birdline-backup-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    setMsg(T('Backup scaricato.'), true);
  }

  function clearLocal() {
    if (!confirm('Vuoi cancellare tutti i dati salvati su questo dispositivo? I dati sul cloud (se hai un account) non vengono toccati. Questa azione non si può annullare.')) return;
    var keep = [LANG_KEY, THEME_KEY, SIZE_KEY];
    dataKeys().forEach(function (k) { if (keep.indexOf(k) < 0) lsDel(k); });
    setMsg(T('Dati locali cancellati.'), true);
    setTimeout(function () { location.reload(); }, 900);
  }

  function logout() {
    var done = function () {
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i);
          if (/^sb-.*-auth-token$/.test(k)) localStorage.removeItem(k);
        }
      } catch (e) {}
      lsDel(SKIP_KEY);
      location.href = 'index.html';
    };
    try {
      if (window.supabase && window.supabase.auth && window.supabase.auth.signOut) {
        var t = setTimeout(done, 2500);
        window.supabase.auth.signOut().then(function () { clearTimeout(t); done(); }, function () { clearTimeout(t); done(); });
        return;
      }
    } catch (e) {}
    done();
  }

  function setLang(code) {
    lsSet(LANG_KEY, code);
    location.reload();
  }

  /* ---------- Installazione come app (PC e telefono) ---------- */
  var installPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installPrompt = e;
  });
  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    var ov = document.getElementById('blSetOverlay');
    if (ov && ov.classList.contains('open')) openSettings();
  });
  function isInstalled() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function installSection() {
    var h = '<section><h4>📲 Installa app</h4>';
    if (isInstalled()) {
      h += '<p class="note">✅ BirdLine è installata su questo dispositivo.</p>';
    } else if (installPrompt) {
      h += '<div class="row"><span></span><button type="button" class="btn primary" id="blSetInstall">📲 Installa BirdLine</button></div>';
      h += '<p class="note">Funziona su PC e telefono: BirdLine si apre in una sua finestra, come un programma.</p>';
    } else if (isIOS()) {
      h += '<p class="note">Su iPhone/iPad apri BirdLine con Safari, tocca Condividi e poi «Aggiungi alla schermata Home».</p>';
    } else {
      h += '<p class="note">Per installarla apri BirdLine con Chrome o Edge e usa l\'icona di installazione nella barra degli indirizzi (oppure il menu ⋮ → «Installa app»).</p>';
    }
    return h + '</section>';
  }
  function doInstall() {
    if (!installPrompt) return;
    var p = installPrompt;
    installPrompt = null;
    p.prompt();
    p.userChoice.then(function () { openSettings(); }, function () {});
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function langOptions() {
    return LANGS.map(function (l) {
      return '<option value="' + l.code + '"' + (l.code === lang ? ' selected' : '') + '>' + l.flag + ' ' + l.name + '</option>';
    }).join('');
  }

  function buildSettings() {
    var a = authInfo();
    var theme = lsGet(THEME_KEY) || 'light';
    var size = lsGet(SIZE_KEY) || 'normal';
    var onLogin = !!document.getElementById('authForm');
    var docs = (typeof SETTINGS_DOCS !== 'undefined' && SETTINGS_DOCS && SETTINGS_DOCS.length) ? SETTINGS_DOCS : null; // eslint-disable-line no-undef

    var h = '';
    h += '<header><h3>⚙️ Impostazioni</h3><button type="button" id="blSetClose" aria-label="Chiudi">✕</button></header>';

    h += '<section><h4>🌐 Lingua</h4><div class="row"><select id="blSetLang" data-noi18n>' + langOptions() + '</select></div></section>';

    h += '<section><h4>👤 Account</h4>';
    if (a.logged) {
      h += '<div class="row"><span>Email account:</span><strong data-noi18n>' + esc(a.email) + '</strong></div>';
      h += '<div class="row"><span></span><button type="button" class="btn danger" id="blSetLogout">🚪 Esci</button></div>';
    } else if (!onLogin) {
      h += '<p class="note">Nessun account collegato: stai usando l\'app senza login, i dati restano solo su questo dispositivo.</p>';
      h += '<div class="row" style="margin-top:8px"><span></span><button type="button" class="btn primary" id="blSetLogout">🔑 Accedi</button></div>';
    } else {
      h += '<p class="note">Accedi o registrati per salvare i dati sul cloud.</p>';
    }
    h += '</section>';

    h += '<section><h4>🎨 Aspetto</h4>';
    h += '<div class="row"><span>Tema</span><div class="seg" id="blSetTheme">' +
      '<button type="button" data-v="light"' + (theme === 'light' ? ' class="on"' : '') + '>☀️ Chiaro</button>' +
      '<button type="button" data-v="dark"' + (theme === 'dark' ? ' class="on"' : '') + '>🌙 Scuro</button>' +
      '<button type="button" data-v="auto"' + (theme === 'auto' ? ' class="on"' : '') + '>🔄 Automatico</button></div></div>';
    h += '<div class="row"><span>Dimensione testo</span><div class="seg" id="blSetSize">' +
      '<button type="button" data-v="normal"' + (size === 'normal' ? ' class="on"' : '') + '>A</button>' +
      '<button type="button" data-v="large"' + (size === 'large' ? ' class="on"' : '') + ' style="font-size:15px">A</button>' +
      '<button type="button" data-v="xlarge"' + (size === 'xlarge' ? ' class="on"' : '') + ' style="font-size:18px">A</button></div></div>';
    h += '</section>';

    h += installSection();

    h += '<section><h4>💾 Esporta i dati</h4>';
    h += '<div class="row"><button type="button" class="btn primary" id="blSetExport">⬇️ Esporta dati</button></div>';
    h += '<p class="note">Scarica in un file una copia di tutti i dati delle categorie presenti su questo dispositivo, da conservare.</p>';
    h += '</section>';

    if (docs) {
      h += '<section><h4>📄 Documenti</h4>';
      docs.forEach(function (d, i) {
        h += '<button type="button" class="btn doc-t" data-doc="' + i + '">📄 ' + esc(d.title) + '</button>' +
          '<div class="doc-c" id="blDoc' + i + '" style="display:none">' + esc(d.content) + '</div>';
      });
      h += '</section>';
    }

    h += '<section><h4>ℹ️ Informazioni</h4>';
    h += '<div class="row"><span>Versione app</span><strong data-noi18n>BirdLine ' + APP_VERSION + '</strong></div>';
    h += '<div class="row"><span>Realizzato da:</span><a href="' + SITE_URL + '" target="_blank" rel="noopener" data-noi18n>La Voliera di Barbiani ↗</a></div>';
    h += '<div class="row" style="margin-top:10px"><span></span><button type="button" class="btn danger" id="blSetClear">🗑️ Cancella dati locali</button></div>';
    h += '<p class="note">Per ogni dubbio sanitario o comportamentale rivolgersi sempre a un medico veterinario esperto.</p>';
    h += '<div id="blSetMsg" role="status"></div>';
    h += '</section>';
    return h;
  }

  function openSettings() {
    var ov = document.getElementById('blSetOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'blSetOverlay';
      ov.innerHTML = '<div id="blSetBox" role="dialog" aria-modal="true"></div>';
      ov.addEventListener('click', function (e) { if (e.target === ov) closeSettings(); });
      document.body.appendChild(ov);
    }
    var box = document.getElementById('blSetBox');
    box.innerHTML = buildSettings();
    box.querySelector('#blSetClose').onclick = closeSettings;
    box.querySelector('#blSetLang').onchange = function () { setLang(this.value); };
    var lo = box.querySelector('#blSetLogout'); if (lo) lo.onclick = logout;
    box.querySelectorAll('#blSetTheme button').forEach(function (b) {
      b.onclick = function () { lsSet(THEME_KEY, b.dataset.v); applyPrefs(); openSettings(); };
    });
    box.querySelectorAll('#blSetSize button').forEach(function (b) {
      b.onclick = function () { lsSet(SIZE_KEY, b.dataset.v); applyPrefs(); openSettings(); };
    });
    box.querySelector('#blSetExport').onclick = exportBackup;
    box.querySelector('#blSetClear').onclick = clearLocal;
    var ib = box.querySelector('#blSetInstall'); if (ib) ib.onclick = doInstall;
    box.querySelectorAll('[data-doc]').forEach(function (b) {
      b.onclick = function () { var c = document.getElementById('blDoc' + b.dataset.doc); c.style.display = c.style.display === 'none' ? 'block' : 'none'; };
    });
    ov.classList.add('open');
  }
  function closeSettings() {
    var ov = document.getElementById('blSetOverlay');
    if (ov) ov.classList.remove('open');
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSettings(); });

  function buildTopBar() {
    if (document.getElementById('blTopBar')) return;
    var bar = document.createElement('div');
    bar.id = 'blTopBar';

    // pagina di accesso: scelta lingua sempre visibile
    if (document.getElementById('authForm')) {
      var sel = document.createElement('select');
      sel.id = 'blLangPick';
      sel.setAttribute('aria-label', 'Lingua');
      sel.setAttribute('data-noi18n', '');
      sel.innerHTML = langOptions();
      sel.onchange = function () { setLang(sel.value); };
      bar.appendChild(sel);
    }

    // badge utente e freccia "home" delle app: dentro la stessa barra, così non coprono la rotellina
    var user = document.getElementById('user-info-section');
    if (user) bar.appendChild(user);
    var home = document.getElementById('backHomeBtn');
    if (home) bar.appendChild(home);

    var gear = document.createElement('button');
    gear.type = 'button';
    gear.id = 'blGear';
    gear.title = 'Impostazioni';
    gear.setAttribute('aria-label', 'Impostazioni');
    gear.textContent = '⚙️';
    gear.onclick = openSettings;
    bar.appendChild(gear);

    // vecchia rotellina e vecchia barra delle app: non servono più
    var oldGear = document.getElementById('btn-settings'); if (oldGear) oldGear.remove();
    var oldBar = document.getElementById('topRightBar'); if (oldBar && !oldBar.children.length) oldBar.remove();

    document.body.appendChild(bar);
    if (lang !== 'it') walk(bar);
    // lascio spazio alla barra nella testata delle app, così non copre i pulsanti
    var fit = function () { html.style.setProperty('--bl-bar-w', bar.offsetWidth + 'px'); };
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(bar);
  }

  // le app chiamano openSettingsModal(): uso il nuovo pannello
  window.openSettingsModal = openSettings;
  window.closeSettingsModal = closeSettings;
  window.BL_openSettings = openSettings;

  function onReady() {
    buildTopBar();
    startTranslating();
    window.openSettingsModal = openSettings;
    window.closeSettingsModal = closeSettings;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();

  if (window.matchMedia) {
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyPrefs); } catch (e) {}
  }
})();
