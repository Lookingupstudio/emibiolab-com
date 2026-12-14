/* Dettagli del sito nuovo sulla waitlist: luci, titolo che si accende, sezioni e fili che entrano. Vedi css/dettagli.css. */
(function () {
  var h = document.documentElement;
  var luci = document.createElement('div');
  luci.className = 'luci'; luci.setAttribute('aria-hidden', 'true'); luci.innerHTML = '<div></div>';
  document.body.insertBefore(luci, document.body.firstChild);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver) return;

  var h1 = document.querySelector('.hero h1');
  if (h1 && !h1.children.length) {
    var testo = h1.textContent.trim(), n = 0;
    h1.setAttribute('aria-label', testo);
    h1.innerHTML = testo.split(' ').map(function (p) {
      return '<span class="parola" aria-hidden="true">' + p.split('').map(function (c) {
        return '<i class="lettera" style="--i:' + (n++) + '">' + c + '</i>';
      }).join('') + '</span>';
    }).join(' ');
  }

  var oss = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('visto'); oss.unobserve(v.target); } });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.blocco, .galleria').forEach(function (el) { el.classList.add('entra'); oss.observe(el); });
  h.classList.add('anima');
  requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add('pronto'); }); });
})();
