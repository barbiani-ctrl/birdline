/* =======================================================================
   BirdLine — passaggio dalle vecchie app doppie (Cani & Gatti, Rettili & Roditori)
   alle nuove categorie separate (Cani, Gatti, Rettili, Roditori).
   Alla prima apertura di una categoria nuova copia i suoi animali dalla
   vecchia app, sia in locale sia dal cloud. I vecchi dati NON vengono cancellati.
   Va caricato nel <head>, dopo window.BL_VARIANT e prima dello script della pagina.
   ======================================================================= */
window.BL_MIGRATE = (function () {
  'use strict';
  var V = window.BL_VARIANT;
  if (!V || !V.legacy) return null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function tipoOf(x) { return (x && x.tipo) || 'adulto'; }

  // tiene solo gli animali di questa categoria
  function filterPayload(p) {
    if (!p) return null;
    var q = clone(p);
    q.history = (q.history || []).filter(function (h) { return tipoOf(h) === V.tipo; });
    q.entities = (q.entities || []).filter(function (e) { return tipoOf(e) === V.tipo; });
    q.sessionTipo = V.tipo;
    if (!V.copyCalendar) q.timer = null;
    return q;
  }

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  try {
    var newKey = 'nido_allevamento_v2_' + V.key;
    if (get(newKey) == null) {
      var oldRaw = get('nido_allevamento_v2_' + V.legacy);
      if (oldRaw) {
        var q = filterPayload(JSON.parse(oldRaw));
        set(newKey, JSON.stringify(q));
        // compleanni: solo quelli degli animali copiati
        var ids = {};
        (q.history || []).forEach(function (h) { ids['hist-' + h.id] = 1; });
        (q.entities || []).forEach(function (e) { ids['ent-' + e.id] = 1; });
        var ob = JSON.parse(get('birdline_birthdays_v1_' + V.legacy) || '{}'), nb = {};
        Object.keys(ob).forEach(function (md) {
          var l = (ob[md] || []).filter(function (b) { return ids[b.id]; });
          if (l.length) nb[md] = l;
        });
        set('birdline_birthdays_v1_' + V.key, JSON.stringify(nb));
        // calendario (visite, medicinali, note): copiato in una sola delle due nuove categorie
        if (V.copyCalendar) {
          var cal = get('birdline_calendar_data_' + V.legacy);
          if (cal && get('birdline_calendar_data_' + V.key) == null) set('birdline_calendar_data_' + V.key, cal);
          var nd = get('birdline_notified_dates_' + V.legacy);
          if (nd) set('birdline_notified_dates_' + V.key, nd);
        }
      }
    }
  } catch (e) { /* dati vecchi illeggibili: si parte vuoti */ }

  return {
    // usato quando i dati arrivano dal cloud e la nuova sezione non esiste ancora
    fromCloud: function (content) {
      return content && content[V.legacy] ? filterPayload(content[V.legacy]) : null;
    },
    filterPayload: filterPayload
  };
})();
