/* Bottone fisso in basso sul telefono: sparisce quando il primo bottone o la prenotazione sono in vista. */
(function () {
  var fisso = document.querySelector('.bottone-fisso'), book = document.getElementById('book');
  if (fisso && book && window.IntersectionObserver) {
    var hero = document.querySelector('.hero .bottone');
    var vis = {hero: true, book: false};
    var o = new IntersectionObserver(function (v) {
      v.forEach(function (e) { vis[e.target === book ? 'book' : 'hero'] = e.isIntersecting; });
      fisso.classList.toggle('via', vis.hero || vis.book);
    });
    o.observe(book); if (hero) o.observe(hero);
  }
})();

/* Date del workshop: prezzo e posti per ogni data. In anteprima i posti presi sono d'esempio. */
(function () {
  var DATE = [
    {id: '2027-01-31', inizio: '2027-01-31T18:30:00+01:00', posti: 10, presi: 4},
    {id: '2027-02-28', inizio: '2027-02-28T18:30:00+01:00', posti: 10, presi: 1}
  ];
  var TESTO = 'Hold to choose <i>→</i>';
  var WAITLIST = /[?&]accesso=/.test(location.search); /* il link personale della mail; online lo verifica il CRM */
  var el = document.getElementById('date'); if (!el) return;
  var fusoUtente = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  function f(d, o) { return new Intl.DateTimeFormat('en-GB', o).format(d); }
  function ora(d, tz) { return new Intl.DateTimeFormat('en-US', {hour: 'numeric', minute: '2-digit', timeZone: tz}).format(d); }
  /* Prezzi (Mattia 20/12): pieno €169; early bird €149 fino al 10 gennaio 2027; waitlist €135. Online li decide il CRM. */
  var FINE_EARLY = new Date('2027-01-10T23:59:59+01:00');
  function prezzo(x) {
    if (WAITLIST) return {ora: 135, prima: 169, nota: 'Waitlist price, valid for 48 hours'};
    if (new Date() <= FINE_EARLY) return {ora: 149, prima: 169, nota: 'Early bird until 10 January'};
    return {ora: 169, nota: ''};
  }
  el.innerHTML = DATE.map(function (x) {
    var d = new Date(x.inizio), restano = x.posti - x.presi, p = prezzo(x), finito = restano <= 0;
    var cet = ora(d, 'Europe/Rome') + ' CET';
    var mio = fusoUtente && fusoUtente !== 'Europe/Rome' ? ' · ' + ora(d, fusoUtente) + ' your time' : '';
    return '<li class="' + (finito ? 'finita' : '') + '" data-id="' + x.id + '">' +
      '<span class="data-quando">' + f(d, {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome'}) +
      '<small>' + cet + mio + ' · 90 min</small></span>' +
      '<span class="data-prezzo">' + (finito ? '' : (p.prima ? '<s>€' + p.prima + '</s> ' : '') + '€' + p.ora + '<small>' + p.nota + '</small>') + '</span>' +
      (finito ? '<a class="bottone chiaro" href="../../waitlist/#join">Join the waitlist <i>→</i></a>'
              : '<button class="bottone scegli" type="button" aria-expanded="false">' + TESTO + '</button>') +
      '<div class="posti" style="--fatto:' + Math.round(x.presi / x.posti * 100) + '%"><i></i></div>' +
      '<p class="posti-testo">' + (finito ? 'Sold out' : restano + (restano === 1 ? ' place' : ' places') + ' left of ' + x.posti) + '</p>' +
      '<div class="pagamento" hidden><p class="riepilogo-breve">' + f(d, {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome'}) + ' · ' + cet + ' · <b>€' + p.ora + '</b></p>' +
      '<div class="pagamento-stripe"></div></div>' +
      '</li>';
  }).join('') +
    /* one to one con Emi, €249: si paga qui, il giorno lo fissano insieme per email */
    '<li class="uno" data-id="one-to-one">' +
      '<span class="data-quando">One to one with Emi<small>Private, live online · 90 min · on a date that suits you</small></span>' +
      '<span class="data-prezzo">€249<small>Emi will write to you to set the day</small></span>' +
      '<button class="bottone scegli" type="button" aria-expanded="false">' + TESTO + '</button>' +
      '<div class="pagamento" hidden><p class="riepilogo-breve">One to one with Emi · <b>€249</b></p>' +
      '<div class="pagamento-stripe"></div></div>' +
    '</li>';
  /* scegli una data: si apre il pagamento sotto, le altre si attenuano */
  function apri(b) {
    var li = b.closest('li'), aperta = li.classList.contains('scelta');
    [].forEach.call(el.children, function (x) {
      x.classList.remove('scelta'); x.querySelector('.pagamento').hidden = true;
      var bb = x.querySelector('.scegli'); if (bb) { bb.setAttribute('aria-expanded', 'false'); bb.innerHTML = TESTO; }
    });
    el.classList.toggle('con-scelta', !aperta);
    if (!aperta) {
      li.classList.add('scelta'); li.querySelector('.pagamento').hidden = false;
      b.setAttribute('aria-expanded', 'true'); b.innerHTML = 'Close';
      paga(li);
    } else chiudiPagamento();
  }

  /* Pagamento Stripe dentro la pagina: il CRM prepara la sessione col prezzo giusto, Stripe disegna il modulo. */
  var CRM = (document.querySelector('meta[name="emi-crm"]') || {}).content || 'https://emi-crm.onrender.com';
  var provaCrm = new URLSearchParams(location.search).get('crm');
  if (provaCrm && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(provaCrm)) CRM = provaCrm;
  var accesso = new URLSearchParams(location.search).get('accesso') || '';
  var attivo = null, giro = 0;
  function carica(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  /* Stripe.js attuale (dal 2026 createEmbeddedCheckoutPage); se non carica, la versione v3 */
  function stripeJs() {
    if (window.Stripe) return Promise.resolve();
    return carica('https://js.stripe.com/endive/stripe.js').catch(function () { return carica('https://js.stripe.com/v3/'); });
  }
  function chiudiPagamento() { giro++; if (attivo) { try { attivo.destroy(); } catch (e) {} attivo = null; } }
  function paga(li) {
    chiudiPagamento();
    var mio = giro, box = li.querySelector('.pagamento-stripe');
    box.innerHTML = '<p class="pagamento-stato">Loading secure payment…</p>';
    var risposta = fetch(CRM.replace(/\/$/, '') + '/api/checkout', {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({data: li.getAttribute('data-id'), accesso: accesso})})
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.messaggio || ''); return j; }); });
    Promise.all([risposta, stripeJs()]).then(function (v) {
      if (mio !== giro) return;
      var j = v[0];
      var st = Stripe(j.chiave), opzioni = {fetchClientSecret: function () { return Promise.resolve(j.client_secret); }};
      return Promise.resolve(st.createEmbeddedCheckoutPage ? st.createEmbeddedCheckoutPage(opzioni) : st.initEmbeddedCheckout(opzioni))
        .then(function (c) {
          if (mio !== giro) { try { c.destroy(); } catch (e) {} return; }
          box.innerHTML = ''; attivo = c; c.mount(box);
        });
    }).catch(function (e) {
      if (mio !== giro) return;
      box.innerHTML = '<p class="pagamento-stato errore">' + ((e && e.message && !(e instanceof TypeError)) ? e.message : 'Payment could not start.') +
        ' Please try again in a minute, or write to <a href="mailto:emi@emibiolab.com">emi@emibiolab.com</a>.</p>';
    });
  }
  /* tieni premuto: il bottone si riempie di rosa, poi vibra (Android) e si apre il pagamento.
     Da tastiera (Invio) si apre subito. Su iPhone la vibrazione non c'è: Safari non la permette. */
  var TEMPO = 650, timer = null, appena = false;
  el.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.scegli'); if (!b || b.getAttribute('aria-expanded') === 'true') return;
    b.classList.remove('lascia'); void b.offsetWidth; b.classList.add('premuto');
    timer = setTimeout(function () {
      timer = null; b.classList.remove('premuto'); b.classList.add('fatto');
      if (navigator.vibrate) navigator.vibrate([18, 40, 28]);
      setTimeout(function () { b.classList.remove('fatto'); apri(b); }, 180);
      appena = true;
    }, TEMPO);
  });
  function lascia(e) {
    if (!timer) return; clearTimeout(timer); timer = null;
    var b = el.querySelector('.scegli.premuto'); if (!b) return;
    b.classList.remove('premuto'); b.classList.add('lascia');
    /* lasciato troppo presto: lo diciamo sul bottone */
    b.innerHTML = 'Keep holding <i>→</i>';
    clearTimeout(b._t); b._t = setTimeout(function () { if (b.getAttribute('aria-expanded') !== 'true') b.innerHTML = TESTO; }, 1400);
  }
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { el.addEventListener(t, lascia); });
  el.addEventListener('contextmenu', function (e) { if (e.target.closest('.scegli')) e.preventDefault(); });
  el.addEventListener('click', function (e) {
    var b = e.target.closest('.scegli'); if (!b) return;
    if (appena) { appena = false; return; }
    /* Invio da tastiera (detail 0) oppure "Close": subito */
    if (e.detail === 0 || b.getAttribute('aria-expanded') === 'true') apri(b);
  });

  /* ritorno da Stripe dopo il pagamento */
  if (/[?&]pagato=/.test(location.search)) {
    var g = document.getElementById('pagato');
    if (g && /[?&]tipo=uno/.test(location.search)) {
      g.querySelector('.lead').textContent = 'Thank you, your one to one is booked.';
      g.querySelector('.testo').innerHTML = 'Emi will write to you within two days to choose the date together. Any question: <a href="mailto:emi@emibiolab.com">emi@emibiolab.com</a>';
    }
    if (g) { g.hidden = false; el.hidden = true; setTimeout(function () { g.scrollIntoView({block: 'center'}); }, 300); }
  }
})();

