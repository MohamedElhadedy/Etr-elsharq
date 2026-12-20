/* ==========================================================
   عطر الشرق — منطق الموقع: السلة، الحساب، الطلب
   ========================================================== */
(function () {
  'use strict';
  var CFG = window.ATR_CONFIG, DATA = window.ATR_DATA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Number(n).toLocaleString('en-US') + ' ' + CFG.currency; }
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0600-\u06FFa-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function toLatinDigits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }); }
  function waLink(text) { return 'https://wa.me/' + CFG.whatsapp + (text ? '?text=' + encodeURIComponent(text) : ''); }

  var NAMES = [], SOLD_ENTRY = {}, SOLD_NAME = {}, COPY_ALL = [];
  function setCatalog(entries) {
    var seen = {}, byName = {}; NAMES = []; SOLD_ENTRY = {}; SOLD_NAME = {};
    entries.forEach(function (e) {
      var k = norm(e.n); SOLD_ENTRY[e.c + '|' + k] = !!e.s; (byName[k] = byName[k] || []).push(!!e.s);
      if (!seen[k]) { seen[k] = 1; NAMES.push({ n: e.n, k: k }); }
    });
    Object.keys(byName).forEach(function (k) { SOLD_NAME[k] = byName[k].every(Boolean); });
    CFG.bestSellers.forEach(function (b) { var k = norm(b.name); if (!seen[k]) { seen[k] = 1; NAMES.push({ n: b.name, k: k }); } });
  }
  function isSold(n, c) { var k = norm(n); return c ? !!SOLD_ENTRY[c + '|' + k] : !!SOLD_NAME[k]; }
  function setCopy(list) { COPY_ALL = list; }
  setCatalog((function () { var a = []; DATA.categories.forEach(function (c) { c.items.forEach(function (n) { a.push({ n: n, c: c.id, s: 0 }); }); }); return a; })());
  setCopy(DATA.copy.map(function (c) { return Object.assign({ tier: 'copy' }, c); }).concat(DATA.hicopy.map(function (c) { return Object.assign({ tier: 'hicopy' }, c); })));

  /* ---------- options (sizes + bolia) ---------- */
  var OPTIONS = [];
  function buildOptions() {
  OPTIONS = [];
  CFG.sizes.forEach(function (s) {
    OPTIONS.push({ id: 's' + s.ml + '-eco', label: s.ml + ' مللى - اقتصادية', short: s.ml + ' مللى • اقتصادية', price: s.eco.price, img: s.eco.img, group: 'زجاجات' });
    OPTIONS.push({ id: 's' + s.ml + '-premium', label: s.ml + ' مللى - شيك + بوكس', short: s.ml + ' مللى • شيك + بوكس', price: s.premium.price, img: s.premium.img, group: 'زجاجات' });
  });
  CFG.bolia.forEach(function (b) { OPTIONS.push({ id: b.id, label: b.label, short: b.label, price: b.price, img: 'imgs/gallery-07.webp', group: 'بلى' }); });
  }
  buildOptions();
  function opt(id) { return OPTIONS.filter(function (o) { return o.id === id; })[0]; }

  /* ---------- cart state ---------- */
  var KEY = 'atr_cart_v1';
  var cart = [];
  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) cart = v.filter(valid); } catch (e) { cart = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { } }
  function valid(it) { return it && it.key && it.qty > 0 && unit(it) > 0; }
  /* السعر يُعاد حسابه دائماً من ملف الإعدادات حتى لا تتأثر السلة بأسعار قديمة */
  function unit(it) {
    if (it.kind === 'bottle' || it.kind === 'bolia') { var o = opt(it.opt); return o ? o.price : 0; }
    if (it.kind === 'offer') { var f = CFG.offers.filter(function (x) { return x.id === it.offerId; })[0]; return f ? f.price : 0; }
    if (it.kind === 'copy') { var c = COPY_ALL.filter(function (x) { return x.name === it.title; })[0]; return c ? c.price : 0; }
    return 0;
  }
  function count() { return cart.reduce(function (a, b) { return a + b.qty; }, 0); }
  function subtotal() { return cart.reduce(function (a, b) { return a + unit(b) * b.qty; }, 0); }
  function shipping(sub) { if (!CFG.shippingFee) return 0; if (CFG.freeShippingFrom && sub >= CFG.freeShippingFrom) return 0; return CFG.shippingFee; }
  function addItem(it) {
    var ex = cart.filter(function (c) { return c.key === it.key; })[0];
    if (ex) ex.qty = Math.min(99, ex.qty + it.qty); else cart.push(it);
    save(); renderBadge(); renderDrawer();
    var b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  }
  function setQty(key, q) {
    var it = cart.filter(function (c) { return c.key === key; })[0]; if (!it) return;
    if (q <= 0) cart = cart.filter(function (c) { return c.key !== key; }); else it.qty = Math.min(99, q);
    save(); renderBadge(); renderDrawer();
  }

  /* ---------- toast ---------- */
  function toast(msg, type) {
    var t = document.createElement('div'); t.className = 'toast' + (type === 'err' ? ' err' : '');
    t.innerHTML = '<i class="fas ' + (type === 'err' ? 'fa-exclamation-circle' : 'fa-check-circle') + '"></i><span>' + esc(msg) + '</span>';
    $('#toasts').appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 320); }, 2600);
  }

  /* ---------- autocomplete ---------- */
  function autocomplete(wrap, input, onPick) {
    var list = $('.ac-list', wrap), act = -1, cur = [];
    function render() {
      var q = norm(input.value);
      if (!q) { close(); return; }
      var starts = [], inc = [];
      NAMES.forEach(function (o) { var i = o.k.indexOf(q); if (i === 0 || o.k.indexOf(' ' + q) > -1) starts.push(o); else if (i > -1) inc.push(o); });
      cur = starts.concat(inc).slice(0, 30); act = -1;
      list.innerHTML = cur.length ? cur.map(function (o, i) { var sd = isSold(o.n); return '<div class="ac-item' + (sd ? ' sold' : '') + '" role="option" data-i="' + i + '"><span>' + esc(o.n) + '</span><small>' + (sd ? 'نفذت الكمية' : '<i class="fas fa-plus"></i>') + '</small></div>'; }).join('')
        : '<div class="ac-empty">مش لاقيين الاسم ده — جرّب كلمة تانية أو اطلبه واتساب</div>';
      list.classList.add('open');
    }
    function close() { list.classList.remove('open'); act = -1; }
    function pick(i) { if (!cur[i]) return; if (isSold(cur[i].n)) { toast('«' + cur[i].n + '» نفذت الكمية حالياً', 'err'); return; } input.value = ''; close(); onPick(cur[i].n); }
    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    input.addEventListener('keydown', function (e) {
      var items = $$('.ac-item', list);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!items.length) return; e.preventDefault();
        act = (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (n, i) { n.classList.toggle('act', i === act); });
        items[act].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') { e.preventDefault(); pick(act > -1 ? act : 0); }
      else if (e.key === 'Escape') close();
    });
    list.addEventListener('mousedown', function (e) { var it = e.target.closest('.ac-item'); if (it) { e.preventDefault(); pick(+it.dataset.i); } });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
  }

  /* ---------- overlay / drawer / modal ---------- */
  var overlay = $('#overlay'), drawer = $('#drawer'), modal = $('#modal'), modalBox = $('#modalBox');
  var drawerView = 'cart', lastFocus = null;
  function lock() { document.body.classList.toggle('lock', drawer.classList.contains('open') || modal.classList.contains('open')); }
  function openDrawer(view) {
    closeModal(true);
    drawerView = view || 'cart'; lastFocus = document.activeElement;
    renderDrawer(); overlay.hidden = false; requestAnimationFrame(function () { overlay.classList.add('show'); drawer.classList.add('open'); });
    drawer.setAttribute('aria-hidden', 'false'); lock();
    setTimeout(function () { var x = $('[data-close]', drawer); x && x.focus(); }, 300);
  }
  function closeDrawer() {
    drawer.classList.remove('open'); overlay.classList.remove('show'); drawer.setAttribute('aria-hidden', 'true');
    setTimeout(function () { if (!drawer.classList.contains('open')) overlay.hidden = true; }, 350); lock();
  }
  function openModal(html, wide) {
    modalBox.className = 'modal-box' + (wide ? ' wide' : '');
    modalBox.innerHTML = '<button class="x" data-mclose aria-label="إغلاق">&times;</button>' + html;
    if (!modal.classList.contains('open')) lastFocus = document.activeElement;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); lock();
    modalBox.scrollTop = 0;
  }
  function closeModal(silent) {
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); lock();
    if (!silent && lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { }
  }
  overlay.addEventListener('click', closeDrawer);
  drawer.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeDrawer(); });
  modal.addEventListener('mousedown', function (e) { if (e.target === modal) closeModal(); });
  modalBox.addEventListener('click', function (e) { if (e.target.closest('[data-mclose]')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (modal.classList.contains('open')) closeModal(); else if (drawer.classList.contains('open')) closeDrawer(); } });

  /* ---------- badge ---------- */
  function renderBadge() {
    var n = count(), b = $('#cartBadge'); b.hidden = !n; b.textContent = n;
    var bar = $('#cartBar'); bar.hidden = !n; $('#barCount').textContent = n; $('#barTotal').textContent = money(subtotal());
  }

  /* ---------- drawer rendering ---------- */
  var form = { name: '', phone: '', gov: '', address: '', notes: '', pay: CFG.payments[0] ? CFG.payments[0].id : '' };
  var GOVS = ['القاهرة', 'الجيزة', 'الإسكندرية', 'الشرقية', 'الدقهلية', 'الغربية', 'المنوفية', 'القليوبية', 'كفر الشيخ', 'البحيرة', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'شمال سيناء', 'جنوب سيناء', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح'];

  function summaryHTML() {
    var sub = subtotal(), sh = shipping(sub), tot = sub + sh;
    return '<div class="sum"><div><span>المجموع الفرعي</span><span>' + money(sub) + '</span></div>' +
      '<div><span>الشحن</span><span>' + (CFG.shippingFee ? (sh ? money(sh) : 'مجاني') : esc(CFG.shippingNote)) + '</span></div>' +
      '<div class="tot"><span>الإجمالي</span><b id="grand">' + money(tot) + '</b></div></div>';
  }

  function renderDrawer() {
    var body = $('#drawerBody'), foot = $('#drawerFoot'), title = $('#drawerTitle');
    if (drawerView === 'checkout' && cart.length) return renderCheckout(body, foot, title);
    drawerView = 'cart';
    title.innerHTML = '<i class="fas fa-shopping-bag" style="color:var(--gold)"></i> سلة المشتريات' + (count() ? ' (' + count() + ')' : '');
    if (!cart.length) {
      body.innerHTML = '<div class="empty"><i class="fas fa-shopping-bag"></i><h4>السلة فاضية</h4><p>ضيف عطرك المفضل وابدأ طلبك.</p></div>';
      foot.innerHTML = '<button class="btn btn-gold btn-block" data-act="browse">تصفح العطور</button>'; return;
    }
    body.innerHTML = cart.map(function (it) {
      var u = unit(it);
      return '<div class="ci" data-key="' + esc(it.key) + '"><img src="' + esc(it.img) + '" alt="" loading="lazy"><div><h4>' + esc(it.title) + '</h4><small>' + esc(it.detail) + '</small>' +
        '<div class="ctl"><div class="qty"><button data-act="dec" aria-label="نقص">−</button><span>' + it.qty + '</span><button data-act="inc" aria-label="زيادة">+</button></div></div></div>' +
        '<div class="lt"><button class="del" data-act="del" aria-label="حذف"><i class="fas fa-trash-alt"></i></button><b>' + money(u * it.qty) + '</b></div></div>';
    }).join('');
    foot.innerHTML = summaryHTML() +
      '<div class="foot-btns"><button class="btn btn-gold btn-block btn-lg" data-act="checkout">إتمام الطلب <i class="fas fa-arrow-left"></i></button>' +
      '<button class="btn btn-wa btn-block" data-act="wa"><i class="fab fa-whatsapp"></i> اطلب واتساب</button></div>' +
      '<button class="clear btn-block" data-act="clear" style="width:100%">تفريغ السلة</button>';
  }

  function renderCheckout(body, foot, title) {
    title.innerHTML = '<i class="fas fa-file-signature" style="color:var(--gold)"></i> بيانات الطلب';
    body.innerHTML = '<button class="back" data-act="back"><i class="fas fa-arrow-right"></i> رجوع للسلة</button>' +
      '<div class="mini-items">' + cart.map(function (it) { return '<div><span>' + esc(it.title) + ' × ' + it.qty + '</span><span>' + money(unit(it) * it.qty) + '</span></div>'; }).join('') + '</div>' +
      '<form id="ckForm" novalidate>' +
      fg('name', 'الاسم بالكامل', '<input name="name" autocomplete="name" value="' + esc(form.name) + '" placeholder="مثال: أحمد محمد">', 'اكتب اسمك (حرفين على الأقل)') +
      fg('phone', 'رقم الموبايل', '<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:right" value="' + esc(form.phone) + '" placeholder="01XXXXXXXXX">', 'اكتب رقم موبايل مصري صحيح') +
      '<div class="fg2">' + fg('gov', 'المحافظة', '<select name="gov"><option value="">اختر…</option>' + GOVS.map(function (g) { return '<option' + (form.gov === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select>', 'اختر المحافظة') +
      fg('address', 'العنوان بالتفصيل', '<input name="address" autocomplete="street-address" value="' + esc(form.address) + '" placeholder="المدينة - الشارع - رقم العمارة">', 'اكتب العنوان (5 أحرف على الأقل)') + '</div>' +
      '<div class="fg"><label>طريقة الدفع</label><div class="radios">' + CFG.payments.map(function (p) {
        return '<label class="radio"><input type="radio" name="pay" value="' + esc(p.id) + '"' + (form.pay === p.id ? ' checked' : '') + '><i class="fas ' + esc(p.icon || 'fa-wallet') + '" style="color:var(--gold)"></i><span>' + esc(p.label) + '</span>' + (p.number ? '<small>' + esc(p.number) + '</small>' : '') + '</label>';
      }).join('') + '</div></div>' +
      '<div class="fg"><label>ملاحظات (اختياري)</label><textarea name="notes" rows="2" placeholder="أي تفاصيل تحب نعرفها">' + esc(form.notes) + '</textarea></div>' +
      '<p style="color:var(--mut);font-size:.84rem"><i class="fas fa-info-circle" style="color:var(--blue)"></i> هنكلمك لتأكيد الطلب وتفاصيل الدفع قبل الشحن.</p></form>';
    foot.innerHTML = summaryHTML() + '<div class="foot-btns"><button class="btn btn-gold btn-block btn-lg" id="sendBtn" data-act="send"><i class="fas fa-paper-plane"></i> تأكيد وإرسال الطلب</button>' +
      '<button class="btn btn-wa btn-block" data-act="wa"><i class="fab fa-whatsapp"></i> أو أرسل الطلب واتساب</button></div>';
  }
  function fg(name, label, input, err) { return '<div class="fg" data-f="' + name + '"><label>' + label + '</label>' + input + '<span class="err">' + err + '</span></div>'; }

  function readForm() {
    var f = $('#ckForm'); if (!f) return;
    form.name = f.name.value; form.phone = f.phone.value; form.gov = f.gov.value; form.address = f.address.value; form.notes = f.notes.value;
    var p = f.querySelector('input[name=pay]:checked'); if (p) form.pay = p.value;
  }
  var PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;
  function validate() {
    readForm();
    var phone = toLatinDigits(form.phone).replace(/[\s\-()]/g, '');
    var bad = {};
    if (norm(form.name).length < 2) bad.name = 1;
    if (!PHONE_RE.test(phone)) bad.phone = 1;
    if (!form.gov) bad.gov = 1;
    if (form.address.trim().length < 5) bad.address = 1;
    $$('#ckForm .fg[data-f]').forEach(function (g) { g.classList.toggle('bad', !!bad[g.dataset.f]); });
    var first = Object.keys(bad)[0];
    if (first) { var el = $('#ckForm [name=' + first + ']'); el && el.focus(); return null; }
    return { phone: phone };
  }

  function orderId() { return 'ATR-' + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 36).toString(36).toUpperCase(); }
  function lineText(it) { return it.title + ' — ' + it.detail + ' × ' + it.qty + ' = ' + money(unit(it) * it.qty); }
  function payLabel() { var p = CFG.payments.filter(function (x) { return x.id === form.pay; })[0]; return p ? p.label : '—'; }

  function waText(withForm) {
    var sub = subtotal(), sh = shipping(sub);
    var t = 'السلام عليكم، عايز أطلب من عطر الشرق:\n\n' + cart.map(function (it, i) { return (i + 1) + '- ' + lineText(it); }).join('\n') +
      '\n\nالمجموع: ' + money(sub + sh) + (CFG.shippingFee ? '' : ' (غير شامل الشحن)');
    if (withForm && form.name) t += '\n\nالاسم: ' + form.name + '\nالموبايل: ' + form.phone + '\nالمحافظة: ' + form.gov + '\nالعنوان: ' + form.address + '\nالدفع: ' + payLabel() + (form.notes ? '\nملاحظات: ' + form.notes : '');
    return t;
  }

  var sending = false;
  function sendOrder() {
    if (!cart.length) return;
    var v = validate(); if (!v) { toast('راجع البيانات المطلوبة', 'err'); return; }
    var id = orderId(), sub = subtotal(), sh = shipping(sub), tot = sub + sh;
    var entries = [
      ['_subject', 'طلب جديد #' + id + ' - عطر الشرق'], ['_captcha', 'false'], ['_template', 'table'], ['_honey', ''],
      ['رقم_الطلب', id], ['الاسم', form.name.trim()], ['الموبايل', v.phone], ['المحافظة', form.gov], ['العنوان', form.address.trim()],
      ['طريقة_الدفع', payLabel()], ['ملاحظات', form.notes.trim() || '—']
    ];
    cart.forEach(function (it, i) { entries.push(['صنف_' + (i + 1), lineText(it)]); });
    entries.push(['عدد_القطع', String(count())], ['المجموع_الفرعي', money(sub)], ['الشحن', CFG.shippingFee ? money(sh) : CFG.shippingNote], ['الإجمالي', money(tot)]);
    var snapshot = { id: id, tot: tot, name: form.name.trim(), wa: waText(true) };
    /* نحفظ الطلب أولاً ثم نعرض رسالة الشكر فوراً، والإرسال يتم في الخلفية مع إعادة محاولة تلقائية */
    if (window.ATR_CLOUD && ATR_CLOUD.enabled) {
      ATR_CLOUD.saveOrder({ id: id, name: form.name.trim(), phone: v.phone, gov: form.gov, address: form.address.trim(), notes: form.notes.trim(), pay: form.pay, payLabel: payLabel(),
        items: cart.map(function (it) { return { title: it.title, detail: it.detail, qty: it.qty, unit: unit(it), kind: it.kind }; }),
        subtotal: sub, shipping: sh, total: tot, count: count(), status: 'new', source: 'web' });
    }
    addPending({ id: id, entries: entries, wa: snapshot.wa });
    done(snapshot);
    flushPending();
  }

  /* ---------- طابور الطلبات (إرسال في الخلفية + إعادة محاولة) ---------- */
  try { localStorage.removeItem('atr_pending_v1'); } catch (e) { }
  var PKEY = 'atr_pending_v2', flushing = false;
  function getPending() { try { return JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch (e) { return []; } }
  function setPending(a) { try { localStorage.setItem(PKEY, JSON.stringify(a)); } catch (e) { } }
  function addPending(o) { var a = getPending(); a.push(o); setPending(a); }
  function postOrder(o) {
    var fd = new FormData(); o.entries.forEach(function (e) { fd.append(e[0], e[1]); });
    return fetch(CFG.orderEndpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); });
  }
  /* إرسال مرة واحدة فقط لكل طلب: بنعلّم الطلب "بدأ" قبل الإرسال عشان ما يتكررش على الإيميل،
     ولا نعيد المحاولة إلا لو فشل بسرعة (يعني النت مقطوع فعلاً ومفيش طلب خرج). */
  function flushPending() {
    if (flushing) return;
    var list = getPending().filter(function (x) { return !x.started || (Date.now() - x.started) > 0 && x.retry; });
    // طلبات بدأت قبل كده ومعرفناش نتيجتها: نعتبرها اتبعتت ونشيلها حتى لا تتكرر
    setPending(getPending().filter(function (x) { return !x.started || x.retry; }));
    if (!list.length) return;
    var o = getPending()[0]; if (!o) return; flushing = true;
    var t0 = Date.now(); o.started = t0; o.retry = false;
    setPending(getPending().map(function (x) { return x.id === o.id ? o : x; }));
    postOrder(o).then(function () {
      setPending(getPending().filter(function (x) { return x.id !== o.id; })); flushing = false; flushPending();
    }).catch(function () {
      flushing = false;
      var fast = (Date.now() - t0) < 6000; o.tries = (o.tries || 0) + 1;
      if (fast && o.tries < 3) { o.retry = true; setPending(getPending().map(function (x) { return x.id === o.id ? o : x; })); setTimeout(flushPending, 6000 * o.tries); }
      else { toast('تأكد إن الطلب ' + o.id + ' وصلنا، ولو ماوصلش ابعته واتساب', 'err'); }
    });
  }
  window.addEventListener('online', flushPending);

  function done(s) {
    cart = []; save(); renderBadge(); form.notes = ''; closeDrawer();
    setTimeout(function () {
      openModal('<div class="success"><div class="ok"><i class="fas fa-check"></i></div><h3 style="padding:0;color:var(--txt)">تم إرسال طلبك بنجاح!</h3>' +
        '<div class="oid">' + esc(s.id) + '</div><p>شكراً ليك يا ' + esc(s.name) + ' ❤️<br>إجمالي الطلب <b style="color:var(--gold)">' + money(s.tot) + '</b><br>فريقنا هيتواصل معاك قريب لتأكيد الشحن والدفع.</p>' +
        '<button class="btn btn-gold btn-block" style="margin-top:18px" data-mclose>حسناً</button></div>');
    }, 380);
  }

  drawer.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.dataset.act, row = b.closest('.ci'), key = row && row.dataset.key;
    var it = key && cart.filter(function (c) { return c.key === key; })[0];
    if (act === 'inc') setQty(key, it.qty + 1);
    else if (act === 'dec') setQty(key, it.qty - 1);
    else if (act === 'del') setQty(key, 0);
    else if (act === 'clear') { if (confirm('تفريغ السلة بالكامل؟')) { cart = []; save(); renderBadge(); renderDrawer(); } }
    else if (act === 'checkout') { drawerView = 'checkout'; renderDrawer(); }
    else if (act === 'back') { readForm(); drawerView = 'cart'; renderDrawer(); }
    else if (act === 'browse') { closeDrawer(); location.hash = '#categories'; }
    else if (act === 'send') sendOrder();
    else if (act === 'wa') { readForm(); window.open(waLink(waText(drawerView === 'checkout')), '_blank', 'noopener'); }
  });
  drawer.addEventListener('input', function (e) { var g = e.target.closest('.fg'); if (g) g.classList.remove('bad'); });
  drawer.addEventListener('submit', function (e) { e.preventDefault(); sendOrder(); });

  /* ---------- picker modal (اختيار عطر + حجم + كمية) ---------- */
  function openPicker(o) {
    o = o || {};
    if (o.name && isSold(o.name)) { toast('«' + o.name + '» نفذت الكمية حالياً', 'err'); return; }
    var st = { name: o.name || '', opt: o.opt || 's50-premium', qty: 1 };
    var groups = {}; OPTIONS.forEach(function (x) { (groups[x.group] = groups[x.group] || []).push(x); });
    function html() {
      var cur = opt(st.opt);
      return (o.onBack ? '<button class="back" data-pk="back"><i class="fas fa-arrow-right"></i> رجوع للقائمة</button>' : '') +
        '<h3>' + (st.name ? esc(st.name) : 'اختر عطرك') + '</h3><p class="sub">اختر الحجم والكمية وأضفها للسلة.</p>' +
        '<div class="fg"><label>العطر</label>' +
        (st.name ? '<div class="slot" style="margin:0"><div class="sel"><span>' + esc(st.name) + '</span><button data-pk="clear" aria-label="تغيير"><i class="fas fa-pen"></i></button></div></div>'
          : '<div class="ac-wrap" id="pkAc"><input id="pkInput" placeholder="اكتب اسم العطر للبحث…" autocomplete="off"><div class="ac-list"></div></div><span class="err" id="pkErr" style="display:none">اختر عطر من القائمة</span>') + '</div>' +
        Object.keys(groups).map(function (g) {
          return '<label style="font-weight:700">' + g + '</label><div class="chips">' + groups[g].map(function (x) { return '<button class="chip' + (x.id === st.opt ? ' on' : '') + '" data-opt="' + x.id + '">' + esc(x.short.replace(' • ', ' - ')) + ' <small>(' + x.price + ')</small></button>'; }).join('') + '</div>';
        }).join('') +
        '<div class="msum"><div class="qty"><button data-pk="dec">−</button><span id="pkQ">' + st.qty + '</span><button data-pk="inc">+</button></div><span class="tt" id="pkT">' + money(cur.price * st.qty) + '</span></div>' +
        '<button class="btn btn-gold btn-block btn-lg" style="margin-top:16px" data-pk="add"><i class="fas fa-cart-plus"></i> أضف للسلة</button>';
    }
    function paint() {
      openModal(html()); modalBox.className = 'modal-box';
      var inp = $('#pkInput');
      if (inp) { autocomplete($('#pkAc'), inp, function (n) { st.name = n; paint(); }); setTimeout(function () { inp.focus(); }, 60); }
    }
    modalBox.onclick = function (e) {
      if (e.target.closest('[data-mclose]')) return closeModal();
      var c = e.target.closest('[data-opt]'); if (c) { st.opt = c.dataset.opt; $$('.chip', modalBox).forEach(function (x) { x.classList.toggle('on', x === c); }); updateT(); return; }
      var b = e.target.closest('[data-pk]'); if (!b) return; var a = b.dataset.pk;
      if (a === 'inc') { st.qty = Math.min(99, st.qty + 1); updateT(); }
      else if (a === 'dec') { st.qty = Math.max(1, st.qty - 1); updateT(); }
      else if (a === 'clear') { st.name = ''; paint(); }
      else if (a === 'back') o.onBack();
      else if (a === 'add') {
        if (!st.name) { var er = $('#pkErr'); if (er) { er.style.display = 'block'; er.style.color = 'var(--err)'; } toast('اختر اسم العطر الأول', 'err'); var i = $('#pkInput'); i && i.focus(); return; }
        var op = opt(st.opt);
        addItem({ key: (op.id.indexOf('bolia') === 0 ? 'bo|' : 'b|') + st.name + '|' + op.id, kind: op.id.indexOf('bolia') === 0 ? 'bolia' : 'bottle', title: st.name, detail: op.short, opt: op.id, img: op.img, qty: st.qty });
        closeModal(); toast('تمت إضافة «' + st.name + '» للسلة');
      }
    };
    function updateT() { var cur = opt(st.opt); $('#pkQ').textContent = st.qty; $('#pkT').textContent = money(cur.price * st.qty); }
    paint();
  }

  /* ---------- offer builder ---------- */
  function openOffer(id) {
    var of = CFG.offers.filter(function (x) { return x.id === id; })[0]; if (!of) return;
    var picks = []; for (var i = 0; i < of.count; i++) picks.push('');
    function html() {
      return '<h3>' + esc(of.name) + '</h3><p class="sub">اختر ' + of.count + (of.count > 1 ? ' عطور' : ' عطر') + ' (50 مللى) داخل العرض — السعر ' + money(of.price) + '</p>' +
        picks.map(function (p, i) {
          return '<div class="slot"><label>العطر ' + (i + 1) + '</label>' + (p ? '<div class="sel"><span>' + esc(p) + '</span><button data-ofc="' + i + '" aria-label="تغيير"><i class="fas fa-pen"></i></button></div>' :
            '<div class="ac-wrap" data-slot="' + i + '"><input placeholder="ابحث عن عطر…" autocomplete="off"><div class="ac-list"></div></div>') + '</div>';
        }).join('') +
        '<div class="msum"><span style="color:var(--mut)">' + picks.filter(Boolean).length + ' / ' + of.count + ' تم اختيارهم</span><span class="tt">' + money(of.price) + '</span></div>' +
        '<button class="btn btn-gold btn-block btn-lg" style="margin-top:14px" data-ofadd ' + (picks.every(Boolean) ? '' : 'disabled') + '><i class="fas fa-cart-plus"></i> أضف العرض للسلة</button>';
    }
    function paint() {
      openModal(html());
      $$('[data-slot]', modalBox).forEach(function (w) { autocomplete(w, $('input', w), function (n) { picks[+w.dataset.slot] = n; paint(); }); });
      var first = $('[data-slot] input', modalBox); first && setTimeout(function () { first.focus(); }, 60);
    }
    modalBox.onclick = function (e) {
      if (e.target.closest('[data-mclose]')) return closeModal();
      var c = e.target.closest('[data-ofc]'); if (c) { picks[+c.dataset.ofc] = ''; paint(); return; }
      var a = e.target.closest('[data-ofadd]');
      if (a && !a.disabled) {
        var names = picks.slice().sort(function (x, y) { return norm(x) < norm(y) ? -1 : 1; });
        addItem({ key: 'o|' + of.id + '|' + names.join('+'), kind: 'offer', offerId: of.id, title: of.name, detail: names.join(' + '), img: 'imgs/features-03.webp', qty: 1 });
        closeModal(); toast('تمت إضافة «' + of.name + '» للسلة');
      }
    };
    paint();
  }

  /* ---------- category modal ---------- */
  function openCategory(id) {
    var cat = DATA.categories.filter(function (c) { return c.id === id; })[0]; if (!cat) return;
    var items = cat.items;
    function list(q) {
      var nq = norm(q), arr = nq ? items.filter(function (n) { return norm(n).indexOf(nq) > -1; }) : items; if (arr.length > 150) arr = arr.slice(0, 150);
      return arr.length ? arr.map(function (n) { var sd = isSold(n, id); return '<button class="pitem' + (sd ? ' sold' : '') + '" data-n="' + esc(n) + '"' + (sd ? ' disabled' : '') + '><span>' + esc(n) + '</span>' + (sd ? '<em>نفذت</em>' : '<i class="fas fa-plus"></i>') + '</button>'; }).join('') : '<div class="more-hint" style="grid-column:1/-1">مفيش نتائج — جرّب كلمة تانية</div>';
    }
    openModal('<h3>' + esc(cat.modalTitle) + '</h3><p class="sub">' + items.length + ' عطر — اضغط على العطر لإضافته.</p>' +
      '<div class="cat-search"><input id="catQ" type="search" placeholder="ابحث داخل القسم…" autocomplete="off"></div><div class="plist" id="plist">' + list('') + '</div>', true);
    var inp = $('#catQ'), pl = $('#plist');
    var ct; inp.addEventListener('input', function () { clearTimeout(ct); ct = setTimeout(function () { pl.innerHTML = list(inp.value); }, 140); });
    modalBox.onclick = function (e) {
      if (e.target.closest('[data-mclose]')) return closeModal();
      var b = e.target.closest('.pitem'); if (b && !b.disabled) openPicker({ name: b.dataset.n, onBack: function () { openCategory(id); } });
    };
  }

  /* ---------- copy detail ---------- */
  function openCopy(name) {
    var c = COPY_ALL.filter(function (x) { return x.name === name; })[0]; if (!c) return;
    var q = 1;
    openModal('<h3>' + esc(c.name) + '</h3><p class="sub">' + (c.tier === 'hicopy' ? 'تشكيلة هاي كوبي' : 'تشكيلة كوبي') + '</p><div class="detail"><img src="' + esc(c.img) + '" alt="' + esc(c.name) + '"><div><p style="color:var(--mut);margin-bottom:14px">' + esc(c.desc) + '</p><div class="price" style="justify-content:flex-start;margin-bottom:14px"><b>' + c.price + '</b><small>' + CFG.currency + '</small></div>' +
      '<div class="msum" style="border:0;margin:0;padding:0"><div class="qty"><button data-cq="-1">−</button><span id="cqv">1</span><button data-cq="1">+</button></div></div>' +
      (c.sold ? '<button class="btn btn-gold btn-block" style="margin-top:14px" disabled>نفذت الكمية</button>' : '<button class="btn btn-gold btn-block" style="margin-top:14px" data-cadd><i class="fas fa-cart-plus"></i> أضف للسلة</button>') +
      '<a class="btn btn-wa btn-block" style="margin-top:10px" target="_blank" rel="noopener" href="' + waLink('عايز أطلب: ' + c.name + ' (' + c.price + ' ' + CFG.currency + ')') + '"><i class="fab fa-whatsapp"></i> اطلب واتساب</a></div></div>');
    modalBox.onclick = function (e) {
      if (e.target.closest('[data-mclose]')) return closeModal();
      var d = e.target.closest('[data-cq]'); if (d) { q = Math.max(1, Math.min(99, q + +d.dataset.cq)); $('#cqv').textContent = q; return; }
      if (e.target.closest('[data-cadd]')) { addCopy(c, q); closeModal(); }
    };
  }
  function addCopy(c, q) {
    if (c.sold) { toast('نفذت الكمية حالياً', 'err'); return; }
    addItem({ key: 'c|' + c.name, kind: 'copy', title: c.name, detail: c.tier === 'hicopy' ? 'هاي كوبي' : 'كوبي', img: c.img, qty: q || 1 });
    toast('تمت إضافة «' + c.name + '» للسلة');
  }

  /* ---------- feature modals ---------- */
  var FEATS = [
    { t: 'زيوت عطرية عالية التركيز', d: 'نعتمد على زيوت عطرية فرنسية نقية بنسب تركيز عالية، وده اللي بيدّيك فوحان من أول رشّة وثبات بيستمر لساعات طويلة من غير ما الريحة تتغير أو تختفي بسرعة.' },
    { t: 'تركيبات مميزة وفريدة', d: 'بنشتغل على روائح مستوحاة من أشهر العطور العالمية، مع لمسة خاصة بتخلي بصمتك العطرية مميزة، وتلاقي عندنا اختيارات شرقية وغربية ومسكات لكل ذوق.' },
    { t: 'جودة عالية بسعر مناسب', d: 'الفخامة مش لازم تبقى غالية. بنقدملك جودة حقيقية بأسعار منطقية تناسب الجميع، مع تغليف شيك وضمان استبدال أو استرجاع لو في أي ملاحظة.' }
  ];

  /* ---------- tips data ---------- */
  var TIPS = [
    { i: 'fa-spray-can', t: 'أفضل الأماكن لرش البرفان', l: [['خلف الأذن', 'منطقة دافئة ومحمية من الاحتكاك، بتخلي العطر يفوح مع كل حركة رأس'], ['جانبى الرقبة', 'المنطقة الأساسية للفوحان؛ أي حد بيقرب منك هيشم العطر فوراً'], ['ثنية المرفق', 'منطقة بتتحرك كتير وبتولد حرارة، ممتازة لزيادة الثبات في الصيف']] },
    { i: 'fa-vial', t: 'الفرق بين أنواع العطور', l: [['العطر النقي', 'أعلى نسبة تركيز للزيوت لثبات يتخطى 8 ساعات في المناسبات'], ['ماء العطر', 'توازن مثالي بين الفوحان والسعر، الأنسب للاستخدام اليومي'], ['ماء التزيين', 'خفيف ومنعش لفترات النهار والرياضة، بيدّيك إحساس فورى بالنشاط']] },
    { i: 'fa-archive', t: 'كيف تحافظ على فخامة عطرك؟', l: [['الابتعاد عن الضوء', 'احفظ العطر بعيداً عن الشمس المباشرة لحماية جودته من الحرارة'], ['مكان بارد وجاف', 'يفضل داخل خزانة الملابس بعيداً عن رطوبة الحمام'], ['الإغلاق المحكم', 'اقفل الغطاء بعد الاستخدام لمنع أكسدة العطر وتطاير المواد الفواحة']] },
    { i: 'fa-clock', t: 'أسرار زيادة الثبات', l: [['ترطيب الجلد', 'استخدم مرطب عديم الرائحة قبل الرش، البشرة الرطبة بتثبت العطر أكتر'], ['تجنب الفرك', 'الاحتكاك بيكسر جزيئات الزيت وبيقلل مدة بقاء الرائحة'], ['مسافة الرش', 'حافظ على مسافة 15 سم لتوزيع الزيوت على مساحة أكبر']] },
    { i: 'fa-sun', t: 'كيف تختار عطرك المناسب؟', l: [['عطور الشتاء', 'ابحث عن النوتات الدافئة مثل العود والعنبر والفانيليا'], ['عطور الصيف', 'اختر الحمضيات أو المسك الأبيض أو نوتات البحر للانتعاش'], ['وقت التجربة', 'الصباح أفضل وقت لأن حاسة الشم تكون في قمة نشاطها']] },
    { i: 'fa-tshirt', t: 'العناية بملابسك', l: [['الأقمشة الحساسة', 'تجنب رش العطور المركزة على الحرير أو الأقمشة الفاتحة جداً'], ['تعطير الملابس', 'رش العطر من الداخل أو على الأطراف لبقاء الرائحة أياماً'], ['اختبار البقع', 'جرّب الرش على جزء غير ظاهر من القماش الجديد أولاً']] }
  ];

  /* ---------- static renders ---------- */
  function renderPage() {
    $('#perfCount').textContent = DATA.perfumes.length;
    $('#catGrid').innerHTML = DATA.categories.map(function (c) {
      return '<article class="cat reveal" data-ac="' + esc(c.accent) + '"><div class="cat-img"><img src="' + esc(c.img) + '" alt="' + esc(c.title) + '" loading="lazy"><span class="cat-cnt">' + c.items.length + ' عطر</span></div>' +
        '<div class="cat-body"><h3>' + esc(c.title) + '</h3><p>' + esc(c.desc) + '</p><button class="btn" data-cat="' + esc(c.id) + '">عرض الأنواع <i class="fas fa-arrow-left"></i></button></div></article>';
    }).join('');
    $('#offerGrid').innerHTML = CFG.offers.map(function (o) {
      return '<article class="offer reveal' + (o.popular ? ' pop' : '') + '">' + (o.popular ? '<span class="ribbon">الأكثر مبيعاً</span>' : '') +
        '<div class="ico"><i class="fas ' + esc(o.icon) + '"></i></div><h3>' + esc(o.name) + '</h3>' +
        '<div class="price"><b>' + o.price + '</b><small>' + CFG.currency + '</small>' + (o.oldPrice ? '<s>' + o.oldPrice + '</s>' : '') + '</div>' +
        (o.oldPrice ? '<span class="save-tag">وفّر ' + (o.oldPrice - o.price) + ' ' + CFG.currency + '</span>' : '') +
        '<ul>' + o.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
        '<button class="btn ' + (o.popular ? 'btn-gold' : 'btn-line') + ' btn-block" data-offer="' + esc(o.id) + '">اختر العرض</button></article>';
    }).join('');
    // sizes
    $('#sizeTabs').innerHTML = CFG.sizes.map(function (s, i) { return '<button class="tab' + (s.featured ? ' on' : '') + '" role="tab" data-size="' + s.ml + '">' + s.ml + ' مللى</button>'; }).join('');
    function sizePanel(ml) {
      var s = CFG.sizes.filter(function (x) { return x.ml === ml; })[0];
      $('#sizePanel').innerHTML = [['eco', 'العبوة الاقتصادية'], ['premium', 'العبوة الشيك + البوكس']].map(function (t) {
        var d = s[t[0]];
        return '<article class="size-card"><div class="pic"><img src="' + esc(d.img) + '" alt="' + ml + ' مللى ' + t[1] + '"></div><div class="in"><h4>' + ml + ' مللى — ' + t[1] + '</h4><div class="price"><b>' + d.price + '</b><small>' + CFG.currency + '</small></div>' +
          '<button class="btn btn-gold btn-block" data-size-add="s' + ml + '-' + t[0] + '"><i class="fas fa-cart-plus"></i> أضف للسلة</button></div></article>';
      }).join('');
    }
    var feat = CFG.sizes.filter(function (s) { return s.featured; })[0] || CFG.sizes[0]; sizePanel(feat.ml);
    $('#sizeTabs').onclick = function (e) { var t = e.target.closest('.tab'); if (!t) return; $$('.tab').forEach(function (x) { x.classList.toggle('on', x === t); }); sizePanel(+t.dataset.size); };
    $('#boliaRow').innerHTML = '<div class="bolia-title"><i class="fas fa-tint" style="color:var(--gold)"></i> عايز تجرّب الأول؟ البلي الزيتي</div>' + CFG.bolia.map(function (b) {
      return '<div class="bolia"><span>' + esc(b.label) + ' <b>' + b.price + '</b></span><button class="btn btn-line" style="padding:6px 16px" data-size-add="' + esc(b.id) + '">أضف</button></div>';
    }).join('');
    // copy cards
    function pcards(arr) {
      return arr.map(function (c) {
        return '<article class="pcard' + (c.sold ? ' is-sold' : '') + '"><div class="pic" data-copy="' + esc(c.name) + '"><img src="' + esc(c.img) + '" alt="' + esc(c.name) + '" loading="lazy"></div><div class="in"><h4>' + esc(c.name) + '</h4><div class="p">' + c.price + ' <small style="font-size:.7em;color:var(--mut)">' + CFG.currency + '</small></div>' +
          '<div class="row">' + (c.sold ? '<button class="btn btn-gold" disabled>نفذت الكمية</button>' : '<button class="btn btn-gold" data-copy-add="' + esc(c.name) + '"><i class="fas fa-cart-plus"></i> أضف</button>') + '<button class="btn btn-line" data-copy="' + esc(c.name) + '">تفاصيل</button></div></div></article>';
      }).join('');
    }
    $('#copyCar').innerHTML = pcards(COPY_ALL.filter(function (c) { return c.tier === 'copy'; }));
    $('#hiCar').innerHTML = pcards(COPY_ALL.filter(function (c) { return c.tier === 'hicopy'; }));
    // best
    $('#bestGrid').innerHTML = CFG.bestSellers.map(function (b, i) {
      return '<article class="best reveal' + (isSold(b.name) ? ' is-sold' : '') + '" tabindex="0" role="button" data-best="' + esc(b.name) + '" aria-label="اطلب ' + esc(b.name) + '"><span class="num">' + (isSold(b.name) ? 'نفذت الكمية' : '#' + (i + 1)) + '</span><img src="' + esc(b.img) + '" alt="' + esc(b.name) + '" loading="lazy"><div class="cap"><b>' + esc(b.name) + '</b><span><i class="fas fa-plus"></i></span></div></article>';
    }).join('');
    // tips
    $('#tipGrid').innerHTML = TIPS.map(function (t) {
      return '<article class="tip reveal"><div class="ti"><i class="fas ' + t.i + '"></i></div><h3>' + esc(t.t) + '</h3><ul>' + t.l.map(function (x) { return '<li><b>' + esc(x[0]) + ':</b> ' + esc(x[1]) + '</li>'; }).join('') + '</ul></article>';
    }).join('');
    // payments
    $('#payList').innerHTML = CFG.payments.map(function (p) {
      return '<div class="pay"><i class="fas ' + esc(p.icon || 'fa-wallet') + '"></i><div><small>' + esc(p.label) + '</small>' + (p.number ? '<b>' + esc(p.number) + '</b>' : '') + '</div>' + (p.number ? '<button class="copy-btn" data-copy-num="' + esc(p.number) + '"><i class="far fa-copy"></i> نسخ</button>' : '') + '</div>';
    }).join('');
    $('#waFab').href = waLink('السلام عليكم، عايز أستفسر عن عطور عطر الشرق'); $('#waFoot').href = waLink();
  }

  /* ---------- global delegation ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-cat]'))) return openCategory(b.dataset.cat);
    if ((b = t.closest('[data-offer]'))) return openOffer(b.dataset.offer);
    if ((b = t.closest('[data-size-add]'))) return openPicker({ opt: b.dataset.sizeAdd });
    if ((b = t.closest('[data-copy-add]'))) { var c = COPY_ALL.filter(function (x) { return x.name === b.dataset.copyAdd; })[0]; return c && addCopy(c, 1); }
    if ((b = t.closest('[data-copy]'))) return openCopy(b.dataset.copy);
    if ((b = t.closest('[data-best]'))) return openPicker({ name: b.dataset.best });
    if ((b = t.closest('[data-feat]'))) { var f = FEATS[+b.dataset.feat]; return openModal('<h3>' + esc(f.t) + '</h3><p style="color:var(--mut);margin:10px 0 20px">' + esc(f.d) + '</p><button class="btn btn-gold btn-block" data-mclose>تمام</button>'), void (modalBox.onclick = function (ev) { if (ev.target.closest('[data-mclose]')) closeModal(); }); }
    if ((b = t.closest('[data-car]'))) { var el = $('#' + b.dataset.car), w = (el.firstElementChild ? el.firstElementChild.offsetWidth + 20 : 270) * 2; return el.scrollBy({ left: +b.dataset.dir * w, behavior: reduce ? 'auto' : 'smooth' }); }
    if ((b = t.closest('[data-copy-num]'))) {
      var n = b.dataset.copyNum;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(n).then(function () { toast('تم نسخ الرقم ' + n); }, function () { toast('الرقم: ' + n); }); else toast('الرقم: ' + n);
      return;
    }
    if (t.closest('#cartBtn,#cartBar,[data-open-cart]')) return openDrawer('cart');
  });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.best')) { e.preventDefault(); openPicker({ name: e.target.dataset.best }); } });

  /* ---------- hero search ---------- */
  autocomplete($('#heroSearch'), $('#heroSearchInput'), function (n) { openPicker({ name: n }); });

  /* ---------- header / nav / scroll ---------- */
  var header = $('#header'), nav = $('#nav'), burger = $('#burger'), toTop = $('#toTop'), ring = $('#topRing');
  burger.addEventListener('click', function () { var o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle('stuck', y > 40); toTop.classList.toggle('show', y > 500);
    ring.style.strokeDashoffset = 126 - (h > 0 ? y / h : 0) * 126; ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- reveal / counters / bars / scrollspy ---------- */
  function animateNum(el) {
    var goal = +el.dataset.goal, t0 = null; if (reduce) { el.textContent = goal.toLocaleString('en-US'); return; }
    function step(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / 1800, 1); el.textContent = Math.floor(goal * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US'); if (p < 1) requestAnimationFrame(step); else el.textContent = goal.toLocaleString('en-US'); }
    requestAnimationFrame(step);
  }
  function observers() {
    if (!('IntersectionObserver' in window)) { $$('.reveal').forEach(function (x) { x.classList.add('in'); }); $$('.num').forEach(animateNum); $$('.bar').forEach(function (b) { $('i', b).style.width = b.dataset.v + '%'; }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: .12 });
    $$('.reveal').forEach(function (x, i) { x.style.transitionDelay = (i % 4) * 90 + 'ms'; io.observe(x); });
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting) return; var el = en.target; if (el.classList.contains('num')) animateNum(el); else $('i', el).style.width = el.dataset.v + '%'; io2.unobserve(el); }); }, { threshold: .4 });
    $$('.num,.bar').forEach(function (x) { io2.observe(x); });
    var links = $$('.nav a'), secs = links.map(function (a) { return $(a.getAttribute('href')); });
    var io3 = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { var i = secs.indexOf(en.target); links.forEach(function (l, j) { l.classList.toggle('on', i === j); }); } }); }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { s && io3.observe(s); });
  }
  // reveal for section headings and static blocks
  $$('.sec-head,.feat,.test,.steps li,.pay-box,.faq').forEach(function (x) { x.classList.add('reveal'); });

  /* ---------- typewriter ---------- */
  function typeWriter(el, speed, cb) {
    var text = el.textContent, i = 0; el.textContent = ''; el.style.visibility = 'visible';
    (function tick() { if (i < text.length) { el.textContent += text.charAt(i++); setTimeout(tick, speed); } else if (cb) cb(); })();
  }
  window.addEventListener('load', function () {
    if (reduce) return;
    var h = $('#typewriter-h1'), p = $('#typewriter-p');
    typeWriter(h, 70, function () { typeWriter(p, 14); });
  });

  /* ---------- sync between tabs ---------- */
  window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); renderBadge(); if (drawer.classList.contains('open')) renderDrawer(); } });

  /* ---------- بيانات لوحة التحكم (Firebase) ---------- */
  function num(x) { return x !== '' && x != null && !isNaN(x) && +x >= 0; }
  var lastSig = '';
  function applyCloud(d, skipRender) {
    if (!d) return;
    var sig = JSON.stringify(d); if (sig === lastSig) return; lastSig = sig;
    var st = d.settings;
    if (d.perfumes && d.perfumes.length) {
      setCatalog(d.perfumes);
      DATA.categories.forEach(function (c) { c.items = d.perfumes.filter(function (e) { return e.c === c.id; }).map(function (e) { return e.n; }); });
    }
    if (d.copy && d.copy.length) setCopy(d.copy.map(function (c) { return { name: c.name, img: c.img, price: +c.price || 0, desc: c.desc || '', tier: c.tier === 'hicopy' ? 'hicopy' : 'copy', sold: !!c.soldOut }; }));
    if (st) {
      if (st.sizes) CFG.sizes.forEach(function (z) { var v = st.sizes[z.ml]; if (v) { if (num(v.eco)) z.eco.price = +v.eco; if (num(v.premium)) z.premium.price = +v.premium; } });
      if (st.bolia) CFG.bolia.forEach(function (b) { if (num(st.bolia[b.id])) b.price = +st.bolia[b.id]; });
      if (st.offers) CFG.offers.forEach(function (o) { var v = st.offers[o.id]; if (v) { if (num(v.price)) o.price = +v.price; if (v.oldPrice !== '' && v.oldPrice != null && !isNaN(v.oldPrice)) o.oldPrice = +v.oldPrice; } });
      if (num(st.shippingFee)) CFG.shippingFee = +st.shippingFee;
      if (num(st.freeShippingFrom)) CFG.freeShippingFrom = +st.freeShippingFrom;
      buildOptions(); announce(st);
    }
    cart = cart.filter(valid); save();
    if (skipRender) return;
    renderPage(); $$('.reveal').forEach(function (x) { x.classList.add('in'); });
    renderBadge(); renderDrawer();
  }
  function announce(st) {
    var el = $('#announce'); if (!el) return;
    var on = st && st.announceOn && st.announcement;
    el.hidden = !on; if (!on) { document.body.classList.remove('has-ann'); return; }
    $('#announceText').textContent = st.announcement; document.body.classList.add('has-ann');
    document.documentElement.style.setProperty('--ann', el.offsetHeight + 'px');
  }

  /* ---------- init ---------- */
  load();
  var cc = window.ATR_CLOUD && ATR_CLOUD.enabled ? ATR_CLOUD.cached() : null;
  if (cc) applyCloud(cc.d, true);           /* نطبّق آخر نسخة محفوظة قبل أول رسم: بدون وميض ولا إعادة رسم */
  renderPage(); renderBadge(); observers(); setTimeout(flushPending, 3000);
  function whenIdle(fn) {
    function go() { (window.requestIdleCallback || function (f) { setTimeout(f, 800); })(fn, { timeout: 4000 }); }
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
  /* Firebase يتحمّل بعد اكتمال الصفحة فقط، وفقط لو الكاش قديم أو غير موجود */
  if (window.ATR_CLOUD && ATR_CLOUD.enabled && (!cc || cc.stale)) whenIdle(function () { ATR_CLOUD.load().then(applyCloud).catch(function () { }); });
  /* الفيديو: بعد التحميل، وعلى الشاشات الكبيرة فقط وبدون توفير بيانات */
  whenIdle(function () {
    var v = $('#heroVideo'), sv = navigator.connection && navigator.connection.saveData;
    if (!v || reduce || sv || window.innerWidth < 900) return;
    v.src = v.dataset.src; v.play().catch(function () { });
  });
  window.ATR = { openPicker: openPicker, cart: function () { return cart.slice(); }, subtotal: subtotal };
})();
