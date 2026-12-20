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
