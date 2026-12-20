/* Video dall'alga al gomitolo che avanza con lo scroll (457 fotogrammi webp).
   I fotogrammi si caricano a ondate: prima uno ogni 8, poi si riempiono i buchi. */
(function () {
  var sez = document.querySelector('.viaggio'), tela = document.querySelector('.viaggio-tela');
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
  if (!sez || !tela) return;
  var TOT = +tela.dataset.totale, ctx = tela.getContext('2d'), fot = [], ultimo = -1, attuale = 0;
  function nome(i) { return tela.dataset.frame.replace('{n}', ('00' + (i + 1)).slice(-3)); }
  var ordine = [], visto = {};
  [8, 4, 2, 1].forEach(function (p) { for (var i = 0; i < TOT; i += p) if (!visto[i]) { visto[i] = 1; ordine.push(i); } });
  var attivi = 0, pos = 0;
  function prossimo() {
    while (attivi < 6 && pos < ordine.length) (function (i) {
      var im = new Image(); attivi++;
      im.onload = function () { fot[i] = im; attivi--; ultimo = -1; prossimo(); };
      im.onerror = function () { attivi--; prossimo(); };
      im.src = nome(i);
    })(ordine[pos++]);
  }
  /* i fotogrammi partono dopo il resto della pagina (foto e testi prima) */
  function via() { setTimeout(prossimo, 600); }
  if (document.readyState === 'complete') via(); else addEventListener('load', via);
  function dim() { var r = Math.min(window.devicePixelRatio || 1, 2); tela.width = Math.round(tela.clientWidth * r); tela.height = Math.round(tela.clientHeight * r); ultimo = -1; }
  dim(); addEventListener('resize', dim);
  function disegna(p) {
    var t = Math.round(p * (TOT - 1)); if (t === ultimo) return;
    var im = null; for (var d = 0; d < TOT; d++) { if (fot[t - d]) { im = fot[t - d]; break; } if (fot[t + d]) { im = fot[t + d]; break; } }
    if (!im) return; ultimo = t;
    var W = tela.width, H = tela.height;
    var s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    var w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  function giro() {
    var r = sez.getBoundingClientRect(), tot = r.height - innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / (tot || 1)));
    attuale += (p - attuale) * .16;
    disegna(attuale);
    requestAnimationFrame(giro);
  }
  requestAnimationFrame(giro);
})();
