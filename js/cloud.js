/* ==========================================================
   الاتصال بـ Firebase من الموقع (قراءة الكتالوج + حفظ الطلبات)
   لو الإعدادات لم تُضبط أو حدث خطأ، الموقع يكمل بالقوائم الموجودة في الملفات.
   ========================================================== */
(function () {
  'use strict';
  var C = window.ATR_FIREBASE || {};
  var enabled = !!(C.apiKey && C.apiKey.indexOf('PASTE') !== 0 && C.projectId && C.projectId.indexOf('PASTE') !== 0);
  var V = '10.12.2', BASE = 'https://www.gstatic.com/firebasejs/' + V + '/';
  var ready = null, db = null;

  function script(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function init() {
    if (!enabled) return Promise.reject(new Error('disabled'));
    if (ready) return ready;
    ready = script(BASE + 'firebase-app-compat.js').then(function () { return script(BASE + 'firebase-firestore-compat.js'); }).then(function () {
      if (!firebase.apps.length) firebase.initializeApp(C);
      db = firebase.firestore();
      try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { }
      return db;
    });
    return ready;
  }

  /* ---------- الكتالوج (مع كاش 5 دقايق لتقليل القراءات) ---------- */
  var CK = 'atr_catalog_v1', TTL = 5 * 60 * 1000;
  function cached() { try { var c = JSON.parse(localStorage.getItem(CK) || 'null'); return c && c.d ? { d: c.d, stale: Date.now() - c.t >= TTL } : null; } catch (e) { return null; } }
  function load() {
    return init().then(function (db) {
      return Promise.all([db.collection('catalog').doc('perfumes').get(), db.collection('catalog').doc('settings').get(), db.collection('copy').get()]).then(function (r) {
        var d = { perfumes: null, settings: null, copy: [] };
        if (r[0].exists) d.perfumes = r[0].data().items || [];
        if (r[1].exists) d.settings = r[1].data();
        r[2].forEach(function (doc) { var x = doc.data(); x.id = doc.id; d.copy.push(x); });
        d.copy.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
        try { localStorage.setItem(CK, JSON.stringify({ t: Date.now(), d: d })); } catch (e) { }
        return d;
      });
    });
  }

  /* ---------- حفظ الطلبات (آمن للتكرار: رقم الطلب هو معرّف المستند) ---------- */
  var QK = 'atr_orders_cloud_v1', busy = false;
  function q() { try { return JSON.parse(localStorage.getItem(QK) || '[]'); } catch (e) { return []; } }
  function setq(a) { try { localStorage.setItem(QK, JSON.stringify(a)); } catch (e) { } }
  function flush() {
    if (!enabled || busy) return; var list = q(); if (!list.length) return; busy = true;
    var o = list[0];
    init().then(function (db) {
      var data = JSON.parse(JSON.stringify(o)); data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      return db.collection('orders').doc(o.id).set(data);
    }).then(function () { done(o); }, function (e) {
      if (e && e.code === 'permission-denied') done(o); /* موجود بالفعل أو مرفوض: لا نكرر */
      else { busy = false; o._t = (o._t || 0) + 1; if (o._t < 5) { setq(q().map(function (x) { return x.id === o.id ? o : x; })); setTimeout(flush, 5000 * o._t); } }
    });
  }
  function done(o) { setq(q().filter(function (x) { return x.id !== o.id; })); busy = false; flush(); }
  function saveOrder(o) { if (!enabled) return; var a = q(); a.push(o); setq(a); flush(); }
  window.addEventListener('online', flush);
  setTimeout(flush, 2500);

  window.ATR_CLOUD = { enabled: enabled, load: load, cached: cached, saveOrder: saveOrder };
})();