/* Striscia: scendendo con la pagina le foto scorrono di lato. I video partono solo quando si vedono. */
(function () {
  var sez = document.querySelector('.striscia'), bin = sez && sez.querySelector('.striscia-binario');
  if (!sez || !bin) return;
  var vids = [].slice.call(sez.querySelectorAll('video'));
  function avvia(v) { if (!v.src) v.src = v.getAttribute('data-src'); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (window.IntersectionObserver) {
    var o = new IntersectionObserver(function (vv) {
      vv.forEach(function (e) { if (e.isIntersecting) avvia(e.target); else if (e.target.src) e.target.pause(); });
    }, {rootMargin: '0px 200px'});
    vids.forEach(function (v) { o.observe(v); });
  } else vids.forEach(avvia);
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var attesa = false;
  function muovi() {
    attesa = false;
    var r = sez.getBoundingClientRect(), corsa = sez.offsetHeight - innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / (corsa || 1)));
    var extra = Math.max(0, bin.scrollWidth - innerWidth);
    bin.style.transform = 'translate3d(' + (-p * extra).toFixed(1) + 'px,0,0)';
  }
  addEventListener('scroll', function () { if (!attesa) { attesa = true; requestAnimationFrame(muovi); } }, {passive: true});
  addEventListener('resize', muovi); muovi();
})();
