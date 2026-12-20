/* Waitlist workshop online: invio al CRM di Emi (POST /api/moduli/lista).
   Il CRM su Render gratuito puo' metterci 20-30 secondi a svegliarsi: il bottone mostra "Sending..."
   e dopo qualche secondo un avviso gentile; oltre i 60 secondi si mostra l'errore.
   Prova in locale: index.html?crm=http://127.0.0.1:5000 (accetta solo indirizzi locali). */
(function () {
  var form = document.getElementById('modulo');
  if (!form) return;
  var stato = document.getElementById('stato');
  var grazie = document.getElementById('grazie');
  var bottone = form.querySelector('.bottone');
  var testoBottone = bottone.querySelector('.bottone-testo');
  var testoOriginale = testoBottone.textContent;

  var base = (document.querySelector('meta[name="emi-crm"]') || {}).content || 'https://emi-crm.onrender.com';
  var prova = new URLSearchParams(location.search).get('crm');
  if (prova && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(prova)) base = prova;
  var indirizzo = base.replace(/\/$/, '') + '/api/moduli/lista';

  var EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var ERRORE = 'Something went wrong and you are not on the list yet. Please try again in a minute, or write to emi@emibiolab.com.';

  function mostra(testo, errore) {
    stato.textContent = testo || '';
    stato.classList.toggle('errore', !!errore);
  }

  function segna(el, male) { el.classList.toggle('errore', male); el.setAttribute('aria-invalid', male ? 'true' : 'false'); }

  function attesa(si) {
    bottone.disabled = si;
    bottone.classList.toggle('attesa', si);
    testoBottone.textContent = si ? 'Sending' : testoOriginale;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = form.nome, email = form.email, consenso = form.consenso;
    var emailPulita = email.value.trim().toLowerCase();
    var problemi = [];
    segna(nome, !nome.value.trim()); if (!nome.value.trim()) problemi.push('your first name');
    segna(email, !EMAIL_OK.test(emailPulita)); if (!EMAIL_OK.test(emailPulita)) problemi.push('a valid email');
    consenso.closest('.consenso').classList.toggle('errore', !consenso.checked);
    if (!consenso.checked) problemi.push('your consent to join the waitlist');
    if (problemi.length) {
      mostra('Please add ' + problemi.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.', true);
      (form.querySelector('.errore input, input.errore') || nome).focus();
      return;
    }

    var dati = new URLSearchParams();
    dati.set('nome', nome.value.trim());
    dati.set('email', emailPulita);
    dati.set('canale', form.canale.value);
    dati.set('waitlist', form.waitlist.value);
    dati.set('paese', form.paese.value.trim());
    var quando = form.querySelector('input[name="quando"]:checked');
    var esperienza = form.querySelector('input[name="esperienza"]:checked');
    dati.set('quando', quando ? quando.value : '');
    dati.set('esperienza', esperienza ? esperienza.value : '');
    var altri = form.querySelector('input[name="altri"]:checked');
    dati.set('altri', altri ? altri.value : '');
    dati.set('consenso', '1');
    dati.set('newsletter', form.newsletter.checked ? '1' : '');
    dati.set('sito_web', form.sito_web.value);

    attesa(true);
    mostra('');
    var lento = setTimeout(function () {
      mostra('Still sending, it can take up to half a minute. Please keep this page open.');
    }, 5000);
    var controllo = window.AbortController ? new AbortController() : null;
    var limite = setTimeout(function () { if (controllo) controllo.abort(); }, 60000);

    fetch(indirizzo, { method: 'POST', body: dati, signal: controllo ? controllo.signal : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { codice: r.status, ok: r.ok && j.ok }; });
      })
      .then(function (r) {
        if (r.ok) {
          form.hidden = true;
          var t = document.getElementById('modulo-titolo'); if (t) t.hidden = true;
          grazie.hidden = false;
          document.dispatchEvent(new Event('emi:iscritto'));
          grazie.focus();
          grazie.scrollIntoView({ block: 'center' });
          return;
        }
        if (r.codice === 400) mostra('Please check your email address and the consent box, then try again.', true);
        else if (r.codice === 429) mostra('Too many attempts from this connection. Please try again in a few minutes.', true);
        else mostra(ERRORE, true);
      })
      .catch(function () { mostra(ERRORE, true); })
      .then(function () { clearTimeout(lento); clearTimeout(limite); if (!grazie.hidden) return; attesa(false); });
  });

  // bottone fisso sul telefono: si vede solo quando né il bottone in alto né il modulo sono sullo schermo
  var fisso = document.querySelector('.bottone-fisso');
  var visibili = new Set();
  if (fisso && window.IntersectionObserver) {
    var guarda = [document.querySelector('.hero .bottone'), document.getElementById('join')];
    var oss = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) { if (v.isIntersecting) visibili.add(v.target); else visibili.delete(v.target); });
      fisso.classList.toggle('via', visibili.size > 0);
    });
    guarda.forEach(function (el) { if (el) oss.observe(el); });
  } else if (fisso) fisso.classList.add('via');

  // se si corregge un campo, si toglie il segno di errore
  form.addEventListener('input', function (e) {
    if (e.target.classList.contains('errore')) segna(e.target, false);
    if (e.target.name === 'consenso') e.target.closest('.consenso').classList.remove('errore');
  });
})();
