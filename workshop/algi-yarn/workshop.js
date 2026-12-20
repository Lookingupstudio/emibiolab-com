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
  var WAITLIST = /[?&]accesso=/.test(location.search); /* il link personale della mail; online lo verifica il CRM */
  var el = document.getElementById('date'); if (!el) return;
  var fusoUtente = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  function f(d, o) { return new Intl.DateTimeFormat('en-GB', o).format(d); }
  function ora(d, tz) { return new Intl.DateTimeFormat('en-US', {hour: 'numeric', minute: '2-digit', timeZone: tz}).format(d); }
  function prezzo(x) {
    var restano = x.posti - x.presi;
    if (WAITLIST) return {ora: 135, nota: 'Waitlist price, valid for 48 hours'};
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
      '<span class="data-prezzo">' + (finito ? '' : '€' + p.ora + '<small>' + p.nota + '</small>') + '</span>' +
      (finito ? '<a class="bottone chiaro" href="../../waitlist/#join">Join the waitlist <i>→</i></a>'
              : '<button class="bottone scegli" type="button" aria-expanded="false">Choose <i>→</i></button>') +
      '<div class="posti" style="--fatto:' + Math.round(x.presi / x.posti * 100) + '%"><i></i></div>' +
      '<p class="posti-testo">' + (finito ? 'Sold out' : restano + (restano === 1 ? ' place' : ' places') + ' left of ' + x.posti) + '</p>' +
      '<div class="pagamento" hidden><p class="pagamento-riepilogo">Algi Yarn Online Workshop · ' + f(d, {day: 'numeric', month: 'long', timeZone: 'Europe/Rome'}) + ' · €' + p.ora + '</p>' +
      '<div class="pagamento-stripe"><span class="segnaposto">Stripe payment form appears here (email, card, Apple Pay, Google Pay)</span></div></div>' +
      '</li>';
  }).join('');
  /* scegli una data: si apre il pagamento sotto, le altre si attenuano */
  el.addEventListener('click', function (e) {
    var b = e.target.closest('.scegli'); if (!b) return;
    var li = b.closest('li'), aperta = li.classList.contains('scelta');
    [].forEach.call(el.children, function (x) {
      x.classList.remove('scelta'); x.querySelector('.pagamento').hidden = true;
      var bb = x.querySelector('.scegli'); if (bb) { bb.setAttribute('aria-expanded', 'false'); bb.innerHTML = 'Choose <i>→</i>'; }
    });
    el.classList.toggle('con-scelta', !aperta);
    if (!aperta) {
      li.classList.add('scelta'); li.querySelector('.pagamento').hidden = false;
      b.setAttribute('aria-expanded', 'true'); b.innerHTML = 'Close';
    }
  });
  /* il prezzo di oggi anche in alto */
  var p0 = prezzo(DATE[0]), top = document.querySelector('.info .prezzo-ora');
  if (top) top.textContent = '€' + p0.ora;
})();
