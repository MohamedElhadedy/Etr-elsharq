/* ==========================================================
   لوحة تحكم عطر الشرق
   ========================================================== */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var APP = $('#app'), CFG = window.ATR_CONFIG, DATA = window.ATR_DATA, FB = window.ATR_FIREBASE || {};
  var V = '10.12.2', BASE = 'https://www.gstatic.com/firebasejs/' + V + '/';

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Math.round(+n || 0).toLocaleString('en-US') + ' ج.م'; }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(); }
  function ms(t) { if (!t) return 0; if (t.toMillis) return t.toMillis(); if (t.seconds) return t.seconds * 1000; if (t.toDate) return t.toDate().getTime(); return +t || 0; }
  var AR_D = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function p2(n) { return n < 10 ? '0' + n : n; }
  function fdate(t) { var d = new Date(t); return d.getDate() + ' ' + AR_M[d.getMonth()] + ' ' + d.getFullYear(); }
  function ftime(t) { var d = new Date(t), h = d.getHours(); return (h % 12 || 12) + ':' + p2(d.getMinutes()) + (h >= 12 ? ' م' : ' ص'); }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function startOfDay(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function toast(m, type) {
    var t = document.createElement('div'); t.className = 'toast ' + (type || 'ok');
    t.innerHTML = '<i class="fas ' + (type === 'err' ? 'fa-exclamation-circle' : type === 'new' ? 'fa-bell' : 'fa-check-circle') + '"></i><span>' + esc(m) + '</span>';
    $('#toasts').appendChild(t); setTimeout(function () { t.style.opacity = 0; setTimeout(function () { t.remove(); }, 300); }, 3200);
  }
  function beep() { try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(.15, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .5); o.start(); o.stop(a.currentTime + .5); } catch (e) { } }
  function waNum(p) { p = String(p || '').replace(/\D/g, ''); if (p.indexOf('20') === 0) return p; return '20' + p.replace(/^0/, ''); }

  var STATUS = { new: 'جديد', confirmed: 'تم التأكيد', shipped: 'تم الشحن', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var CATS = {}; DATA.categories.forEach(function (c) { CATS[c.id] = c.title; });

  /* ---------- modal ---------- */
  var modal = $('#modal'), mbox = $('#modalBox');
  function openModal(html, wide) { mbox.className = 'modal-box' + (wide ? ' wide' : ''); mbox.innerHTML = '<button class="mx" data-mx aria-label="إغلاق">&times;</button>' + html; modal.classList.add('open'); mbox.scrollTop = 0; }
  function closeModal() { modal.classList.remove('open'); }
  modal.addEventListener('mousedown', function (e) { if (e.target === modal) closeModal(); });
  mbox.addEventListener('click', function (e) { if (e.target.closest('[data-mx]')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  mbox.addEventListener('click', function (e) { if (e.target.closest('[data-a]')) onClick(e); });

  /* ---------- firebase ---------- */
  var db, auth, FV;
  var configured = FB.apiKey && FB.apiKey.indexOf('PASTE') !== 0 && FB.projectId && FB.projectId.indexOf('PASTE') !== 0;
  function script(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }

  function boot() {
    if (!configured) { APP.innerHTML = '<div class="login"><div class="login-card"><div class="lg"><i class="fas fa-plug"></i><h1>Firebase غير مربوط</h1></div><p class="s" style="text-align:center">افتح الملف <b>js/firebase-config.js</b> وضع فيه إعدادات Firebase ثم ارفعه.</p></div></div>'; return; }
    APP.innerHTML = '<div class="login"><div class="login-card"><p class="s" style="text-align:center"><i class="fas fa-spinner fa-spin"></i> جارى التحميل…</p></div></div>';
    script(BASE + 'firebase-app-compat.js').then(function () { return script(BASE + 'firebase-auth-compat.js'); }).then(function () { return script(BASE + 'firebase-firestore-compat.js'); }).then(function () {
      if (!firebase.apps.length) firebase.initializeApp(FB);
      auth = firebase.auth(); db = firebase.firestore(); FV = firebase.firestore.FieldValue;
      try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { }
      auth.onAuthStateChanged(function (u) { u ? start(u) : loginView(); });
    }).catch(function () { APP.innerHTML = '<div class="login"><div class="login-card"><p class="s" style="text-align:center">تعذّر الاتصال بـ Firebase. تأكد من الإنترنت وأعد المحاولة.</p></div></div>'; });
  }

  /* ---------- login ---------- */
  function loginView() {
    stopListeners();
    APP.innerHTML = '<div class="login"><form class="login-card" id="lf"><div class="lg"><i class="fas fa-spray-can"></i><h1>لوحة تحكم عطر الشرق</h1><p class="s">سجّل دخولك للمتابعة</p></div>' +
      '<div class="fg"><label>البريد الإلكتروني</label><input type="email" id="em" autocomplete="username" required dir="ltr"></div>' +
      '<div class="fg"><label>كلمة السر</label><input type="password" id="pw" autocomplete="current-password" required dir="ltr"></div>' +
      '<div class="err-msg" id="le"></div><button class="btn btn-gold" style="width:100%" id="lb">دخول</button></form></div>';
    $('#lf').addEventListener('submit', function (e) {
      e.preventDefault(); var b = $('#lb'); b.disabled = true; $('#le').textContent = '';
      auth.signInWithEmailAndPassword($('#em').value.trim(), $('#pw').value).catch(function (er) {
        b.disabled = false; $('#le').textContent = (er && (er.code === 'auth/too-many-requests')) ? 'محاولات كتير، جرّب بعد شوية' : 'الإيميل أو كلمة السر غير صحيحة';
      });
    });
  }

  /* ---------- state ---------- */
  var S = { view: 'dash', orders: [], perfumes: null, copy: [], settings: null, loaded: { o: false, c: false }, seen: {}, newCount: 0, ready: false,
    f: { status: 'all', q: '', from: '', to: '' }, p: { cat: 'all', q: '', sold: 'all', limit: 120 }, chart: { range: 30, metric: 'rev' } };
  var unsubs = [];
  function stopListeners() { unsubs.forEach(function (u) { try { u(); } catch (e) { } }); unsubs = []; S.loaded = { o: false, c: false }; S.ready = false; }

  function start(user) {
    S.user = user; stopListeners(); S.orders = []; S.seen = {};
    shell();
    // الطلبات (لحظي)
    var first = true;
    unsubs.push(db.collection('orders').orderBy('createdAt', 'desc').limit(1500).onSnapshot(function (snap) {
      var arr = []; snap.forEach(function (d) { var x = d.data(); x.id = d.id; arr.push(x); });
      S.orders = arr; S.loaded.o = true;
      if (!first) {
        var added = 0; snap.docChanges().forEach(function (ch) { if (ch.type === 'added' && !S.seen[ch.doc.id]) { added++; toast('طلب جديد #' + ch.doc.id + ' — ' + money(ch.doc.data().total), 'new'); } });
        if (added) { beep(); S.newCount += added; document.title = '(' + S.newCount + ') طلب جديد - لوحة التحكم'; }
      }
      arr.forEach(function (o) { S.seen[o.id] = 1; }); first = false; refresh();
    }, function (e) { toast('تعذّر قراءة الطلبات: ' + (e.code || ''), 'err'); }));
    // الكتالوج
    loadCatalog();
  }
  function loadCatalog() {
    return Promise.all([db.collection('catalog').doc('perfumes').get(), db.collection('catalog').doc('settings').get(), db.collection('copy').get()]).then(function (r) {
      S.perfumes = r[0].exists ? (r[0].data().items || []) : null;
      S.settings = r[1].exists ? r[1].data() : null;
      S.copy = []; r[2].forEach(function (d) { var x = d.data(); x.id = d.id; S.copy.push(x); }); S.copy.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
      S.loaded.c = true; refresh();
    }).catch(function (e) { toast('تعذّر قراءة الكتالوج: ' + (e.code || ''), 'err'); });
  }

  /* ---------- shell ---------- */
  var NAV = [['dash', 'fa-chart-line', 'الإحصائيات'], ['orders', 'fa-receipt', 'الطلبات'], ['perf', 'fa-spray-can', 'العطور'], ['copy', 'fa-gem', 'كوبي / هاي كوبي'], ['set', 'fa-sliders-h', 'الأسعار والإعدادات']];
  function shell() {
    APP.innerHTML = '<div class="shell"><aside class="side"><div class="brand"><i class="fas fa-spray-can"></i> عطر الشرق</div>' +
      NAV.map(function (n) { return '<button class="nav-i" data-v="' + n[0] + '"><i class="fas ' + n[1] + '"></i><span>' + n[2] + '</span>' + (n[0] === 'orders' ? '<span class="nb" id="nbS" hidden></span>' : '') + '</button>'; }).join('') +
      '<div class="sp"></div><a class="nav-i" href="index.html" target="_blank"><i class="fas fa-external-link-alt"></i><span>فتح الموقع</span></a><button class="nav-i" id="lo"><i class="fas fa-sign-out-alt"></i><span>تسجيل الخروج</span></button><div class="who">' + esc(S.user.email) + '</div></aside>' +
      '<main class="main" id="main"></main></div>' +
      '<nav class="tabs">' + NAV.map(function (n) { return '<button data-v="' + n[0] + '"><i class="fas ' + n[1] + '"></i><span>' + ({ dash: 'الرئيسية', orders: 'الطلبات', perf: 'العطور', copy: 'كوبي', set: 'الأسعار' }[n[0]]) + '</span>' + (n[0] === 'orders' ? '<span class="nb" id="nbT" hidden></span>' : '') + '</button>'; }).join('') + '</nav>';
    APP.onclick = onClick; APP.oninput = onInput; APP.onchange = onChange;
    refresh();
  }
  function setView(v) { S.view = v; if (v === 'orders') { S.newCount = 0; document.title = 'لوحة التحكم - عطر الشرق'; } refresh(); window.scrollTo(0, 0); }
  function refresh() {
    var main = $('#main'); if (!main) return;
    $$('[data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === S.view); });
    var nn = S.orders.filter(function (o) { return o.status === 'new'; }).length;
    ['nbS', 'nbT'].forEach(function (i) { var e = $('#' + i); if (e) { e.hidden = !nn; e.textContent = nn; } });
    if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && main.contains(document.activeElement) && S.view !== 'dash') { return; } // لا نقاطع الكتابة
    var v = { dash: dash, orders: ordersView, perf: perfView, copy: copyView, set: settingsView }[S.view];
    main.innerHTML = (S.loaded.o || S.view === 'set' || S.view === 'perf' || S.view === 'copy') ? v() : '<div class="empty"><i class="fas fa-spinner fa-spin"></i>جارى التحميل…</div>';
  }
  function head(t, actions) { return '<div class="top"><h2>' + t + '</h2><div class="act">' + (actions || '') + '</div></div>'; }

  /* ==========================================================
     الإحصائيات
     ========================================================== */
  function valid(o) { return o.status !== 'cancelled'; }
  function sumOf(list) { return list.reduce(function (a, o) { return a + (+o.total || 0); }, 0); }
  function dash() {
    var now = Date.now(), t0 = startOfDay(now), os = S.orders, ok = os.filter(valid);
    var dWeek = t0 - 6 * 864e5, dPrevWeek = t0 - 13 * 864e5, nd = new Date(); var mStart = new Date(nd.getFullYear(), nd.getMonth(), 1).getTime(), pmStart = new Date(nd.getFullYear(), nd.getMonth() - 1, 1).getTime();
    function inR(a, b) { return ok.filter(function (o) { var t = ms(o.createdAt); return t >= a && t < b; }); }
    var today = inR(t0, t0 + 864e5), yest = inR(t0 - 864e5, t0), week = inR(dWeek, t0 + 864e5), pweek = inR(dPrevWeek, dWeek), month = inR(mStart, now + 1), pmonth = inR(pmStart, mStart);
    function delta(a, b) { if (!b) return a ? '<span class="up">▲ جديد</span>' : '—'; var p = Math.round((a - b) / b * 100); return '<span class="' + (p >= 0 ? 'up' : 'down') + '">' + (p >= 0 ? '▲' : '▼') + ' ' + Math.abs(p) + '%</span>'; }
    var newN = os.filter(function (o) { return o.status === 'new'; }).length;
    var avg = ok.length ? sumOf(ok) / ok.length : 0;
    function kpi(ic, col, lab, val, sub) { return '<div class="card kpi"><div class="ic" style="background:' + col + '22;color:' + col + '"><i class="fas ' + ic + '"></i></div><small>' + lab + '</small><b>' + val + '</b><span>' + sub + '</span></div>'; }
    var html = head('الإحصائيات', '<button class="btn btn-line" data-a="reload"><i class="fas fa-sync"></i> تحديث</button>') +
      '<div class="grid g4" style="margin-bottom:16px">' +
      kpi('fa-sun', '#d4af37', 'مبيعات اليوم', money(sumOf(today)), today.length + ' طلب • مقارنة بأمس ' + delta(sumOf(today), sumOf(yest))) +
      kpi('fa-calendar-week', '#19c8fa', 'آخر 7 أيام', money(sumOf(week)), week.length + ' طلب • عن الأسبوع قبله ' + delta(sumOf(week), sumOf(pweek))) +
      kpi('fa-calendar-alt', '#a78bfa', 'هذا الشهر', money(sumOf(month)), month.length + ' طلب • عن الشهر قبله ' + delta(sumOf(month), sumOf(pmonth))) +
      kpi('fa-bell', '#ff5d6c', 'طلبات جديدة تنتظر', newN, 'تحتاج تأكيد') +
      kpi('fa-coins', '#2ecc71', 'إجمالي المبيعات', money(sumOf(ok)), ok.length + ' طلب (غير الملغي)') +
      kpi('fa-shopping-basket', '#f5a623', 'متوسط قيمة الطلب', money(avg), 'لكل طلب') +
      kpi('fa-box', '#d4af37', 'قطع مباعة', ok.reduce(function (a, o) { return a + (+o.count || 0); }, 0), 'إجمالي القطع') +
      kpi('fa-times-circle', '#ff5d6c', 'نسبة الإلغاء', os.length ? Math.round(os.filter(function (o) { return !valid(o); }).length / os.length * 100) + '%' : '0%', os.filter(function (o) { return !valid(o); }).length + ' طلب ملغي') +
      '</div>';
    // chart
    var r = S.chart.range, bars = [], i;
    if (r === 12) { for (i = 11; i >= 0; i--) { var ms0 = new Date(nd.getFullYear(), nd.getMonth() - i, 1), ms1 = new Date(nd.getFullYear(), nd.getMonth() - i + 1, 1); var l = inR(ms0.getTime(), ms1.getTime()); bars.push({ label: AR_M[ms0.getMonth()].slice(0, 5), v: S.chart.metric === 'rev' ? sumOf(l) : l.length, tip: AR_M[ms0.getMonth()] + ': ' + money(sumOf(l)) + ' • ' + l.length + ' طلب' }); } }
    else { for (i = r - 1; i >= 0; i--) { var a0 = t0 - i * 864e5, l2 = inR(a0, a0 + 864e5), dd = new Date(a0); bars.push({ label: (r <= 14 || i % 5 === 0) ? dd.getDate() + '/' + (dd.getMonth() + 1) : '', v: S.chart.metric === 'rev' ? sumOf(l2) : l2.length, tip: AR_D[dd.getDay()] + ' ' + fdate(a0) + ': ' + money(sumOf(l2)) + ' • ' + l2.length + ' طلب' }); } }
    html += '<div class="card" style="margin-bottom:16px"><h3><span>' + (S.chart.metric === 'rev' ? 'المبيعات' : 'عدد الطلبات') + '</span><span class="chips">' +
      [[14, '14 يوم'], [30, '30 يوم'], [12, '12 شهر']].map(function (x) { return '<button class="chip' + (r === x[0] ? ' on' : '') + '" data-a="range" data-r="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '<button class="chip' + (S.chart.metric === 'rev' ? ' on' : '') + '" data-a="metric" data-m="rev">مبيعات</button><button class="chip' + (S.chart.metric === 'cnt' ? ' on' : '') + '" data-a="metric" data-m="cnt">طلبات</button></span></h3>' + barChart(bars) + '</div>';
    // breakdowns
    function agg(fn, key) { var m = {}; ok.forEach(function (o) { fn(o).forEach(function (k) { m[k.n] = (m[k.n] || 0) + k.v; }); }); return Object.keys(m).map(function (k) { return { n: k, v: m[k] }; }).sort(function (a, b) { return b.v - a.v; }); }
    var prods = agg(function (o) { return (o.items || []).map(function (it) { return { n: it.title, v: +it.qty || 0 }; }); });
    var govs = agg(function (o) { return [{ n: o.gov || '—', v: 1 }]; });
    var pays = agg(function (o) { return [{ n: o.payLabel || '—', v: 1 }]; });
    var stat = {}; os.forEach(function (o) { stat[o.status] = (stat[o.status] || 0) + 1; });
    html += '<div class="grid g2" style="margin-bottom:16px"><div class="card"><h3>الأكثر مبيعاً (بالكمية)</h3>' + hbars(prods.slice(0, 8), 'قطعة') + '</div>' +
      '<div class="card"><h3>الطلبات حسب المحافظة</h3>' + hbars(govs.slice(0, 8), 'طلب') + '</div>' +
      '<div class="card"><h3>طرق الدفع</h3>' + hbars(pays, 'طلب') + '</div>' +
      '<div class="card"><h3>حالات الطلبات</h3><div class="hbar">' + Object.keys(STATUS).map(function (k) { var n = stat[k] || 0; return '<div class="hb"><div class="t"><span><span class="pill st-' + k + '">' + STATUS[k] + '</span></span><b>' + n + '</b></div><div class="tr"><i style="width:' + (os.length ? n / os.length * 100 : 0) + '%"></i></div></div>'; }).join('') + '</div></div></div>';
    // monthly table
    var months = {}; ok.forEach(function (o) { var d = new Date(ms(o.createdAt)), k = d.getFullYear() + '-' + p2(d.getMonth() + 1); var m = months[k] = months[k] || { n: 0, rev: 0, dl: 0, label: AR_M[d.getMonth()] + ' ' + d.getFullYear() }; m.n++; m.rev += +o.total || 0; if (o.status === 'delivered') m.dl++; });
    var mk = Object.keys(months).sort().reverse().slice(0, 12);
    html += '<div class="card"><h3>الملخص الشهري</h3>' + (mk.length ? '<div class="scroll"><table class="t"><tr><th>الشهر</th><th>الطلبات</th><th>المبيعات</th><th>متوسط الطلب</th><th>تم تسليمه</th></tr>' + mk.map(function (k) { var m = months[k]; return '<tr><td>' + m.label + '</td><td>' + m.n + '</td><td><b>' + money(m.rev) + '</b></td><td>' + money(m.rev / m.n) + '</td><td>' + m.dl + '</td></tr>'; }).join('') + '</table></div>' : '<div class="empty"><i class="fas fa-chart-bar"></i>لا توجد بيانات بعد</div>') + '</div>';
    return html;
  }
  function hbars(list, unit) {
    if (!list.length) return '<div class="empty" style="padding:20px">لا توجد بيانات</div>';
    var mx = list[0].v || 1; return '<div class="hbar">' + list.map(function (x) { return '<div class="hb"><div class="t"><span>' + esc(x.n) + '</span><b>' + x.v + ' ' + unit + '</b></div><div class="tr"><i style="width:' + x.v / mx * 100 + '%"></i></div></div>'; }).join('') + '</div>';
  }
  function barChart(bars) {
    var W = 800, H = 230, pl = 8, pb = 24, pt = 14, mx = Math.max.apply(null, bars.map(function (b) { return b.v; }).concat([1])), n = bars.length, bw = (W - pl * 2) / n;
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4af37"/><stop offset="1" stop-color="#19c8fa" stop-opacity=".7"/></linearGradient></defs>';
    [0, .25, .5, .75, 1].forEach(function (g) { var y = pt + (H - pt - pb) * (1 - g); s += '<line class="gl" x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '"/>'; });
    bars.forEach(function (b, i) { var h = (H - pt - pb) * b.v / mx, x = pl + i * bw + bw * .15, y = H - pb - h; s += '<rect class="bar" x="' + x + '" y="' + y + '" width="' + bw * .7 + '" height="' + Math.max(h, b.v ? 2 : 0) + '" rx="3"><title>' + esc(b.tip) + '</title></rect>' + (b.label ? '<text x="' + (x + bw * .35) + '" y="' + (H - 7) + '" text-anchor="middle">' + esc(b.label) + '</text>' : ''); });
    return s + '</svg>';
  }

  /* ==========================================================
     الطلبات
     ========================================================== */
  function filtered() {
    var f = S.f, q = norm(f.q), from = f.from ? new Date(f.from + 'T00:00:00').getTime() : 0, to = f.to ? new Date(f.to + 'T23:59:59').getTime() : 0;
    return S.orders.filter(function (o) {
      if (f.status !== 'all' && o.status !== f.status) return false;
      var t = ms(o.createdAt); if (from && t < from) return false; if (to && t > to) return false;
      if (q && norm([o.id, o.name, o.phone, o.gov].join(' ')).indexOf(q) < 0) return false; return true;
    });
  }
  function ordersView() {
    var list = filtered(), cnt = {}; S.orders.forEach(function (o) { cnt[o.status] = (cnt[o.status] || 0) + 1; });
    return head('الطلبات <small class="hint">(' + list.length + ')</small>', '<button class="btn btn-line" data-a="csv"><i class="fas fa-file-csv"></i> تصدير Excel</button>') +
      '<div class="filters"><div class="chips">' + [['all', 'الكل', S.orders.length]].concat(Object.keys(STATUS).map(function (k) { return [k, STATUS[k], cnt[k] || 0]; })).map(function (x) { return '<button class="chip' + (S.f.status === x[0] ? ' on' : '') + '" data-a="fstatus" data-s="' + x[0] + '">' + x[1] + ' (' + x[2] + ')</button>'; }).join('') + '</div></div>' +
      '<div class="filters"><input class="inp dark" id="fq" placeholder="بحث برقم الطلب أو الاسم أو الموبايل…" value="' + esc(S.f.q) + '"><input class="inp dark" type="date" id="ff" value="' + S.f.from + '" title="من"><input class="inp dark" type="date" id="ft" value="' + S.f.to + '" title="إلى"></div>' +
      (list.length ? '<div class="ohead"><span>رقم الطلب</span><span>العميل</span><span>المحافظة</span><span>الإجمالي</span><span>الحالة</span><span></span></div>' + list.slice(0, 200).map(orow).join('') + (list.length > 200 ? '<div class="hint" style="text-align:center">يتم عرض أول 200 طلب، استخدم البحث أو التاريخ</div>' : '') : '<div class="empty"><i class="fas fa-inbox"></i>لا توجد طلبات</div>');
  }
  function orow(o) {
    var t = ms(o.createdAt);
    return '<div class="orow' + (o.status === 'new' ? ' isnew' : '') + '" data-a="open" data-id="' + esc(o.id) + '"><div class="oid">#' + esc(o.id) + '<small>' + (t ? fdate(t) + ' ' + ftime(t) : '') + '</small></div>' +
      '<div><b>' + esc(o.name) + '</b><small dir="ltr" style="text-align:right">' + esc(o.phone) + '</small></div><div>' + esc(o.gov) + '<small>' + (o.count || 0) + ' قطعة</small></div><div class="tot">' + money(o.total) + '<small>' + esc(o.payLabel || '') + '</small></div>' +
      '<div><select class="ostatus st-' + o.status + '" data-a="status" data-id="' + esc(o.id) + '">' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (k === o.status ? ' selected' : '') + '>' + STATUS[k] + '</option>'; }).join('') + '</select></div><div><i class="fas fa-chevron-left" style="color:var(--mut)"></i></div></div>';
  }
  function findOrder(id) { return S.orders.filter(function (o) { return o.id === id; })[0]; }
  function orderModal(id) {
    var o = findOrder(id); if (!o) return; var t = ms(o.createdAt);
    openModal('<h3>طلب #' + esc(o.id) + '</h3><div class="info"><div><small>التاريخ</small><b>' + (t ? AR_D[new Date(t).getDay()] + ' ' + fdate(t) + ' - ' + ftime(t) : '—') + '</b></div><div><small>الحالة</small><b><span class="pill st-' + o.status + '">' + STATUS[o.status] + '</span></b></div>' +
      '<div><small>الاسم</small><b>' + esc(o.name) + '</b></div><div><small>الموبايل</small><b dir="ltr">' + esc(o.phone) + '</b></div><div><small>المحافظة</small><b>' + esc(o.gov) + '</b></div><div><small>طريقة الدفع</small><b>' + esc(o.payLabel) + '</b></div>' +
      '<div style="grid-column:1/-1"><small>العنوان</small><b>' + esc(o.address) + '</b></div>' + (o.notes ? '<div style="grid-column:1/-1"><small>ملاحظات العميل</small><b>' + esc(o.notes) + '</b></div>' : '') + '</div>' +
      '<div class="items">' + (o.items || []).map(function (it) { return '<div class="it"><div><b>' + esc(it.title) + '</b><small>' + esc(it.detail) + ' × ' + it.qty + '</small></div><b>' + money((+it.unit || 0) * (+it.qty || 0)) + '</b></div>'; }).join('') + '</div>' +
      '<div class="sums"><div><span>المجموع الفرعي</span><span>' + money(o.subtotal) + '</span></div><div><span>الشحن</span><span>' + (o.shipping ? money(o.shipping) : 'يُحدد عند التأكيد') + '</span></div><div class="g"><span>الإجمالي</span><b>' + money(o.total) + '</b></div></div>' +
      '<div class="sbtns">' + Object.keys(STATUS).map(function (k) { return '<button class="sbtn st-' + k + (o.status === k ? ' on' : '') + '" data-a="mstatus" data-id="' + esc(o.id) + '" data-s="' + k + '">' + STATUS[k] + '</button>'; }).join('') + '</div>' +
      '<div class="fg"><label>ملاحظة داخلية (تظهر لك فقط)</label><textarea id="anote" rows="2">' + esc(o.adminNote || '') + '</textarea></div>' +
      '<div class="sbtns"><button class="btn btn-gold btn-sm" data-a="savenote" data-id="' + esc(o.id) + '"><i class="fas fa-save"></i> حفظ الملاحظة</button><a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="https://wa.me/' + waNum(o.phone) + '?text=' + encodeURIComponent('أهلاً ' + o.name + '، بخصوص طلبك رقم ' + o.id + ' من عطر الشرق') + '"><i class="fab fa-whatsapp"></i> واتساب</a><a class="btn btn-line btn-sm" href="tel:' + esc(o.phone) + '"><i class="fas fa-phone"></i> اتصال</a><button class="btn btn-line btn-sm" data-a="print" data-id="' + esc(o.id) + '"><i class="fas fa-print"></i> طباعة</button><button class="btn btn-red btn-sm" data-a="delorder" data-id="' + esc(o.id) + '"><i class="fas fa-trash-alt"></i> حذف</button></div>', true);
  }
  function printOrder(id) {
    var o = findOrder(id); if (!o) return; var t = ms(o.createdAt), w = window.open('', '_blank'); if (!w) return;
    w.document.write('<html dir="rtl"><head><meta charset="utf-8"><title>طلب ' + esc(o.id) + '</title><style>body{font-family:Tahoma,Arial;padding:24px;color:#111}h2{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{border:1px solid #bbb;padding:7px;text-align:right}.t{font-size:1.2em;font-weight:bold}</style></head><body><h2>عطر الشرق</h2><div>طلب رقم: <b>' + esc(o.id) + '</b> — ' + (t ? fdate(t) : '') + '</div><hr><div>الاسم: <b>' + esc(o.name) + '</b></div><div>الموبايل: <b>' + esc(o.phone) + '</b></div><div>المحافظة: ' + esc(o.gov) + '</div><div>العنوان: ' + esc(o.address) + '</div>' + (o.notes ? '<div>ملاحظات: ' + esc(o.notes) + '</div>' : '') + '<table><tr><th>الصنف</th><th>التفاصيل</th><th>الكمية</th><th>السعر</th></tr>' +
      (o.items || []).map(function (it) { return '<tr><td>' + esc(it.title) + '</td><td>' + esc(it.detail) + '</td><td>' + it.qty + '</td><td>' + money((+it.unit || 0) * (+it.qty || 0)) + '</td></tr>'; }).join('') + '</table><div class="t">الإجمالي: ' + money(o.total) + '</div><div>طريقة الدفع: ' + esc(o.payLabel) + '</div><script>window.onload=function(){window.print()}<\/script></body></html>'); w.document.close();
  }
  function exportCSV() {
    var rows = [['رقم الطلب', 'التاريخ', 'الاسم', 'الموبايل', 'المحافظة', 'العنوان', 'الأصناف', 'عدد القطع', 'الإجمالي', 'الدفع', 'الحالة', 'ملاحظات']];
    filtered().forEach(function (o) { var t = ms(o.createdAt); rows.push([o.id, t ? dayKey(t) + ' ' + ftime(t) : '', o.name, o.phone, o.gov, o.address, (o.items || []).map(function (i) { return i.title + ' (' + i.detail + ') x' + i.qty; }).join(' | '), o.count, o.total, o.payLabel, STATUS[o.status] || o.status, (o.notes || '') + ' ' + (o.adminNote || '')]); });
    var csv = '\ufeff' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'orders-' + dayKey(Date.now()) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }
  function setStatus(id, s) {
    var o = findOrder(id); if (!o || o.status === s) return;
    db.collection('orders').doc(id).update({ status: s, statusAt: FV.serverTimestamp() }).then(function () { toast('تم تحديث الحالة: ' + STATUS[s]); if (modal.classList.contains('open')) { o.status = s; orderModal(id); } }, function () { toast('فشل التحديث', 'err'); refresh(); });
  }

  /* ==========================================================
     العطور
     ========================================================== */
  var pTimer;
  function savePerfumes(msg) {
    clearTimeout(pTimer); pTimer = setTimeout(function () {
      db.collection('catalog').doc('perfumes').set({ items: S.perfumes, updatedAt: FV.serverTimestamp() }).then(function () { toast(msg || 'تم الحفظ'); }, function () { toast('فشل الحفظ', 'err'); });
    }, 350);
  }
  function perfView() {
    if (!S.loaded.c) return '<div class="empty"><i class="fas fa-spinner fa-spin"></i>جارى التحميل…</div>';
    if (!S.perfumes) return head('العطور') + '<div class="card" style="text-align:center"><i class="fas fa-cloud-upload-alt" style="font-size:2.4rem;color:var(--gold)"></i><h3 style="justify-content:center;margin-top:10px">ابدأ بنقل قوائم الموقع الحالية</h3><p class="hint" style="margin-bottom:16px">سيتم نقل كل العطور وأقسامها (' + DATA.categories.reduce(function (a, c) { return a + c.items.length; }, 0) + ' عطر) وتشكيلة الكوبي والأسعار الحالية إلى لوحة التحكم مرة واحدة، وبعدها تعدل كل شيء من هنا.</p><button class="btn btn-gold" data-a="import"><i class="fas fa-download"></i> نقل البيانات الحالية</button></div>';
    var p = S.p, q = norm(p.q), list = S.perfumes.map(function (e, i) { return { e: e, i: i }; }).filter(function (x) {
      if (p.cat !== 'all' && x.e.c !== p.cat) return false; if (p.sold === 'sold' && !x.e.s) return false; if (p.sold === 'ok' && x.e.s) return false; return !q || norm(x.e.n).indexOf(q) > -1; });
    var soldN = S.perfumes.filter(function (e) { return e.s; }).length;
    return head('العطور <small class="hint">(' + S.perfumes.length + ' • نفذ ' + soldN + ')</small>', '<button class="btn btn-line" data-a="bulk"><i class="fas fa-list"></i> إضافة عدة عطور</button><button class="btn btn-gold" data-a="padd"><i class="fas fa-plus"></i> إضافة عطر</button>') +
      '<div class="filters"><div class="chips"><button class="chip' + (p.cat === 'all' ? ' on' : '') + '" data-a="pcat" data-c="all">الكل</button>' + DATA.categories.map(function (c) { return '<button class="chip' + (p.cat === c.id ? ' on' : '') + '" data-a="pcat" data-c="' + c.id + '">' + esc(c.title) + '</button>'; }).join('') + '</div></div>' +
      '<div class="filters"><input class="inp dark" id="pq" placeholder="بحث عن عطر…" value="' + esc(p.q) + '"><select class="inp dark" id="ps" style="max-width:180px"><option value="all"' + (p.sold === 'all' ? ' selected' : '') + '>الكل</option><option value="ok"' + (p.sold === 'ok' ? ' selected' : '') + '>متاح</option><option value="sold"' + (p.sold === 'sold' ? ' selected' : '') + '>نفذت الكمية</option></select></div>' +
      '<div class="plist">' + list.slice(0, p.limit).map(function (x) { return '<div class="pi' + (x.e.s ? ' sold' : '') + '"><div class="nm">' + esc(x.e.n) + '<div class="cat">' + esc(CATS[x.e.c] || x.e.c) + '</div></div><button class="sw' + (x.e.s ? ' on' : '') + '" data-a="psold" data-i="' + x.i + '" title="نفذت الكمية"></button><button class="ib" data-a="pedit" data-i="' + x.i + '" title="تعديل"><i class="fas fa-pen"></i></button><button class="ib del" data-a="pdel" data-i="' + x.i + '" title="حذف"><i class="fas fa-trash-alt"></i></button></div>'; }).join('') + '</div>' +
      (list.length > p.limit ? '<div style="text-align:center;margin-top:14px"><button class="btn btn-line" data-a="pmore">عرض المزيد (' + (list.length - p.limit) + ')</button></div>' : '') + (!list.length ? '<div class="empty"><i class="fas fa-search"></i>لا توجد نتائج</div>' : '') +
      '<p class="hint" style="margin-top:14px">المفتاح الأحمر = «نفذت الكمية»: العطر يظهر في الموقع بعلامة ولا يمكن إضافته للسلة.</p>';
  }
  function perfForm(i) {
    var e = i == null ? { n: '', c: DATA.categories[0].id, s: 0 } : S.perfumes[i];
    openModal('<h3>' + (i == null ? 'إضافة عطر' : 'تعديل عطر') + '</h3><form id="pf" data-i="' + (i == null ? '' : i) + '"><div class="fg"><label>اسم العطر</label><input id="pn" value="' + esc(e.n) + '" required></div><div class="fg"><label>القسم</label><select id="pc">' + DATA.categories.map(function (c) { return '<option value="' + c.id + '"' + (e.c === c.id ? ' selected' : '') + '>' + esc(c.title) + '</option>'; }).join('') + '</select></div><label class="chip" style="display:inline-flex;gap:8px;margin-bottom:14px"><input type="checkbox" id="pso"' + (e.s ? ' checked' : '') + '> نفذت الكمية</label><br><button class="btn btn-gold">حفظ</button></form>');
    setTimeout(function () { var x = $('#pn'); x && x.focus(); }, 80);
  }
  function bulkForm() {
    openModal('<h3>إضافة عدة عطور</h3><form id="bf"><div class="fg"><label>القسم</label><select id="bc">' + DATA.categories.map(function (c) { return '<option value="' + c.id + '">' + esc(c.title) + '</option>'; }).join('') + '</select></div><div class="fg"><label>اكتب كل عطر في سطر</label><textarea id="bt" rows="8" placeholder="سوفاج 2025&#10;عود ملكي&#10;..."></textarea></div><p class="hint" style="margin-bottom:12px">الأسماء المكررة في نفس القسم بتتجاهل تلقائياً.</p><button class="btn btn-gold">إضافة</button></form>');
  }

  /* ==========================================================
     كوبي / هاي كوبي
     ========================================================== */
  function copyView() {
    if (!S.loaded.c) return '<div class="empty"><i class="fas fa-spinner fa-spin"></i>جارى التحميل…</div>';
    if (!S.copy.length) return head('كوبي / هاي كوبي', '<button class="btn btn-gold" data-a="cadd"><i class="fas fa-plus"></i> إضافة صنف</button>') + '<div class="card" style="text-align:center"><p class="hint" style="margin-bottom:14px">لا توجد أصناف في لوحة التحكم بعد. الموقع حالياً بيعرض الأصناف الموجودة في الملفات.</p><button class="btn btn-gold" data-a="import"><i class="fas fa-download"></i> نقل الأصناف الحالية</button></div>';
    function grp(t, title) { var l = S.copy.filter(function (c) { return c.tier === t; }); return '<h3 style="margin:18px 0 10px;color:var(--gold)">' + title + ' (' + l.length + ')</h3><div class="ccards">' + l.map(ccard).join('') + '</div>'; }
    return head('كوبي / هاي كوبي', '<button class="btn btn-gold" data-a="cadd"><i class="fas fa-plus"></i> إضافة صنف</button>') + grp('copy', 'تشكيلة كوبي') + grp('hicopy', 'تشكيلة هاي كوبي');
  }
  function ccard(c) { return '<div class="cc' + (c.soldOut ? ' sold' : '') + '"><img src="' + esc(c.img) + '" alt="" loading="lazy"><div class="in"><h4>' + esc(c.name) + '</h4><div class="pr">' + money(c.price) + '</div><div class="ac"><button class="sw' + (c.soldOut ? ' on' : '') + '" data-a="csold" data-id="' + esc(c.id) + '" title="نفذت الكمية"></button><span class="hint" style="flex:1">' + (c.soldOut ? 'نفذت' : 'متاح') + '</span><button class="ib" data-a="cedit" data-id="' + esc(c.id) + '"><i class="fas fa-pen"></i></button><button class="ib del" data-a="cdel" data-id="' + esc(c.id) + '"><i class="fas fa-trash-alt"></i></button></div></div></div>'; }
  var pendingImg = null;
  function copyForm(id) {
    var c = id ? S.copy.filter(function (x) { return x.id === id; })[0] : { name: '', tier: 'copy', price: 80, desc: '', img: '' }; pendingImg = c.img || '';
    openModal('<h3>' + (id ? 'تعديل صنف' : 'إضافة صنف') + '</h3><form id="cf" data-id="' + esc(id || '') + '"><div class="row2"><div class="fg"><label>النوع</label><select id="ct"><option value="copy"' + (c.tier === 'copy' ? ' selected' : '') + '>كوبي</option><option value="hicopy"' + (c.tier === 'hicopy' ? ' selected' : '') + '>هاي كوبي</option></select></div><div class="fg"><label>السعر (ج.م)</label><input id="cp" type="number" min="1" value="' + esc(c.price) + '" required></div></div>' +
      '<div class="fg"><label>الاسم</label><input id="cn" value="' + esc(c.name) + '" required></div><div class="fg"><label>وصف قصير</label><textarea id="cd" rows="2">' + esc(c.desc || '') + '</textarea></div>' +
      '<div class="fg"><label>الصورة</label><img class="imgprev" id="cimg" src="' + esc(c.img || '') + '" alt="" ' + (c.img ? '' : 'hidden') + '><input type="file" id="cfile" accept="image/*"><span class="hint">يتم تصغير الصورة تلقائياً.</span></div><button class="btn btn-gold">حفظ</button></form>');
  }
  function resizeImage(file, cb) {
    var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () {
      var m = 640, w = im.width, h = im.height, k = Math.min(1, m / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
      var q = .8, d = cv.toDataURL('image/jpeg', q); while (d.length > 150000 && q > .35) { q -= .1; d = cv.toDataURL('image/jpeg', q); } cb(d);
    }; im.onerror = function () { toast('الصورة غير صالحة', 'err'); }; im.src = r.result; }; r.readAsDataURL(file);
  }

  /* ==========================================================
     الأسعار والإعدادات
     ========================================================== */
  function settingsView() {
    if (!S.loaded.c) return '<div class="empty"><i class="fas fa-spinner fa-spin"></i>جارى التحميل…</div>';
    var st = S.settings || {}, g = function (a, d) { return a != null && a !== '' ? a : d; };
    var h = head('الأسعار والإعدادات') + '<form id="sf"><div class="grid g2"><div class="card"><h3>أسعار العبوات</h3>' +
      CFG.sizes.map(function (z) { var v = (st.sizes || {})[z.ml] || {}; return '<div class="row3" style="align-items:end"><b style="padding-bottom:12px">' + z.ml + ' مللى</b><div class="fg"><label>اقتصادية</label><input type="number" min="0" data-k="sizes.' + z.ml + '.eco" value="' + g(v.eco, z.eco.price) + '"></div><div class="fg"><label>شيك + بوكس</label><input type="number" min="0" data-k="sizes.' + z.ml + '.premium" value="' + g(v.premium, z.premium.price) + '"></div></div>'; }).join('') + '</div>' +
      '<div class="card"><h3>البلي</h3>' + CFG.bolia.map(function (b) { return '<div class="fg"><label>' + esc(b.label) + '</label><input type="number" min="0" data-k="bolia.' + b.id + '" value="' + g((st.bolia || {})[b.id], b.price) + '"></div>'; }).join('') + '</div>' +
      '<div class="card"><h3>العروض</h3>' + CFG.offers.map(function (o) { var v = (st.offers || {})[o.id] || {}; return '<div class="row3" style="align-items:end"><b style="padding-bottom:12px">' + esc(o.name) + '</b><div class="fg"><label>السعر</label><input type="number" min="0" data-k="offers.' + o.id + '.price" value="' + g(v.price, o.price) + '"></div><div class="fg"><label>السعر قبل الخصم</label><input type="number" min="0" data-k="offers.' + o.id + '.oldPrice" value="' + g(v.oldPrice, o.oldPrice || '') + '"></div></div>'; }).join('') + '</div>' +
      '<div class="card"><h3>الشحن</h3><div class="fg"><label>رسوم الشحن (0 = يُحدد عند التأكيد)</label><input type="number" min="0" data-k="shippingFee" value="' + g(st.shippingFee, CFG.shippingFee) + '"></div><div class="fg"><label>شحن مجاني للطلبات من (0 = غير مفعل)</label><input type="number" min="0" data-k="freeShippingFrom" value="' + g(st.freeShippingFrom, CFG.freeShippingFrom) + '"></div>' +
      '<h3 style="margin-top:18px">شريط الإعلان أعلى الموقع</h3><div class="fg"><label>النص</label><input id="annT" data-k="announcement" value="' + esc(st.announcement || '') + '" placeholder="مثال: خصم 10% على الطلبات هذا الأسبوع"></div><label class="chip" style="display:inline-flex;gap:8px"><input type="checkbox" id="annO" data-k="announceOn"' + (st.announceOn ? ' checked' : '') + '> إظهار الشريط في الموقع</label></div></div>' +
      '<div style="margin-top:16px"><button class="btn btn-gold btn-lg" style="padding:12px 34px">حفظ الإعدادات</button> <span class="hint">التغييرات تظهر للزوار خلال 5 دقايق كحد أقصى.</span></div></form>';
    return h;
  }
  function collectSettings() {
    var out = {}; $$('#sf [data-k]').forEach(function (el) {
      var path = el.dataset.k.split('.'), v = el.type === 'checkbox' ? el.checked : (el.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value.trim()), o = out;
      path.forEach(function (k, i) { if (i === path.length - 1) o[k] = v; else o = o[k] = o[k] || {}; });
    }); return out;
  }

  /* ==========================================================
     استيراد من ملفات الموقع
     ========================================================== */
  function importAll() {
    if (!confirm('نقل القوائم والأسعار الحالية إلى لوحة التحكم؟ (يتم مرة واحدة)')) return;
    var items = []; DATA.categories.forEach(function (c) { c.items.forEach(function (n) { items.push({ n: n, c: c.id, s: 0 }); }); });
    var all = DATA.copy.map(function (c) { return { tier: 'copy', c: c }; }).concat(DATA.hicopy.map(function (c) { return { tier: 'hicopy', c: c }; }));
    var settings = { sizes: {}, bolia: {}, offers: {}, shippingFee: CFG.shippingFee || 0, freeShippingFrom: CFG.freeShippingFrom || 0, announcement: '', announceOn: false };
    CFG.sizes.forEach(function (z) { settings.sizes[z.ml] = { eco: z.eco.price, premium: z.premium.price }; });
    CFG.bolia.forEach(function (b) { settings.bolia[b.id] = b.price; });
    CFG.offers.forEach(function (o) { settings.offers[o.id] = { price: o.price, oldPrice: o.oldPrice || 0 }; });
    var ps = [db.collection('catalog').doc('perfumes').set({ items: items, updatedAt: FV.serverTimestamp() })];
    if (!S.settings) ps.push(db.collection('catalog').doc('settings').set(settings));
    if (!S.copy.length) all.forEach(function (x, i) { ps.push(db.collection('copy').doc('seed-' + (i + 1)).set({ name: x.c.name, tier: x.tier, price: x.c.price, desc: x.c.desc || '', img: x.c.img, soldOut: false, sort: i + 1 })); });
    Promise.all(ps).then(function () { toast('تم نقل البيانات'); return loadCatalog(); }, function () { toast('فشل النقل — تأكد من قواعد Firebase', 'err'); });
  }

  /* ==========================================================
     الأحداث
     ========================================================== */
  function onClick(e) {
    var lo = e.target.closest('#lo'); if (lo) { auth.signOut(); return; }
    var v = e.target.closest('[data-v]'); if (v) return setView(v.dataset.v);
    var b = e.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a, id = b.dataset.id, i = b.dataset.i;
    if (b.tagName === 'SELECT') return;
    switch (a) {
      case 'reload': loadCatalog(); toast('تم التحديث'); break;
      case 'range': S.chart.range = +b.dataset.r; refresh(); break;
      case 'metric': S.chart.metric = b.dataset.m; refresh(); break;
      case 'fstatus': S.f.status = b.dataset.s; refresh(); break;
      case 'open': orderModal(id); break;
      case 'mstatus': setStatus(id, b.dataset.s); break;
      case 'savenote': db.collection('orders').doc(id).update({ adminNote: $('#anote').value.trim() }).then(function () { toast('تم حفظ الملاحظة'); }, function () { toast('فشل الحفظ', 'err'); }); break;
      case 'print': printOrder(id); break;
      case 'csv': exportCSV(); break;
      case 'delorder': if (confirm('حذف الطلب نهائياً؟ لا يمكن التراجع.')) db.collection('orders').doc(id).delete().then(function () { closeModal(); toast('تم الحذف'); }, function () { toast('فشل الحذف', 'err'); }); break;
      case 'import': importAll(); break;
      case 'pcat': S.p.cat = b.dataset.c; S.p.limit = 120; refresh(); break;
      case 'pmore': S.p.limit += 200; refresh(); break;
      case 'padd': perfForm(null); break;
      case 'bulk': bulkForm(); break;
      case 'pedit': perfForm(+i); break;
      case 'psold': S.perfumes[+i].s = S.perfumes[+i].s ? 0 : 1; savePerfumes(S.perfumes[+i].s ? 'تم تحديد «نفذت الكمية»' : 'تم إرجاع العطر متاحاً'); refresh(); break;
      case 'pdel': if (confirm('حذف «' + S.perfumes[+i].n + '» نهائياً من الموقع؟')) { S.perfumes.splice(+i, 1); savePerfumes('تم الحذف'); refresh(); } break;
      case 'cadd': copyForm(null); break;
      case 'cedit': copyForm(id); break;
      case 'csold': var c = S.copy.filter(function (x) { return x.id === id; })[0]; c.soldOut = !c.soldOut; db.collection('copy').doc(id).update({ soldOut: c.soldOut }).then(function () { toast(c.soldOut ? 'تم تحديد «نفذت الكمية»' : 'تم إرجاعه متاحاً'); }, function () { toast('فشل الحفظ', 'err'); }); refresh(); break;
      case 'cdel': if (confirm('حذف هذا الصنف نهائياً؟')) db.collection('copy').doc(id).delete().then(function () { S.copy = S.copy.filter(function (x) { return x.id !== id; }); toast('تم الحذف'); refresh(); }, function () { toast('فشل الحذف', 'err'); }); break;
    }
  }
  var qT;
  function onInput(e) {
    var t = e.target;
    if (t.id === 'fq') { S.f.q = t.value; clearTimeout(qT); qT = setTimeout(function () { keepFocus(t.id); }, 250); }
    else if (t.id === 'pq') { S.p.q = t.value; S.p.limit = 120; clearTimeout(qT); qT = setTimeout(function () { keepFocus(t.id); }, 250); }
  }
  function keepFocus(id) { var pos = $('#' + id).selectionStart; $('#main').innerHTML = ({ orders: ordersView, perf: perfView }[S.view])(); var el = $('#' + id); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) { } } }
  function onChange(e) {
    var t = e.target;
    if (t.dataset.a === 'status') { e.stopPropagation(); setStatus(t.dataset.id, t.value); }
    else if (t.id === 'ff') { S.f.from = t.value; forceRefresh(); } else if (t.id === 'ft') { S.f.to = t.value; forceRefresh(); }
    else if (t.id === 'ps') { S.p.sold = t.value; forceRefresh(); }
    else if (t.id === 'cfile' && t.files[0]) { resizeImage(t.files[0], function (d) { pendingImg = d; var im = $('#cimg'); im.src = d; im.hidden = false; }); }
  }
  function forceRefresh() { if (document.activeElement) document.activeElement.blur(); refresh(); }
  APP.addEventListener('click', function (e) { if (e.target.closest('select[data-a=status]')) e.stopPropagation(); }, true);

  document.addEventListener('submit', function (e) {
    var f = e.target; e.preventDefault();
    if (f.id === 'pf') {
      var n = $('#pn').value.trim(), c = $('#pc').value, s = $('#pso').checked ? 1 : 0, i = f.dataset.i;
      if (!n) return;
      if (S.perfumes.some(function (x, k) { return String(k) !== i && x.c === c && norm(x.n) === norm(n); })) { toast('العطر موجود بالفعل في القسم ده', 'err'); return; }
      if (i === '') S.perfumes.unshift({ n: n, c: c, s: s }); else S.perfumes[+i] = { n: n, c: c, s: s };
      savePerfumes(i === '' ? 'تمت إضافة العطر' : 'تم التعديل'); closeModal(); refresh();
    } else if (f.id === 'bf') {
      var cat = $('#bc').value, lines = $('#bt').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), added = 0;
      lines.forEach(function (n) { if (!S.perfumes.some(function (x) { return x.c === cat && norm(x.n) === norm(n); })) { S.perfumes.unshift({ n: n, c: cat, s: 0 }); added++; } });
      savePerfumes('تمت إضافة ' + added + ' عطر'); closeModal(); refresh();
    } else if (f.id === 'cf') {
      var id = f.dataset.id, data = { name: $('#cn').value.trim(), tier: $('#ct').value, price: +$('#cp').value, desc: $('#cd').value.trim(), img: pendingImg || '' };
      if (!data.name || !(data.price > 0)) return; if (!data.img) { toast('اختر صورة للصنف', 'err'); return; }
      var ref = id ? db.collection('copy').doc(id) : db.collection('copy').doc('c' + Date.now().toString(36)), p;
      if (id) { var old = S.copy.filter(function (x) { return x.id === id; })[0]; data.soldOut = !!old.soldOut; data.sort = old.sort || 0; } else { data.soldOut = false; data.sort = Date.now(); }
      ref.set(data).then(function () { toast(id ? 'تم التعديل' : 'تمت الإضافة'); closeModal(); return loadCatalog(); }, function (er) { toast('فشل الحفظ' + (er && er.code === 'invalid-argument' ? ' (الصورة كبيرة)' : ''), 'err'); });
    } else if (f.id === 'sf') {
      var st = collectSettings(); st.updatedAt = FV.serverTimestamp();
      db.collection('catalog').doc('settings').set(st).then(function () { S.settings = st; toast('تم حفظ الإعدادات'); }, function () { toast('فشل الحفظ', 'err'); });
    }
  });

  boot();
})();
