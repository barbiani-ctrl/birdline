/* =======================================================================
   BirdLine — funzioni comuni alle pagine delle categorie
   1. Calendario: "Ripeti ogni N giorni/settimane/mesi/anni" + orario dell'avviso
   2. Notifiche sul telefono per promemoria, note, compleanni e timer
      - con l'app aperta o in background: notifiche locali
      - con l'app chiusa: Web Push tramite Supabase (se configurato in config.js)
   3. Nessuna sovrapposizione tra pubblicità, pulsanti in basso e Paco
   Va caricato dopo lo script principale della pagina e prima di paco.js.
   ======================================================================= */
(function () {
  'use strict';

  var CFG = window.BL_CONFIG || {};
  var V = window.BL_VARIANT || null;

  // le variabili della pagina sono dichiarate con let/const: le leggo per nome
  function G(name) { try { return (0, eval)('typeof ' + name + ' !== "undefined" ? ' + name + ' : undefined'); } catch (e) { return undefined; } }
  function $(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var APP = G('CLOUD_APP_KEY') || 'app';
  var CAT = V ? V.title : (document.title.split('|').pop() || '').trim();
  var EMOJI = V ? V.emoji : (APP === 'volatili' ? '🐦' : '🐾');
  var PAGE = location.pathname.split('/').pop() || 'hub.html';
  var ICON = 'icons/icon-192.png';
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

  /* =====================================================================
     1. CALENDARIO — ripetizione "ogni N" sempre nello stesso giorno
     ===================================================================== */
  // k-esima data a partire da base: settimane = stesso giorno della settimana,
  // mesi = stesso numero del mese (se il mese è più corto: ultimo giorno), anni = stessa data
  function nthDate(base, unit, k) {
    var d, last;
    if (unit === 'week') { d = new Date(base); d.setDate(d.getDate() + 7 * k); return d; }
    if (unit === 'month') {
      d = new Date(base.getFullYear(), base.getMonth() + k, 1);
      last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(base.getDate(), last)); return d;
    }
    if (unit === 'year') {
      d = new Date(base.getFullYear() + k, base.getMonth(), 1);
      last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(base.getDate(), last)); return d;
    }
    d = new Date(base); d.setDate(d.getDate() + k); return d;
  }
  function fmtDate(d) { return d.getDate() + ' ' + MESI[d.getMonth()] + ' ' + d.getFullYear(); }
  function selDate() {
    var k = G('calSelectedDateKey'); if (!k) return null;
    var p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]);
  }
  function readRepeat() {
    var on = $('dayTreatRepeatCheck') && $('dayTreatRepeatCheck').checked;
    return {
      on: !!on,
      every: on ? Math.max(1, Math.min(365, parseInt($('dayTreatRepeatEvery').value, 10) || 1)) : 1,
      unit: on ? $('dayTreatRepeatUnit').value : 'day',
      count: on ? Math.max(1, Math.min(500, parseInt($('dayTreatRepeatDays').value, 10) || 1)) : 1
    };
  }
  function repeatText(r, base) {
    if (!r.on || !base) return '';
    var u = { day: ['giorno', 'giorni'], week: ['settimana', 'settimane'], month: ['mese', 'mesi'], year: ['anno', 'anni'] }[r.unit];
    var ogni = r.every === 1 ? ('ogni ' + u[0]) : ('ogni ' + r.every + ' ' + u[1]);
    var quando = r.unit === 'week' ? ' (sempre di ' + GIORNI[base.getDay()] + ')'
      : r.unit === 'month' ? ' (sempre il giorno ' + base.getDate() + ' del mese)'
      : r.unit === 'year' ? ' (sempre il ' + base.getDate() + ' ' + MESI[base.getMonth()] + ')' : '';
    var lastD = nthDate(base, r.unit, (r.count - 1) * r.every);
    return '🔁 ' + ogni.charAt(0).toUpperCase() + ogni.slice(1) + quando + ', ' + r.count + (r.count === 1 ? ' volta' : ' volte') +
      (r.count > 1 ? ': l\'ultima il ' + fmtDate(lastD) + '.' : '.');
  }
  function updateHint() {
    var h = $('dayTreatRepeatHint'); if (!h) return;
    h.textContent = repeatText(readRepeat(), selDate());
  }
  function setRepeatEnabled(on) {
    ['dayTreatRepeatEvery', 'dayTreatRepeatUnit', 'dayTreatRepeatDays'].forEach(function (id) { if ($(id)) $(id).disabled = !on; });
    updateHint();
  }
  function resetForm() {
    if ($('dayTreatRepeatCheck')) $('dayTreatRepeatCheck').checked = false;
    if ($('dayTreatRepeatEvery')) $('dayTreatRepeatEvery').value = '1';
    if ($('dayTreatRepeatUnit')) $('dayTreatRepeatUnit').value = 'day';
    if ($('dayTreatRepeatDays')) $('dayTreatRepeatDays').value = '1';
    if ($('dayTreatTime')) $('dayTreatTime').value = '';
    if ($('dayNoteTime')) $('dayNoteTime').value = '';
    setRepeatEnabled(false);
  }

  function hookCalendar() {
    if (!$('dayTreatRepeatCheck') || typeof window.openDayModal !== 'function') return;

    $('dayTreatRepeatCheck').addEventListener('change', function () { setRepeatEnabled(this.checked); });
    ['dayTreatRepeatEvery', 'dayTreatRepeatUnit', 'dayTreatRepeatDays'].forEach(function (id) {
      if ($(id)) { $(id).addEventListener('input', updateHint); $(id).addEventListener('change', updateHint); }
    });

    var origOpen = window.openDayModal;
    window.openDayModal = function (key) { origOpen(key); resetForm(); };

    window.addDayTreatment = function () {
      var cal = G('calendarData'); var base = selDate();
      if (!cal || !base) return;
      var name = $('dayTreatName').value.trim();
      var dosage = $('dayTreatDosage').value.trim();
      if (!name) { toast('Inserisci un nome valido.'); return; }
      var r = readRepeat();
      var time = $('dayTreatTime') ? $('dayTreatTime').value : '';
      var gid = Date.now();
      for (var i = 0; i < r.count; i++) {
        var d = nthDate(base, r.unit, i * r.every);
        var k = keyOf(d);
        if (!cal[k]) cal[k] = { treatments: [], notes: [] };
        if (!cal[k].treatments) cal[k].treatments = [];
        cal[k].treatments.push({
          id: gid + '-' + i, groupId: gid, name: name, dosage: dosage, checked: false,
          time: time || '', repeat: r.on ? { every: r.every, unit: r.unit, count: r.count, n: i + 1 } : null
        });
      }
      window.saveCalendarData();
      $('dayTreatName').value = ''; $('dayTreatDosage').value = '';
      resetForm();
      window.renderDayModalContent();
      toast(r.count > 1 ? 'Promemoria aggiunto ' + r.count + ' volte.' : 'Promemoria aggiunto.');
      if (time) askPermission();
    };

    window.addDayNote = function () {
      var cal = G('calendarData'); var k = G('calSelectedDateKey');
      if (!cal || !k) return;
      var text = $('dayNoteText').value.trim();
      if (!text) return;
      var alarm = $('dayNoteTime') ? $('dayNoteTime').value : '';
      if (!cal[k]) cal[k] = { treatments: [], notes: [] };
      if (!cal[k].notes) cal[k].notes = [];
      cal[k].notes.unshift({
        id: String(Date.now()), text: text, alarm: alarm || '',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      window.saveCalendarData();
      $('dayNoteText').value = '';
      if ($('dayNoteTime')) $('dayNoteTime').value = '';
      window.renderDayModalContent();
      toast('Nota aggiunta.');
      if (alarm) askPermission();
    };

    // nel dettaglio del giorno mostro orario dell'avviso e ripetizione
    var origRender = window.renderDayModalContent;
    window.renderDayModalContent = function () {
      origRender.apply(this, arguments);
      var k = G('calSelectedDateKey'); var cal = G('calendarData') || {};
      var data = cal[k]; if (!data) return;
      (data.treatments || []).forEach(function (t) {
        var box = document.querySelector('[onchange="toggleDayTreatment(\'' + t.id + '\')"]');
        var span = box && box.parentNode && box.parentNode.querySelector('span');
        if (!span) return;
        var extra = '';
        if (t.time) extra += ' <span class="bl-badge">🔔 ' + t.time + '</span>';
        if (t.repeat && t.repeat.count > 1) extra += ' <span class="bl-badge">🔁 ' + t.repeat.n + '/' + t.repeat.count + '</span>';
        if (extra) span.insertAdjacentHTML('beforeend', extra);
      });
      (data.notes || []).forEach(function (n) {
        if (!n.alarm) return;
        var del = document.querySelector('[onclick="deleteDayNote(\'' + n.id + '\')"]');
        var small = del && del.parentNode && del.parentNode.querySelector('small');
        if (small) small.insertAdjacentHTML('beforeend', ' · <span class="bl-badge">🔔 ' + n.alarm + '</span>');
      });
    };

    // ogni modifica al calendario aggiorna i promemoria sul server
    var origSaveCal = window.saveCalendarData;
    window.saveCalendarData = function () { origSaveCal.apply(this, arguments); schedulePushSync(); };
    if (typeof window.saveBirthdaysData === 'function') {
      var origSaveB = window.saveBirthdaysData;
      window.saveBirthdaysData = function () { origSaveB.apply(this, arguments); schedulePushSync(); };
    }

    // pulsante per attivare le notifiche, in cima al calendario
    var panel = document.querySelector('#view-calendar .panel');
    if (panel && 'Notification' in window) {
      var bar = document.createElement('div');
      bar.id = 'blNotifBar';
      panel.insertBefore(bar, panel.firstChild);
      renderNotifBar();
    }
  }

  function renderNotifBar() {
    var bar = $('blNotifBar'); if (!bar) return;
    var p = window.Notification ? Notification.permission : 'denied';
    if (p === 'granted') {
      bar.innerHTML = '<span>🔔 Notifiche attive: riceverai un avviso per promemoria, note con orario e compleanni.</span>';
      bar.className = 'bl-notif ok';
    } else if (p === 'denied') {
      bar.innerHTML = '<span>🔕 Notifiche bloccate. Per riceverle sul telefono abilitale per BirdLine nelle impostazioni del browser o del telefono.</span>';
      bar.className = 'bl-notif no';
    } else {
      bar.innerHTML = '<span>🔔 Vuoi ricevere un avviso sul telefono per promemoria, note e compleanni?</span><button type="button" id="blNotifBtn">Attiva notifiche</button>';
      bar.className = 'bl-notif';
      $('blNotifBtn').onclick = askPermission;
    }
  }

  /* =====================================================================
     2. NOTIFICHE
     ===================================================================== */
  function askPermission() {
    if (!('Notification' in window)) { toast('Questo browser non supporta le notifiche.'); return Promise.resolve(false); }
    if (Notification.permission === 'granted') { schedulePushSync(); return Promise.resolve(true); }
    if (Notification.permission === 'denied') { toast('Notifiche bloccate: abilitale nelle impostazioni del telefono.'); return Promise.resolve(false); }
    return Notification.requestPermission().then(function (r) {
      renderNotifBar();
      if (r === 'granted') { toast('Notifiche attivate!'); schedulePushSync(); }
      return r === 'granted';
    });
  }

  function notify(title, body, tag) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return Promise.resolve(false);
    var opts = { body: body, icon: ICON, badge: ICON, tag: tag, renotify: false, vibrate: [200, 100, 200], data: { url: PAGE } };
    var viaSW = ('serviceWorker' in navigator) ? navigator.serviceWorker.getRegistration().then(function (reg) {
      if (reg && reg.showNotification) return reg.showNotification(title, opts).then(function () { return true; });
      return false;
    }).catch(function () { return false; }) : Promise.resolve(false);
    return viaSW.then(function (ok) {
      if (ok) return true;
      try { new Notification(title, opts); return true; } catch (e) { return false; }
    });
  }

  function atOf(dateKey, hhmm) {
    var p = dateKey.split('-').map(Number), h = String(hhmm || '09:00').split(':').map(Number);
    return new Date(p[0], p[1] - 1, p[2], h[0] || 0, h[1] || 0, 0, 0).getTime();
  }

  // tutti gli avvisi con un orario preciso, tra "from" e "to" (millisecondi)
  function collectEvents(from, to, withTimer) {
    var ev = [];
    var cal = G('calendarData') || {};
    var pre = EMOJI + ' ' + CAT + ' · ';
    Object.keys(cal).forEach(function (k) {
      var d = cal[k] || {};
      (d.treatments || []).forEach(function (t) {
        if (!t.time || t.checked) return;
        ev.push({ id: 't-' + APP + '-' + t.id, at: atOf(k, t.time), title: pre + '💊 ' + t.name,
          body: (t.dosage ? 'Dosaggio: ' + t.dosage + ' · ' : '') + 'Promemoria delle ' + t.time });
      });
      (d.notes || []).forEach(function (n) {
        if (!n.alarm) return;
        ev.push({ id: 'n-' + APP + '-' + n.id, at: atOf(k, n.alarm), title: pre + '📝 Nota', body: String(n.text).slice(0, 180) });
      });
    });
    var bd = G('birthdaysData');
    if (bd) {
      var y0 = new Date(from).getFullYear(), y1 = new Date(to).getFullYear();
      Object.keys(bd).forEach(function (md) {
        var p = md.split('-').map(Number);
        (bd[md] || []).forEach(function (b) {
          for (var y = y0; y <= y1; y++) {
            ev.push({ id: 'b-' + APP + '-' + b.id + '-' + y, at: new Date(y, p[0] - 1, p[1], 9, 0, 0).getTime(),
              title: pre + '🎂 Compleanno di ' + (b.name || 'un tuo animale'),
              body: 'Oggi è il compleanno di ' + (b.name || 'un tuo animale') + (b.species ? ' (' + b.species + ')' : '') + '! 🎉' });
          }
        });
      });
    }
    if (withTimer) {
      var st = G('state');
      if (st && st.timer && !st.timer.fired && st.timer.target) {
        ev.push({ id: 'timer-' + APP + '-' + st.timer.target, at: st.timer.target, title: pre + '⏱️ Timer scaduto',
          body: st.timer.label ? 'Promemoria: ' + st.timer.label : 'Il tempo impostato è terminato: controlla i tuoi animali.' });
      }
    }
    return ev.filter(function (e) { return e.at >= from && e.at <= to; });
  }

  // controllo locale ogni 30 secondi: invia gli avvisi scaduti da poco (max 6 ore fa)
  var FIRED_KEY = 'birdline_fired_v1';
  function checkLocal() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var fired = {};
    try { fired = JSON.parse(lsGet(FIRED_KEY) || '{}'); } catch (e) {}
    var now = Date.now(), changed = false;
    collectEvents(now - 6 * 3600e3, now, false).forEach(function (e) {
      if (fired[e.id]) return;
      fired[e.id] = now; changed = true;
      notify(e.title, e.body, e.id);
    });
    if (changed) {
      // tengo solo gli ultimi 60 giorni
      Object.keys(fired).forEach(function (k) { if (now - fired[k] > 60 * 864e5) delete fired[k]; });
      lsSet(FIRED_KEY, JSON.stringify(fired));
    }
  }

  // riepilogo del giorno (comprende anche i compleanni)
  window.checkCalendarRemindersToday = function () {
    var cal = G('calendarData') || {};
    var now = new Date(), todayKey = keyOf(now);
    var data = cal[todayKey] || {};
    var pend = (data.treatments || []).filter(function (t) { return !t.checked; }).length;
    var notes = (data.notes || []).length;
    var bd = G('birthdaysData'), bdays = bd ? (bd[todayKey.slice(5)] || []) : [];
    if (!pend && !notes && !bdays.length) return;
    var NK = G('CAL_NOTIFIED_KEY') || ('birdline_notified_dates_' + APP);
    var list = [];
    try { list = JSON.parse(lsGet(NK) || '[]'); } catch (e) {}
    if (list.indexOf(todayKey) >= 0) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var parts = [];
    if (pend) parts.push(pend + (pend > 1 ? ' promemoria da fare' : ' promemoria da fare'));
    if (notes) parts.push(notes + (notes > 1 ? ' note' : ' nota'));
    if (bdays.length) parts.push('🎂 ' + bdays.map(function (b) { return b.name; }).join(', '));
    notify(EMOJI + ' ' + CAT + ' · 📅 Oggi in calendario', parts.join(' · '), 'day-' + APP + '-' + todayKey);
    list.push(todayKey);
    lsSet(NK, JSON.stringify(list.slice(-30)));
  };

  /* ---------- timer: "Per cosa ti serve?" + notifica col motivo ---------- */
  var timerHandle = null;
  function hookTimer() {
    var setBtn = $('btnTimerSet'); if (!setBtn) return;
    var fresh = setBtn.cloneNode(true); // tolgo il vecchio gestore
    setBtn.parentNode.replaceChild(fresh, setBtn);
    fresh.addEventListener('click', function () {
      var hours = parseFloat($('timerHours').value);
      if (!hours || hours <= 0) {
        if (window.showFieldWarn) window.showFieldWarn('warnTimer', 'fieldTimerHours');
        return;
      }
      if (window.hideFieldWarn) window.hideFieldWarn('warnTimer', 'fieldTimerHours');
      var inp = $('timerStart'), start = new Date(), label = '';
      if (inp && inp.type === 'time' && inp.value) {
        var hm = inp.value.split(':').map(Number); start.setHours(hm[0], hm[1], 0, 0);
      } else if (inp) { label = inp.value.trim(); }
      var st = G('state');
      st.timer = { target: start.getTime() + hours * 3600e3, hours: hours, start: inp && inp.type === 'time' ? inp.value : '', label: label, fired: false };
      window.saveState();
      window.scheduleTimer();
      toast('Timer impostato!');
      askPermission();
    });
    // la notifica del timer riporta il motivo inserito
    window.fireTimerNotification = function () {
      var st = G('state'); var t = st && st.timer;
      var body = t && t.label ? 'Promemoria: ' + t.label : 'Il tempo impostato è terminato: controlla i tuoi animali.';
      notify(EMOJI + ' ' + CAT + ' · ⏱️ Timer scaduto', body, 'timer-' + APP + '-' + (t ? t.target : ''));
      toast('⏱️ Timer scaduto!' + (t && t.label ? ' ' + t.label : ''));
      if (t) { t.fired = true; window.saveState(); }
      if ($('timerStatus')) $('timerStatus').textContent = '';
      schedulePushSync();
    };
    var origSched = window.scheduleTimer;
    window.scheduleTimer = function () {
      origSched.apply(this, arguments);
      var st = G('state'); var t = st && st.timer;
      if (t && !t.fired && t.label && $('timerStatus') && $('timerStatus').textContent) {
        $('timerStatus').textContent += ' — ' + t.label;
      }
      schedulePushSync();
    };
  }

  /* ---------- Web Push (notifiche ad app chiusa) ---------- */
  function b64ToBytes(s) {
    var p = '='.repeat((4 - s.length % 4) % 4), b = (s + p).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(b), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  var pushTimer = null;
  function schedulePushSync() { clearTimeout(pushTimer); pushTimer = setTimeout(pushSync, 1500); }
  async function pushSync() {
    try {
      if (!CFG.vapidPublicKey || !window.supabase || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      var u = await window.supabase.auth.getUser();
      var user = u && u.data && u.data.user; if (!user) return;
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(CFG.vapidPublicKey) });
      await window.supabase.from('bl_push_subs').upsert({ endpoint: sub.endpoint, user_id: user.id, sub: sub.toJSON() }, { onConflict: 'endpoint' });
      var now = Date.now();
      var rows = collectEvents(now + 30e3, now + 60 * 864e5, true).map(function (e) {
        return { user_id: user.id, id: e.id, app: APP, fire_at: new Date(e.at).toISOString(), title: e.title, body: e.body, url: PAGE };
      });
      await window.supabase.from('bl_reminders').delete().eq('user_id', user.id).eq('app', APP).eq('sent', false);
      if (rows.length) await window.supabase.from('bl_reminders').upsert(rows, { onConflict: 'user_id,id', ignoreDuplicates: true });
    } catch (e) { console.warn('Sincronizzazione notifiche non riuscita:', e); }
  }

  /* =====================================================================
     3. NIENTE SOVRAPPOSIZIONI in basso (pubblicità, Salva/Svuota, Paco)
     ===================================================================== */
  function layout() {
    var vw = document.documentElement.clientWidth || window.innerWidth;   // senza la barra di scorrimento
    var gap = vw <= 640 ? 12 : 16;
    var ag = document.querySelector('.action-group');
    var agR = ag ? ag.getBoundingClientRect() : { width: 0, height: 0, top: window.innerHeight, left: vw };
    var paco = $('paco-btn');
    var pacoR = paco ? paco.getBoundingClientRect() : null;           // (offsetParent è sempre null per gli elementi fixed)
    var pacoTop = pacoR && pacoR.height > 0 ? pacoR.top : agR.top;
    var promo = $('promoPopup');
    var promoExtra = 0;
    if (promo) {
      var avail = Math.min(agR.left, vw - agR.width) - gap * 2;   // spazio libero a sinistra dei pulsanti
      promo.style.left = gap + 'px';
      if (avail >= 170) {                       // c'è spazio: a sinistra dei pulsanti
        promo.style.right = 'auto';
        promo.style.width = Math.min(250, avail) + 'px';
        promo.style.bottom = gap + 'px';
      } else {                                  // schermo stretto: sopra Paco e ai pulsanti
        promo.style.right = gap + 'px';
        promo.style.width = 'auto';
        promo.style.bottom = (window.innerHeight - Math.min(pacoTop, agR.top) + gap) + 'px';
        if (promo.classList.contains('show')) promoExtra = promo.offsetHeight + gap;
      }
    }
    // spazio in fondo alla pagina così l'ultimo contenuto non resta coperto
    var stack = (window.innerHeight - Math.min(pacoTop, agR.top)) + promoExtra + 24;
    document.body.style.paddingBottom = Math.max(60, Math.round(stack)) + 'px';
  }

  var css = '' +
    '.bl-badge{display:inline-block;margin-left:4px;padding:1px 6px;border-radius:8px;background:var(--indigo-08,#eef0fb);color:var(--indigo-deep,#5C6FC2);font-size:10.5px;font-weight:700;white-space:nowrap;}' +
    '.bl-notif{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 14px;padding:10px 12px;border-radius:12px;' +
      'background:var(--indigo-05,#f6f7fd);border:1px solid var(--border,#e3e6f6);font-size:12.5px;color:var(--text,#3A3550);}' +
    '.bl-notif.ok{background:rgba(129,199,132,.14);} .bl-notif.no{background:rgba(243,165,163,.12);}' +
    '.bl-notif button{border:none;border-radius:10px;padding:8px 12px;background:var(--c-indigo,#6b81da);color:#fff;font-weight:800;font-size:12.5px;cursor:pointer;}' +
    '.day-repeat-row{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:6px 0;font-size:13px;}' +
    '.day-repeat-row label{display:inline-flex!important;align-items:center;gap:6px;white-space:nowrap;margin:0!important;font-weight:700;}' +
    '.day-repeat-row label input{width:auto!important;margin:0;}' +
    '.day-repeat-row input[type=number]{width:60px!important;flex:0 0 auto;}' +
    '.day-repeat-row select{width:auto!important;flex:0 0 auto;}' +
    '.day-repeat-row span{white-space:nowrap;}' +
    // con una finestra aperta niente pulsanti fluttuanti sopra
    'body:has(.modal-overlay.open) #blTopBar,body:has(.modal-overlay.show) #blTopBar,' +
    'body:has(.modal-overlay.open) #paco-btn,body:has(.modal-overlay.show) #paco-btn,' +
    'body:has(.modal-overlay.open) .promo-popup,body:has(.modal-overlay.show) .promo-popup{visibility:hidden!important;}' +
    // pulsanti in basso a destra: mai più larghi di metà schermo su telefono
    '@media(max-width:640px){.action-group{max-width:46vw;}.action-group .btn-action{white-space:normal;text-align:center;line-height:1.2;}' +
      '.topbar{padding-right:10px!important;}' +
      '.topbar-inner{padding-right:0!important;flex-wrap:wrap!important;}' +
      '.topbar-inner .brand{max-width:calc(100% - 100px);}' +   // il logo non va sotto ← e ⚙️
      // schede in alto: griglia 2x2 a tutta larghezza invece di testi tagliati
      '.topbar-inner .nav-group{flex:1 1 100%!important;max-width:100%!important;display:grid!important;grid-template-columns:1fr 1fr;gap:6px;overflow:visible!important;}' +
      '.topbar-inner .nav-group .nav-btn{min-width:0;width:100%;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.15;padding:8px 6px!important;}}' +
    '.count-row .field .btn-action{white-space:normal;}';

  function init() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    hookCalendar();
    hookTimer();
    layout();
    window.addEventListener('resize', layout);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(layout);
      var ag = document.querySelector('.action-group'); if (ag) ro.observe(ag);
      var pr = $('promoPopup'); if (pr) ro.observe(pr);
    }
    var pr2 = $('promoPopup');
    if (pr2 && window.MutationObserver) new MutationObserver(layout).observe(pr2, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('load', function () { setTimeout(layout, 300); setTimeout(layout, 1500); });
    document.addEventListener('paco:placed', layout);

    checkLocal();
    setInterval(checkLocal, 30000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { checkLocal(); schedulePushSync(); } });
    setTimeout(pushSync, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.BL_COMMON = { layout: layout, collectEvents: collectEvents, nthDate: nthDate, pushSync: pushSync, askPermission: askPermission };
})();
