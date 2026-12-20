/* Statistiche della pagina, senza cookie: un messaggio al CRM quando si apre la pagina
   e uno quando si chiude o si nasconde (tempo passato sulla pagina, fin dove si e' scesi,
   bottoni premuti, iscrizione). Niente nomi, niente email, niente IP salvati. */
(function () {
  if (navigator.doNotTrack === '1' || /[?&]nostat/.test(location.search)) return;
  var base = (document.querySelector('meta[name="emi-crm"]') || {}).content || 'https://emi-crm.onrender.com';
  var prova = new URLSearchParams(location.search).get('crm');
  if (prova && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(prova)) base = prova;
  var indirizzo = base.replace(/\/$/, '') + '/api/visita';

  var s = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  var par = new URLSearchParams(location.search);
  var visibile = document.visibilityState === 'visible' ? Date.now() : 0, tempo = 0;
  var scroll = 0, zona = 'inizio', cliccato = false, iscritto = false;

  function manda(dati) {
    dati.s = s;
    var corpo = JSON.stringify(dati);
    if (navigator.sendBeacon && navigator.sendBeacon(indirizzo, new Blob([corpo], { type: 'text/plain' }))) return;
    try { fetch(indirizzo, { method: 'POST', body: corpo, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  }

  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  manda({ tipo: 'apertura', u: location.pathname, r: document.referrer,
          da: par.get('da') || par.get('utm_source') || '', cmp: par.get('utm_campaign') || '', tz: tz });

  // fin dove si scende (in % della pagina) e ultima sezione raggiunta
  var sezioni = [].slice.call(document.querySelectorAll('main > section, footer'));
  function nome(el) {
    if (el.tagName === 'FOOTER') return 'fondo';
    if (el.classList.contains('hero')) return 'inizio';
    if (el.classList.contains('galleria')) return 'galleria';
    var h = el.querySelector('h2[id]');
    return h ? h.id.replace(/-titolo$/, '') : '';
  }
  function guarda() {
    var alto = document.documentElement.scrollHeight - innerHeight;
    var p = alto > 0 ? Math.round(scrollY / alto * 100) : 100;
    if (p > scroll) scroll = Math.min(100, p);
    for (var i = sezioni.length - 1; i >= 0; i--) {
      if (sezioni[i].getBoundingClientRect().top < innerHeight * 0.6) {
        var n = nome(sezioni[i]);
        if (n && sezioni.indexOf(sezioni[i]) >= sezioni.map(nome).indexOf(zona)) zona = n;
        break;
      }
    }
  }
  var attesa = 0;
  addEventListener('scroll', function () { if (!attesa) attesa = setTimeout(function () { attesa = 0; guarda(); }, 200); },
                   { passive: true });
  guarda();

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a[href="#join"]')) cliccato = true;
  });
  // modulo.js avvisa quando l'iscrizione va a buon fine
  document.addEventListener('emi:iscritto', function () { iscritto = true; fine(); });

  function fine() {
    if (visibile) { tempo += Date.now() - visibile; visibile = document.visibilityState === 'visible' ? Date.now() : 0; }
    guarda();
    manda({ tipo: 'fine', t: Math.round(tempo / 1000), p: scroll, z: zona, c: cliccato ? 1 : 0, i: iscritto ? 1 : 0 });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') fine();
    else visibile = Date.now();
  });
  addEventListener('pagehide', fine);
})();
