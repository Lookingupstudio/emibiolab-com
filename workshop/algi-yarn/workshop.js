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
  function prezzo(x) {
    var restano = x.posti - x.presi;
    if (WAITLIST) return {ora: 135, prima: 149, nota: 'Waitlist price, valid for 48 hours'};
    if (restano <= 2) return {ora: 169, nota: 'Last ' + restano + (restano === 1 ? ' place' : ' places')};
    return {ora: 149, nota: 'Next: €169 for the last 2 places'};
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
      '<div class="pagamento" hidden><p class="pagamento-riepilogo">Algi Yarn Online Workshop · ' + f(d, {day: 'numeric', month: 'long', timeZone: 'Europe/Rome'}) + ' · €' + p.ora + '</p>' +
      '<div class="pagamento-stripe"><span class="segnaposto">Stripe payment form appears here (email, card, Apple Pay, Google Pay)</span></div></div>' +
      '</li>';
  }).join('');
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
    }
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
  /* il prezzo di oggi anche in alto */
  var p0 = prezzo(DATE[0]), top = document.querySelector('.info .prezzo-ora');
  if (top) top.textContent = '€' + p0.ora;
})();
