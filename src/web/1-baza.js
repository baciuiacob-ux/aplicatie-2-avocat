/* Temelia paginii: șabloane cu protejarea textului, legătura cu serverul, ferestre, mesaje. */

var S = null;                       /* starea primită de la server */
var DEMO = window.DEMO_DOSARE || null;

function brut(s) { return { h: s }; }
function h(p) {
  var o = p[0];
  for (var i = 1; i < arguments.length; i++) o += pune(arguments[i]) + p[i];
  return brut(o);
}
function pune(v) {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (Array.isArray(v)) return v.map(pune).join('');
  return v.h !== undefined ? v.h : esc(v);
}
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

var ICOANE = {
  azi: '<path d="M4 11.5 12 5l8 6.5V20H4zM9.5 20v-5h5v5"/>', confirmat: '<path d="M4 5h11l5 5v9H4zM8 13l2.5 2.5L15 11"/>',
  clienti: '<circle cx="9" cy="8" r="3.4"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6M16 5.2a3.4 3.4 0 0 1 0 5.8M18 14.6c1.900 1 3 2.900 3 5.400"/>',
  dosare: '<path d="M3 6h6l2 2.500h10V19H3zM3 11h18"/>', termene: '<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7"/>',
  sarcini: '<path d="m4 7 1.800 1.800L9 5.500M4 16l1.800 1.800L9 14.500M12.500 7.500H20M12.500 16.500H20"/>',
  import: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M4 19.500h16"/>', setari: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  cauta: '<circle cx="11" cy="11" r="6"/><path d="m15.500 15.500 4.500 4.500"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  mai: '<path d="M4 7h16M4 12h16M4 17h16"/>', inapoi: '<path d="M14.500 6 8.500 12l6 6"/>', nota: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8.500 9h7M8.500 12.500h4"/>'
};
function ic(n) { return brut('<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + ICOANE[n] + '</svg>'); }
var SIGLA = brut('<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 7h10l3 4h13v16H3z" fill="#ffc933"/><path d="M3 14h26v13H3z" fill="#fff"/><path d="m11 20 3.500 3.500L21.500 17" fill="none" stroke="#5a1226" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>');

/* Memoria browserului: doar comodități și ciorne; poate lipsi. */
function tine(k, v) { try { if (v === null) localStorage.removeItem('dosare:' + k); else localStorage.setItem('dosare:' + k, JSON.stringify(v)); } catch (e) { /* fără memorie locală */ } }
function tinut(k, im) { try { var v = localStorage.getItem('dosare:' + k); return v === null ? im : JSON.parse(v); } catch (e) { return im; } }

function server(metoda, date) {
  return new Promise(function (bine, rau) {
    function gata(t) {
      var r;
      try { r = JSON.parse(t); } catch (e) { return rau(new Error('Răspuns neașteptat de la server.')); }
      if (!r.ok) return rau(new Error(r.eroare));
      if (r.r && r.r.stare && r.r.stare.clienti) { S = r.r.stare; deseneaza(); bine(r.r.r); } else bine(r.r);
    }
    var text = JSON.stringify(date || {});
    if (DEMO) return setTimeout(function () { gata(DEMO.api(metoda, text)); }, 60);
    google.script.run.withSuccessHandler(gata).withFailureHandler(function (e) {
      rau(new Error(/network|connection|conex/i.test(e && e.message) || !navigator.onLine ? 'Nu există legătură la internet. Încearcă din nou.' : (e && e.message) || 'Serverul nu a răspuns.'));
    }).api(metoda, text);
  });
}

/* O acțiune cu butonul blocat cât timp lucrează și mesaj la final. */
function fa(metoda, date, mesaj, buton) {
  if (buton) { if (buton.disabled) return Promise.reject(new Error('')); buton.disabled = true; }
  return server(metoda, date).then(function (r) { if (mesaj) spune(mesaj); return r; }, function (e) { spune(e.message, { eroare: true }); throw e; })
    .finally(function () { if (buton) buton.disabled = false; });
}
function tacut() { /* eroarea a fost deja arătată */ }

function spune(t, o) {
  o = o || {};
  if (!t) return;
  var m = document.createElement('div');
  m.className = 'msg' + (o.eroare ? ' e' : '');
  m.setAttribute('role', o.eroare ? 'alert' : 'status');
  m.textContent = t;
  if (o.buton) {
    var b = document.createElement('button');
    b.textContent = o.buton; b.onclick = function () { m.remove(); o.cand(); };
    m.appendChild(b);
  }
  var loc = $('dialog[open] .mesajeF') || $('#mesaje');
  loc.appendChild(m);
  setTimeout(function () { m.remove(); }, o.eroare || o.buton ? 8000 : 3500);
}

/* Ferestre. „butoane”: [[text, clasă, funcție(date, buton, fereastră)]] */
function fereastra(titlu, corp, butoane, o) {
  o = o || {};
  var d = document.createElement('dialog');
  if (o.lat) d.className = 'lat2';
  d.setAttribute('aria-label', titlu);
  d.innerHTML = pune(h`<header><h2>${titlu}</h2><button class="x" aria-label="Închide" type="button">${ic('x')}</button></header>
    <div class="corp"><form class="f" method="dialog">${corp}</form><p class="er" role="alert"></p><div class="mesajeF"></div></div>${butoane && butoane.length ? h`<footer>${butoane.map(function (b, i) { return h`<button type="button" class="b ${b[1]}" data-i="${i}">${b[0]}</button>`; })}</footer>` : ''}`);
  document.body.appendChild(d);
  function inchide() { d.close(); }
  d.addEventListener('close', function () { d.remove(); if (o.laInchidere) o.laInchidere(); });
  $('.x', d).onclick = inchide;
  $('form', d).onsubmit = function (e) { e.preventDefault(); var p = $$('footer .p', d).pop(); if (p) p.click(); };
  $$('footer button', d).forEach(function (b) {
    b.onclick = function () {
      $('.er', d).textContent = '';
      var r;
      try { r = butoane[+b.dataset.i][2](citesteForma(d), b, d); } catch (e) { $('.er', d).textContent = e.message; return; }
      if (r && r.then) {
        b.disabled = true;
        r.then(function (v) { if (v !== false) inchide(); }, function (e) { $('.er', d).textContent = e.message; $('.er', d).scrollIntoView({ block: 'nearest' }); }).finally(function () { b.disabled = false; });
      } else if (r !== false) inchide();
    };
  });
  d.showModal();
  var prim = $('[autofocus]', d) || (window.innerWidth > 860 && $('.corp input,.corp textarea,.corp select', d));
  if (prim) prim.focus();
  return d;
}
function citesteForma(d) {
  var o = {};
  $$('[name]', d).forEach(function (e) {
    if (e.type === 'checkbox') { if (e.dataset.lista) { (o[e.name] = o[e.name] || []); if (e.checked) o[e.name].push(e.value); } else o[e.name] = e.checked; }
    else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; }
    else o[e.name] = e.value;
  });
  return o;
}
function intreaba(titlu, text, buton, cand, rau) {
  fereastra(titlu, h`<p>${text}</p>`, [['Renunță', '', function () {}], [buton, rau ? 'p r2' : 'p', cand]]);
}
function camp(nume, eticheta, v, o) {
  o = o || {};
  return h`<label class="c">${eticheta}<input name="${nume}" value="${v || ''}" type="${o.tip || 'text'}" ${brut(o.extra || '')} autocomplete="off">${o.ajutor ? h`<small>${o.ajutor}</small>` : ''}</label>`;
}
function alegere(nume, eticheta, optiuni, v, ajutor) {
  return h`<label class="c">${eticheta}<select name="${nume}">${optiuni.map(function (x) { return h`<option value="${x[0]}" ${brut(String(x[0]) === String(v || '') ? 'selected' : '')}>${x[1]}</option>`; })}</select>${ajutor ? h`<small>${ajutor}</small>` : ''}</label>`;
}
function copiaza(t) {
  function rezerva() {
    var a = document.createElement('textarea');
    a.value = t; ($('dialog[open]') || document.body).appendChild(a); a.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    a.remove();
    spune(ok ? 'Textul a fost copiat.' : 'Copierea nu este permisă aici. Selectează textul și copiază-l.', { eroare: !ok });
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { spune('Textul a fost copiat.'); }, rezerva);
  else rezerva();
}
