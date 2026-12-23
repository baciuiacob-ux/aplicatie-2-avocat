/* Ce se întâmplă la apăsare. Un singur ascultător pe pagină; numele acțiunii este în data-a. */

var PAGINI = { azi: pagAzi, confirmat: pagConfirmat, clienti: pagClienti, client: pagClient, dosare: pagDosare, dosar: pagDosar, termene: pagTermene, sarcini: pagSarcini, import: pagImport, setari: pagSetari };

function deseneaza() {
  if (!S) return;
  var act = document.activeElement, id = act && act.id, poz = null, y = window.scrollY, q = $('#cauta') && $('#cauta').value;
  try { poz = act && act.selectionStart; } catch (e) { poz = null; }
  $('#radacina').innerHTML = pune(cadru(PAGINI[ruta.p]()));
  if (q) { $('#cauta').value = q; }
  if (id && document.getElementById(id) && !$('dialog[open]')) {
    var n = document.getElementById(id);
    n.focus({ preventScroll: true });
    try { if (poz !== null && poz !== undefined) n.setSelectionRange(poz, poz); } catch (e) { /* câmp fără cursor */ }
  }
  window.scrollTo(0, y);
}
function inHash(r) { return r.p + (r.id ? '-' + r.id : '') + (r.f ? '-' + r.f : ''); }
function dinHash() {
  var x = location.hash.slice(1).split('-');
  if (!PAGINI[x[0]]) return { p: 'azi' };
  return x[0] === 'client' || x[0] === 'dosar' ? { p: x[0], id: x[1], f: x[2] } : { p: x[0] };
}
function mergi(p, id, f) {
  ruta = { p: p, id: id, f: f };
  alese = {};
  if (p !== 'import') importul = null;
  try { history.pushState(null, '', '#' + inHash(ruta)); } catch (e) { /* cadrul nu permite istoricul */ }
  deseneaza();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', function () { ruta = dinHash(); alese = {}; $$('dialog[open]').forEach(function (d) { d.close(); }); deseneaza(); });

document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-a]');
  if (!e.target.closest('.cauta')) $('#gasite') && ($('#gasite').innerHTML = '');
  if (!t || t.disabled) return;
  if (t.tagName === 'INPUT' && t.type !== 'checkbox') return;
  var f = ACT[t.dataset.a];
  if (f) f(t.dataset, t, e);
});
document.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#cauta').focus(); }
  if (e.key === 'Enter' && e.target.matches('tr[data-a]')) e.target.click();
  if (e.target.id === 'cauta') {
    var l = $$('#gasite button'), i = l.findIndex(function (b) { return b.classList.contains('ales'); });
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!l.length) return;
      if (i >= 0) l[i].classList.remove('ales');
      i = (i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + l.length) % l.length;
      l[i].classList.add('ales'); l[i].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && l.length) l[Math.max(0, i)].click();
    else if (e.key === 'Escape') { e.target.value = ''; $('#gasite').innerHTML = ''; }
  }
});
document.addEventListener('input', function (e) {
  if (e.target.id === 'cauta') return cauta(e.target.value);
  if (e.target.dataset.tine) tine(e.target.dataset.tine, e.target.value);
  if (e.target.dataset.f) { puneFiltru(e.target.dataset.f, e.target.value); deseneaza(); }
});
function puneFiltru(c, v) { var p = c.split('.'); filtre[p[0]][p[1]] = v; alese = {}; filtre.dsLim = 100; }

function cauta(t) {
  var q = normText(t), r = [], nr = normNumar(t).toLowerCase();
  if (q.length < 2) { $('#gasite').innerHTML = ''; return; }
  S.clienti.forEach(function (c) { if (normText([c.nume].concat(c.variante || []).join(' ')).indexOf(q) >= 0) r.push([0, h`<button data-a="client" data-id="${c.id}"><b>${c.nume}</b><br><span class="sec mic">client</span></button>`]); });
  S.dosare.forEach(function (d) {
    if (d.numar.toLowerCase().indexOf(nr) === 0 || normText([d.numar, obiectD(d)].concat(partiD(d).map(function (p) { return p.nume; })).join(' ')).indexOf(q) >= 0) r.push([1, h`<button data-a="dosar" data-id="${d.id}"><b>${d.numar}</b> ${clientScurt(d)}<br><span class="sec mic">${[instN(instD(d)), obiectD(d)].filter(Boolean).join(', ')}</span></button>`]);
  });
  S.note.forEach(function (n) {
    if (normText(n.text).indexOf(q) < 0) return;
    r.push([2, h`<button data-a="${n.dosarId ? 'dosar' : 'client'}" data-id="${n.dosarId || n.clientId}" data-f="${n.dosarId ? 'note' : ''}">${n.text.slice(0, 110)}<br><span class="sec mic">notă, ${laMoment(n.creat)}</span></button>`]);
  });
  r.sort(function (a, b) { return a[0] - b[0]; });
  $('#gasite').innerHTML = pune(h`<div class="gasite">${r.length ? r.slice(0, 12).map(function (x) { return x[1]; }) : h`<p class="sec" style="padding:12px">Nimic găsit pentru „${t}”.</p>`}</div>`);
}

function optClienti(gol) { return [['', gol]].concat(S.clienti.filter(function (c) { return c.activ; }).sort(function (a, b) { return a.nume.localeCompare(b.nume, 'ro'); }).map(function (c) { return [c.id, c.nume]; })); }
function optDosare(gol) { return [['', gol]].concat(S.dosare.filter(activ).map(function (d) { return [d.id, d.numar + ' · ' + clientScurt(d)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'ro', { numeric: true }); })); }
function optInst(gol) { return [['', gol]].concat(Object.keys(S.instante).map(function (k) { return [k, S.instante[k]]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'ro', { numeric: true }); })); }
function ids(o) { return Object.keys(o).filter(function (k) { return o[k]; }); }
function anteta(d) { return d ? h`<p class="sec">${d.numar}, ${clientScurt(d)}</p>` : ''; }

/* Notele au ciornă: dacă pică semnalul în sală, textul rămâne în telefon. */
function scrieNota(o) {
  var n = o.id ? gaseste('note', o.id) : null, d = dosarul(n ? n.dosarId : o.d), c = clientul(n ? n.clientId : o.c), k = 'ciorna:' + (n ? n.id : (o.d || o.c) + (o.s || '')), ci = tinut(k, '');
  var s = o.s && (sedintaDin(o.s) || gaseste('termene', o.s));
  var f = fereastra(n ? 'Modifică nota' : s ? 'Nota de la termenul din ' + dataScurta(s.data) : 'Notă nouă', h`${anteta(d) || h`<p class="sec">${c && c.nume}</p>`}
    <label class="c">${s ? 'Ce s-a discutat, ce a dispus instanța, ce ai de pregătit' : 'Textul notei'}<textarea name="text" autofocus style="min-height:170px">${ci || (n ? n.text : '')}</textarea>${ci ? h`<small>Ciornă păstrată de data trecută.</small>` : ''}</label>
    ${n ? '' : h`<div class="doua">${camp('sText', 'Fă și o sarcină din ea', '', { ajutor: 'Opțional: ce ai de făcut' })}${camp('sData', 'Până la', '', { tip: 'date' })}</div>`}`,
  [].concat(n ? [['Șterge', 'r', function (v, b, w) { intreaba('Ștergi nota?', 'Textul nu se mai poate recupera decât din copia de siguranță.', 'Șterge', function () { return server('notaSterge', { id: n.id }).then(function () { tine(k, null); w.close(); spune('Nota a fost ștearsă.'); }); }, true); return false; }]] : [], [['Salvează', 'p', function (v) {
    if (!v.text.trim()) throw new Error('Nota este goală.');
    return server('notaSalveaza', { id: n && n.id, text: v.text, dosarId: o.d, clientId: o.c, sedintaId: o.s, sarcina: v.sText ? { text: v.sText, limita: v.sData } : null }).then(function () { tine(k, null); spune('Nota a fost salvată.'); }, function (e) { throw new Error(e.message + ' Textul a rămas păstrat aici.'); });
  }]]));
  $('textarea', f).addEventListener('input', function () { tine(k, this.value || null); });
}
function formaClient(c, dupa) {
  c = c || {};
  fereastra(c.id ? 'Modifică clientul' : 'Client nou', h`${camp('nume', 'Nume', c.nume, { ajutor: 'Exact cum apare în acte; după el se caută pe portal.', extra: 'autofocus' })}
    ${alegere('tip', 'Fel', [['', 'Stabilește aplicația'], ['pf', 'Persoană fizică'], ['pj', 'Persoană juridică']], c.tip)}
    <label class="c">Alte nume de căutat<textarea name="variante" style="min-height:70px" placeholder="Câte unul pe rând">${(c.variante || []).join('\n')}</textarea><small>De exemplu numele dinainte de căsătorie sau prescurtarea firmei.</small></label>
    <div class="doua">${camp('tel', 'Telefon', c.tel, { tip: 'tel' })}${camp('email', 'E-mail', c.email, { tip: 'email' })}</div>
    <label class="c">Observații<textarea name="obs" style="min-height:70px">${c.obs || ''}</textarea></label>
    <label class="bif"><input type="checkbox" name="cauta" ${brut(c.cauta === false ? '' : 'checked')}>Caută dosare noi după acest nume</label>${c.id ? h`<label class="bif"><input type="checkbox" name="activ" ${brut(c.activ ? 'checked' : '')}>Client activ</label>` : ''}`,
  [].concat(c.id ? [['Șterge', 'r', function (v, b, w) { intreaba('Ștergi clientul?', 'Se șterg și notele și sarcinile legate direct de client.', 'Șterge', function () { return server('clientSterge', { id: c.id }).then(function () { w.close(); mergi('clienti'); }); }, true); return false; }]] : [], [['Salvează', 'p', function (v) {
    return server('clientSalveaza', { id: c.id, nume: v.nume, tip: v.tip, tel: v.tel, email: v.email, obs: v.obs, variante: v.variante.split('\n'), cauta: v.cauta, activ: v.activ }).then(function (id) {
      spune(c.id ? 'Clientul a fost salvat.' : 'Clientul a fost adăugat.');
      if (dupa) dupa(id); else if (!c.id) { mergi('client', id); if (v.cauta) ACT.clientCauta({ id: id }); }
    });
  }]]));
}
function formaTermen(t, d) {
  t = t || {};
  fereastra(t.id ? 'Modifică termenul' : 'Termen nou', h`<p class="sec">Pentru ce nu este pe portal: expertiză, mediere, prescripție, întâlnire, Înalta Curte.</p>
    <label class="c">Ce fel de termen<input name="titlu" list="feluri" value="${t.titlu || ''}" autofocus autocomplete="off"><datalist id="feluri">${['Ședință', 'Expertiză', 'Mediere', 'Întâlnire cu clientul', 'Prescripție', 'Depunere înscrisuri'].map(function (x) { return h`<option value="${x}">`; })}</datalist></label>
    <div class="doua">${camp('data', 'Data', t.data, { tip: 'date' })}${camp('ora', 'Ora', t.ora, { tip: 'time' })}</div>
    ${alegere('dosarId', 'Dosar', optDosare('Fără dosar'), t.dosarId || (d && d.id))}<div class="doua">${camp('complet', 'Completul', t.complet)}${camp('loc', 'Locul', t.loc, { ajutor: 'Dacă nu este la instanța dosarului' })}</div>
    <label class="bif"><input type="checkbox" name="limita" ${brut(t.tip === 'limita' ? 'checked' : '')} ${brut(t.id ? 'disabled' : '')}>Este termen limită (nu trebuie să fii prezent undeva)</label>`,
  [].concat(t.id ? [['Șterge', 'r', function () { return server('termenSterge', { id: t.id }).then(function () { spune('Termenul a fost șters.'); }); }]] : [], [['Salvează', 'p', function (v) {
    if (!v.data) throw new Error('Alege data.');
    return server('termenSalveaza', { id: t.id, tip: v.limita ? 'limita' : 'manual', titlu: v.titlu, data: v.data, ora: v.ora, dosarId: v.dosarId, complet: v.complet, loc: v.loc, stare: 'activ' }).then(function () { spune('Termenul a fost salvat.'); });
  }]]));
}

/* Termen de apel, recurs etc.: data comunicării → data propusă → confirmare. */
function formaLimita(t, d) {
  t = t || { tip: 'limita', durata: 30, regula: 'zile', dela: 'comunicare', stare: 'propus' };
  d = d || dosarul(t.dosarId);
  if (t.id && !t.durata) return formaTermen(t);
  var f = fereastra(t.titlu || 'Termen limită', h`${anteta(d)}${t.textSolutie ? h`<p class="nota" style="margin:0">${t.textSolutie}</p>` : ''}
    ${t.id ? '' : alegere('fel', 'Fel', [['apel', 'Apel'], ['recurs', 'Recurs'], ['contestatie', 'Contestație'], ['alt', 'Alt termen']], 'apel')}
    <label class="c">${t.dela === 'pronuntare' ? 'Data pronunțării' : 'Când ți s-a comunicat?'}<input type="date" name="comunicat" value="${t.comunicat || ''}" max="${S.azi}" autofocus></label>
    <div class="doua">${camp('durata', 'Durata', t.durata, { tip: 'number', extra: 'min="1" max="3650"' })}${alegere('regula', 'Se socotește', [['zile', 'pe zile libere'], ['saptamani', 'pe săptămâni'], ['luni', 'pe luni'], ['ani', 'pe ani'], ['pline', 'pe zile pline, fără prelungire']], t.regula)}</div>
    <div id="rezC"></div>
    <label class="c">Ultima zi<input type="date" name="data" value="${t.data || ''}"><small>O poți corecta. Răspunderea pentru verificarea datei rămâne la tine.</small></label>`,
  [].concat(t.id ? [['Nu declar', '', function () { return server('termenSalveaza', { id: t.id, stare: 'renuntat' }).then(function () { spune('Termenul a fost închis.'); }); }]] : [], t.stare === 'activ' ? [['Am depus', '', function () { return server('termenSalveaza', { id: t.id, stare: 'depus' }).then(function () { spune('Marcat ca depus.'); }); }]] : [], [[t.stare === 'activ' ? 'Salvează' : 'Confirm termenul', 'p', function (v) {
    if (!v.data) throw new Error('Completează data comunicării sau ultima zi.');
    var nume = { apel: 'Termen de apel', recurs: 'Termen de recurs', contestatie: 'Termen de contestație', alt: 'Termen limită' };
    return server('termenSalveaza', { id: t.id, tip: 'limita', fel: t.fel || v.fel, titlu: t.titlu || nume[v.fel], dosarId: d ? d.id : '', comunicat: v.comunicat, durata: v.durata, regula: v.regula, data: v.data, stare: 'activ' }).then(function () { spune('Termenul este activ: ' + dataLunga(v.data) + '.'); });
  }]]));
  function calc(schimba) {
    var v = citesteForma(f), z = $('#rezC', f), r;
    if (!v.comunicat || !(+v.durata > 0)) { z.innerHTML = ''; return; }
    try { r = calculTermen(v.comunicat, v.durata, v.regula); } catch (e) { z.innerHTML = ''; return; }
    if (schimba) $('[name=data]', f).value = r.data;
    z.innerHTML = pune(h`<div class="avert" style="margin:0"><div><span class="sec">Ultima zi propusă</span><p class="suma">${mare(dataLunga(r.data))}</p><p>${r.prelungit ? 'Se împlinea ' + dataLunga(r.brut) + (ZILE.indexOf(r.prelungit) < 0 ? ' (' + r.prelungit + ')' : '') + ', zi nelucrătoare, deci trece la prima zi lucrătoare. ' : ''}${v.regula === 'zile' ? 'Nu intră nici ziua de început, nici cea de sfârșit (art. 181 CPC).' : v.regula === 'pline' ? 'Zile calendaristice, fără prelungire.' : 'Se împlinește în ziua corespunzătoare (art. 181 CPC).'}</p></div></div>`);
  }
  ['comunicat', 'durata', 'regula'].forEach(function (n) { $('[name=' + n + ']', f).addEventListener('input', function () { calc(true); }); });
  calc(t.stare !== 'activ' && !t.data);
}

var PASI = {
  'Pregătirea unei ședințe': ['Recitește ultima încheiere', 'Verifică dovada citării', 'Pregătește înscrisurile și copiile', 'Scrie concluziile', 'Vorbește cu clientul înainte de termen'],
  'Cerere de chemare în judecată': ['Strânge înscrisurile de la client', 'Calculează taxa de timbru', 'Redactează cererea', 'Plătește taxa de timbru', 'Depune cererea', 'Notează numărul dosarului'],
  'Apel': ['Citește motivarea hotărârii', 'Redactează motivele de apel', 'Plătește taxa de timbru', 'Depune apelul la instanța care a dat hotărârea', 'Anunță clientul'],
  'Închiderea dosarului': ['Obține hotărârea definitivă legalizată', 'Trimite hotărârea clientului', 'Încasează onorariul rămas', 'Restituie înscrisurile originale', 'Marchează mandatul încheiat']
};
function textMesaj(d) {
  var u = urmatorul(d), l = [], c = clientiiD(d)[0];
  d.etape.forEach(function (e) { e.sedinte.forEach(function (s) { if (s.data <= S.azi && solutia(s)) l.push({ s: s, e: e }); }); });
  l.sort(function (a, b) { return a.s.data < b.s.data ? 1 : -1; });
  var x = l[0];
  return 'Bună ziua' + (c && c.tip === 'pf' ? ', ' + c.nume : '') + ',\n\nVă scriu despre dosarul ' + d.numar + (instD(d) ? ', aflat la ' + instN(instD(d)) : '') + '.\n\n' +
    (x ? 'La termenul din ' + dataScurta(x.s.data) + ', instanța a dispus: ' + solutia(x.s).replace(/\n/g, '. ').replace(/\.\.+/g, '.') + '\n\n' : '') +
    (u ? 'Următorul termen este ' + dataLunga(u.data) + (u.ora ? ', ora ' + u.ora : '') + (u.complet ? ', completul ' + u.complet : '') + '.' : 'Deocamdată nu este fixat un termen nou. Vă anunț când apare.') +
    '\n\nCu stimă,\n' + (S.setari.numeAvocat || 'av. ');
}
function textFisa(d) {
  var u = urmatorul(d), g = {}, ist = [], note = S.note.filter(function (n) { return n.dosarId === d.id; }).sort(function (a, b) { return a.creat < b.creat ? 1 : -1; }).slice(0, 6), sar = S.sarcini.filter(function (s) { return s.dosarId === d.id && !s.gata; });
  partiD(d).forEach(function (p) { var c = p.calitate || 'Parte'; (g[c] = g[c] || []).push(p.nume); });
  d.etape.forEach(function (e) { e.sedinte.forEach(function (s) { if (s.data <= S.azi && !s.disparut) ist.push([s, e]); }); });
  ist.sort(function (a, b) { return a[0].data < b[0].data ? 1 : -1; });
  return h`<p class="suma">${mare(dataLunga(u.data))}${u.ora ? ', ora ' + u.ora : ''}</p><p>${[instN(instD(d)), u.complet && 'completul ' + u.complet, etapaD(d) && etapaD(d).sectie].filter(Boolean).join(', ')}</p>
    <h2>Dosar ${d.numar}</h2><p>${mare(obiectD(d))}${stadiuD(d) ? ', ' + stadiuD(d) : ''}. Client: ${numeC(d) || 'neales'}.</p>${Object.keys(g).map(function (c) { return h`<p><b>${c}:</b> ${g[c].slice(0, 12).join('; ')}${g[c].length > 12 ? ' și alții' : ''}</p>`; })}
    ${sar.length ? h`<h2>De făcut</h2>${sar.map(function (s) { return h`<p>☐ ${s.text}${s.limita ? ', până la ' + dataScurta(s.limita) : ''}</p>`; })}` : ''}
    ${note.length ? h`<h2>Ultimele note</h2>${note.map(function (n) { return h`<p style="white-space:pre-wrap;margin-bottom:6px"><b>${dataScurta(n.creat)}:</b> ${n.text}</p>`; })}` : ''}
    <h2>Ce s-a întâmplat până acum</h2>${ist.length ? ist.slice(0, 12).map(function (x) { return h`<p style="margin-bottom:6px"><b>${dataScurta(x[0].data)}</b>${d.etape.length > 1 ? ' (' + scurteazaInst(x[1].inst) + ')' : ''}: ${solutieIntreaga(x[0], '. ') || 'fără soluție publicată'}</p>`; }) : h`<p>Niciun termen anterior.</p>`}`;
}

function vegheaza() {
  clearTimeout(vegheaza.t);
  vegheaza.t = setTimeout(function () {
    server('mersVerificare').then(function (r) {
      /* Google pornește verificarea cerută cu până la un minut întârziere; până atunci se vede tot rularea veche. */
      if (vegheaza.vechea !== undefined && (r ? r.id : '') === vegheaza.vechea && Date.now() < vegheaza.panaLa) return vegheaza();
      if (vegheaza.vechea !== undefined && (r ? r.id : '') === vegheaza.vechea) { vegheaza.vechea = undefined; vegheaza.cerut = false; spune('Verificarea nu a pornit. Încearcă din nou.', { eroare: true }); return reincarca(); }
      vegheaza.vechea = undefined;
      if (r && !r.gata) { if ($('#mers')) $('#mers').textContent = r.loc + ' din ' + r.total; return vegheaza(); }
      return reincarca().then(function () { if (r && vegheaza.cerut) { vegheaza.cerut = false; spune(r.oprita ? 'Portalul nu a răspuns. Se reia la verificarea următoare.' : r.modificari + r.noi ? 'Verificare gata: ' + [r.modificari && plural(r.modificari, 'schimbare', 'schimbări'), r.noi && plural(r.noi, 'dosar nou', 'dosare noi')].filter(Boolean).join(', ') + '.' : 'Verificare gata. Nimic nou.', { eroare: r.oprita }); } });
    }).catch(function () { vegheaza(); });
  }, DEMO ? 500 : 5000);
}
function reincarca() { return server('stare').then(function (r) { S = r; deseneaza(); }); }

var ACT = {
  mergi: function (x) { $$('dialog[open]').forEach(function (d) { d.close(); }); mergi(x.p); },
  client: function (x) { mergi('client', x.id); },
  dosar: function (x) { $$('dialog[open]').forEach(function (d) { d.close(); }); mergi('dosar', x.id, x.f || undefined); },
  fila: function (x) { ruta.f = x.f; try { history.replaceState(null, '', '#' + inHash(ruta)); } catch (e) { /* fără istoric */ } deseneaza(); },
  filtru: function (x) { puneFiltru(x.f, x.v); deseneaza(); },
  stergeFiltre: function () { filtre.ds = null; deseneaza(); },
  maiMulte: function () { filtre.dsLim = (filtre.dsLim || 100) + 100; deseneaza(); },
  alege: function (x, t, e) { e.stopPropagation(); alese[x.id] = t.checked; deseneaza(); },
  alegeTot: function (x) { var l = x.ids.split(' ').filter(Boolean), toate = l.every(function (i) { return alese[i]; }); l.forEach(function (i) { alese[i] = !toate; }); deseneaza(); },
  maiMult: function () { fereastra('Meniu', h`<div class="meniu">${MENIU.filter(function (m) { return ['confirmat', 'clienti', 'import', 'setari'].indexOf(m[0]) >= 0; }).map(function (m) { var n = numarMeniu(m[0]); return h`<button type="button" data-a="mergi" data-p="${m[0]}">${ic(m[0])}${m[1]}${n ? h`<span class="et gal">${n}</span>` : ''}</button>`; })}</div>`, []); },
  adauga: function () {
    var d = ruta.p === 'dosar' && dosarul(ruta.id), c = ruta.p === 'client' && clientul(ruta.id), a = d ? 'data-d="' + esc(d.id) + '"' : c ? 'data-c="' + esc(c.id) + '"' : '';
    var f = fereastra('Adaugă', h`${d || c ? h`<p class="sec">${d ? 'La dosarul ' + d.numar : 'La clientul ' + c.nume}</p>` : ''}<div class="meniu">${[['notaNoua', 'nota', 'Notă'], ['termenNou', 'termene', 'Termen'], ['limitaNoua', 'azi', 'Termen de apel sau recurs'], ['sarcinaNoua', 'sarcini', 'Sarcină'], ['dosarNou', 'dosare', 'Dosar'], ['clientNou', 'clienti', 'Client']].map(function (x) { return h`<button type="button" data-a="${x[0]}" ${brut(a)}>${ic(x[1])}${x[2]}</button>`; })}</div>`, []);
    $('.meniu', f).addEventListener('click', function (e) { if (e.target.closest('button')) setTimeout(function () { f.close(); }, 0); });
  },

  vazut: function (x, t) { fa('vazut', { ids: [x.id] }, '', t).catch(tacut); },
  vazutTot: function (x, t) { fa('vazut', { ids: noutati().map(function (m) { return m.id; }) }, 'Noutățile rămân în istoricul dosarelor.', t).catch(tacut); },
  bifeaza: function (x, t) { fa('sarcinaSalveaza', { id: x.id, gata: t.checked }, t.checked ? 'Sarcină terminată.' : '', t).catch(function () { deseneaza(); }); },
  ziua: function (x, t, e) {
    e.stopPropagation();
    var l = termene(x.d, x.d), n = motivNelucrator(x.d);
    fereastra(mare(dataLunga(x.d)), h`${n && ZILE.indexOf(n) < 0 ? h`<p class="sec">${n}, zi nelucrătoare</p>` : ''}${eSuprapus(l) ? h`<p><span class="et gal">Suprapunere</span></p>` : ''}<div>${l.length ? l.map(randTermen) : h`<p class="sec">Niciun termen în această zi.</p>`}</div>`, [['Adaugă un termen', '', function () { setTimeout(function () { formaTermen({ data: x.d }); }, 0); }]]);
  },

  clientNou: function () { formaClient(); },
  clientEdit: function (x) { formaClient(clientul(x.id)); },
  clientCauta: function (x, t) { spune('Caut pe portal…'); fa('clientCauta', { id: x.id }, '', t).then(function (r) { spune(r.atentie || (r.noi ? plural(r.noi, 'dosar găsit', 'dosare găsite') + ', de confirmat.' : 'Niciun dosar nou pe acest nume.'), r.noi ? { buton: 'Vezi', cand: function () { ACT.confClient({ id: x.id }); } } : {}); }).catch(tacut); },
  confClient: function (x) { filtre.conf = { c: x.id, an: '' }; mergi('confirmat'); },

  dosarNou: function (x) {
    fereastra('Dosar nou', h`${camp('numar', 'Numărul dosarului', '', { ajutor: 'De exemplu 1234/302/2026. Restul se aduce de pe portal.', extra: 'autofocus inputmode="text"' })}${alegere('client', 'Client', optClienti('Aleg mai târziu'), x.c)}
      <details><summary style="cursor:pointer;min-height:44px">Nu este pe portal (portalul nou, Înalta Curte)</summary><div class="f">${alegere('inst', 'Instanța', optInst('Necunoscută'))}${camp('obiect', 'Obiect', '')}</div></details>`, [['Adaugă', 'p', function (v) {
      return server('dosarAdauga', { numar: v.numar, clienti: v.client ? [v.client] : [], inst: v.inst, obiect: v.obiect }).then(function (r) {
        spune(r.exista ? 'Dosarul exista deja.' : r.gasit ? 'Dosarul a fost adus de pe portal.' : r.eroare ? 'Salvat. ' + r.eroare + ' Îl caut din nou la verificarea următoare.' : 'Salvat, dar portalul nu îl arată. Îl caut din nou la fiecare verificare.');
        mergi('dosar', r.id);
      });
    }]]);
  },
  dosarClient: function (x) {
    var d = dosarul(x.id), p = partiD(d);
    fereastra('Cine este clientul?', h`<p class="sec">${d.numar}. Poți alege mai mulți.</p>${p.length ? h`<div>${p.slice(0, 60).map(function (q) { return h`<label class="bif"><input type="checkbox" name="parte" data-lista="1" value="${q.nume}" ${brut(clientiiD(d).some(function (c) { return esteNumele(c, q.nume); }) ? 'checked' : '')}><span><b>${q.nume}</b> <span class="sec">${q.calitate}</span></span></label>`; })}</div>` : ''}${alegere('client', p.length ? 'Sau un client existent' : 'Client', optClienti('Niciunul'), '')}`, [['Client nou', '', function () { setTimeout(function () { formaClient({}, function (id) { server('dosarSalveaza', { id: d.id, clienti: d.clienti.concat([id]) }).catch(function (e) { spune(e.message, { eroare: true }); }); }); }, 0); }], ['Salvează', 'p', function (v) {
      var nume = (v.parte || []), gasiti = v.client ? [v.client] : [], sir = Promise.resolve();
      nume.forEach(function (n) {
        sir = sir.then(function () {
          var c = S.clienti.filter(function (y) { return esteNumele(y, n); })[0];
          if (c) { gasiti.push(c.id); return null; }
          return server('clientSalveaza', { nume: n }).then(function (id) { gasiti.push(id); });
        });
      });
      return sir.then(function () { return server('dosarSalveaza', { id: d.id, clienti: gasiti.filter(function (y, i) { return gasiti.indexOf(y) === i; }) }); }).then(function () { spune('Clientul a fost salvat.'); });
    }]]);
  },
  dosarMeniu: function (x) {
    var d = dosarul(x.id), f = fereastra(d.numar, h`<div class="meniu">${[['dosarCiteste', 'Citește acum de pe portal'], ['dosarClient', 'Schimbă clientul'], ['dosarEdit', 'Modifică datele scrise de tine'], ['dosarLeaga', 'Leagă de alt dosar'], ['dosarUrmarire', d.urmarit === false ? 'Pornește urmărirea' : 'Oprește urmărirea'], ['dosarStare', activ(d) ? 'Mandat încheiat' : 'Redeschide dosarul'], ['dosarSterge', 'Șterge dosarul']].map(function (y) { return h`<button type="button" class="${y[0] === 'dosarSterge' ? 'rosu' : ''}" data-a="${y[0]}" data-id="${d.id}">${y[1]}</button>`; })}</div>`, []);
    $('.meniu', f).addEventListener('click', function (e) { if (e.target.closest('button')) setTimeout(function () { f.close(); }, 0); });
  },
  dosarCiteste: function (x) { spune('Citesc de pe portal…'); fa('dosarCiteste', { id: x.id }).then(function (r) { spune(!r.gasit ? 'Portalul nu arată acest dosar. Datele salvate au rămas.' : r.modificari ? plural(r.modificari, 'schimbare găsită', 'schimbări găsite') + '.' : 'Nimic nou pe portal.'); }).catch(tacut); },
  dosarEdit: function (x) { var d = dosarul(x.id); fereastra('Datele scrise de tine', h`<p class="sec">Se folosesc cât timp portalul nu aduce altele.</p>${alegere('inst', 'Instanța', optInst('Necunoscută'), d.inst)}${camp('obiect', 'Obiect', d.obiect)}${camp('stadiu', 'Stadiu', d.stadiu)}`, [['Salvează', 'p', function (v) { return server('dosarSalveaza', { id: d.id, inst: v.inst, obiect: v.obiect, stadiu: v.stadiu }).then(function () { spune('Salvat.'); }); }]]); },
  dosarLeaga: function (x) { var d = dosarul(x.id), v = optDosare('Alege dosarul').filter(function (o) { return o[0] !== d.id; }); fereastra('Dosare legate', h`<p class="sec">Pentru același litigiu cu numere diferite. Fiecare își păstrează termenele.</p>${d.legate.map(function (i) { var y = dosarul(i); return y ? h`<label class="bif"><input type="checkbox" name="leg" data-lista="1" value="${i}" checked>${y.numar}, ${clientScurt(y)}</label>` : ''; })}${alegere('nou', 'Leagă și de', v)}`, [['Salvează', 'p', function (y) { return server('dosarSalveaza', { id: d.id, legate: (y.leg || []).concat(y.nou ? [y.nou] : []) }).then(function () { spune('Salvat.'); }); }]]); },
  dosarUrmarire: function (x) { var d = dosarul(x.id); fa('dosarSalveaza', { id: d.id, urmarit: d.urmarit === false }, d.urmarit === false ? 'Dosarul se verifică din nou.' : 'Dosarul nu se mai verifică pe portal.').catch(tacut); },
  dosarStare: function (x) { inchideMandat([x.id], activ(dosarul(x.id)) ? 'incheiat' : 'activ'); },
  dosarSterge: function (x) { var d = dosarul(x.id); setTimeout(function () { intreaba('Ștergi dosarul ' + d.numar + '?', 'Se șterg și notele, sarcinile și termenele lui. Dacă s-a încheiat doar mandatul, alege „Mandat încheiat”.', 'Șterge tot', function () { return server('dosarSterge', { id: d.id }).then(function () { mergi('dosare'); spune('Dosarul a fost șters.'); }); }, true); }, 0); },
  grupStare: function (x) { inchideMandat(ids(alese), x.v); },
  grupClient: function () { var l = ids(alese); fereastra('Clientul pentru ' + plural(l.length, 'dosar', 'dosare'), alegere('c', 'Client', optClienti('Alege'), ''), [['Salvează', 'p', function (v) { if (!v.c) throw new Error('Alege clientul.'); var s = Promise.resolve(); l.forEach(function (i) { s = s.then(function () { return server('dosarSalveaza', { id: i, clienti: [v.c] }); }); }); return s.then(function () { alese = {}; deseneaza(); spune('Salvat.'); }); }]]); },

  propusDa: function (x, t) { fa('dosarSalveaza', { id: x.id, clienti: [dosarul(x.id).propus] }, 'Confirmat.', t).catch(tacut); },
  propusNu: function (x, t) { fa('dosarSalveaza', { id: x.id, propus: '' }, 'Dosarul rămâne fără client.', t).catch(tacut); },
  propusiDa: function () { var l = clientiPropusi(); intreaba('Confirmi toate propunerile?', plural(l.length, 'dosar primește', 'dosare primesc') + ' clientul propus. Le poți schimba oricând din pagina dosarului.', 'Confirm', function () { var s = Promise.resolve(); l.forEach(function (d) { s = s.then(function () { return server('dosarSalveaza', { id: d.id, clienti: [d.propus] }); }); }); return s.then(function () { spune('Confirmate.'); }); }); },
  candDa: function (x, t) { fa('candidatDa', { ids: [x.id] }, 'Dosarul a intrat la client. Se citește complet la verificarea următoare.', t).catch(tacut); },
  candNu: function (x, t) { fa('candidatNu', { ids: [x.id] }, '', t).then(function () { spune('Nu mai este anunțat.', { buton: 'Anulează', cand: function () { fa('candidatInapoi', { ids: [x.id] }).catch(tacut); } }); }).catch(tacut); },
  candInapoi: function (x, t) { fa('candidatInapoi', { ids: [x.id] }, '', t).catch(tacut); },
  candDaMulti: function (x, t) { fa('candidatDa', { ids: ids(alese) }, 'Dosarele au intrat la clienți.', t).then(function () { alese = {}; deseneaza(); }).catch(tacut); },
  candNuMulti: function (x, t) { var l = ids(alese); fa('candidatNu', { ids: l }, '', t).then(function () { alese = {}; deseneaza(); spune(plural(l.length, 'dosar respins', 'dosare respinse') + '.', { buton: 'Anulează', cand: function () { fa('candidatInapoi', { ids: l }).catch(tacut); } }); }).catch(tacut); },

  notaNoua: function (x) {
    if (x.d || x.c) return scrieNota({ d: x.d, c: x.c, s: x.s });
    fereastra('Notă nouă', h`${alegere('d', 'Dosar', optDosare('Alege dosarul'))}${alegere('c', 'Sau client', optClienti('Alege clientul'))}`, [['Continuă', 'p', function (v) { if (!v.d && !v.c) throw new Error('Alege un dosar sau un client.'); setTimeout(function () { scrieNota({ d: v.d, c: v.d ? '' : v.c }); }, 0); }]]);
  },
  nota: function (x) { scrieNota({ id: x.id }); },
  sarcinaNoua: function (x) { formaSarcina({ dosarId: x.d, clientId: x.c }); },
  sarcina: function (x) { formaSarcina(gaseste('sarcini', x.id)); },
  pasi: function (x) {
    fereastra('Listă de pași', h`${alegere('l', 'Pentru', Object.keys(PASI).map(function (k) { return [k, k]; }))}<div id="lp"></div>`, [['Adaugă pașii bifați', 'p', function (v) { if (!(v.pas || []).length) throw new Error('Bifează cel puțin un pas.'); return server('sarcinaSalveaza', { mai: v.pas.map(function (t) { return { text: t, dosarId: x.d }; }) }).then(function () { spune('Pașii au fost adăugați la sarcini.'); }); }]]);
    function arata() { $('#lp').innerHTML = pune(PASI[$('[name=l]').value].map(function (p) { return h`<label class="bif"><input type="checkbox" name="pas" data-lista="1" value="${p}" checked>${p}</label>`; })); }
    $('[name=l]').addEventListener('change', arata); arata();
  },
  termenNou: function (x) { formaTermen(null, dosarul(x.d)); },
  termen: function (x) { formaTermen(gaseste('termene', x.id)); },
  limitaNoua: function (x) {
    if (x.d) return formaLimita(null, dosarul(x.d));
    fereastra('Termen de apel sau recurs', alegere('d', 'Dosar', optDosare('Alege dosarul')), [['Continuă', 'p', function (v) { if (!v.d) throw new Error('Alege dosarul.'); setTimeout(function () { formaLimita(null, dosarul(v.d)); }, 0); }]]);
  },
  limita: function (x) { formaLimita(gaseste('termene', x.id)); },
  vedere: function (x) { filtre.te.v = x.v; tine('vedere', x.v); deseneaza(); },
  luna: function (x) { var p = filtre.te.l.split('-').map(Number), n = p[0] * 12 + p[1] - 1 + +x.n; filtre.te.l = x.n === '0' ? S.azi.slice(0, 7) : Math.floor(n / 12) + '-' + doua(n % 12 + 1); deseneaza(); },

  fisa: function (x) {
    var d = dosarul(x.id), t = textFisa(d), b = [['Copiază textul', '', function (v, bt, w) { copiaza($('.fisa', w).innerText); return false; }]];
    if (!DEMO) b.push(['Tipărește', 'p', function () { $('#tipar').innerHTML = pune(t); setTimeout(function () { window.print(); }, 60); }]);
    fereastra('Fișa de ședință', h`<div class="fisa">${t}</div>`, b, { lat: true });
  },
  mesaj: function (x) {
    var d = dosarul(x.id), c = clientiiD(d)[0];
    fereastra('Mesaj pentru client', h`<p class="sec">Aplicația îl pregătește, tu îl trimiți. Notele tale nu apar în el.</p><label class="c">Textul<textarea name="t" style="min-height:300px">${textMesaj(d)}</textarea></label>`, [c && c.email ? ['Deschide în e-mail', '', function (v) { var a = document.createElement('a'); a.href = 'mailto:' + encodeURIComponent(c.email) + '?subject=' + encodeURIComponent('Dosarul ' + d.numar) + '&body=' + encodeURIComponent(v.t); a.target = '_blank'; a.click(); return false; }] : null, ['Copiază', 'p', function (v) { copiaza(v.t); return false; }]].filter(Boolean));
  },
  onorariu: function (x) {
    var d = dosarul(x.id), o = d.onorariu || { plati: [] };
    fereastra('Onorariu', h`<div class="doua">${camp('suma', 'Suma convenită', o.suma, { tip: 'number', extra: 'min="0" step="0.01"' })}${alegere('moneda', 'Moneda', [['RON', 'lei'], ['EUR', 'euro']], o.moneda)}</div>${o.plati.map(function (p, i) { return h`<label class="bif"><input type="checkbox" name="p" data-lista="1" value="${i}" checked>Plată din ${dataScurta(p.data)}: ${bani(p.suma, o.moneda)}</label>`; })}`, [['Salvează', 'p', function (v) { return server('dosarSalveaza', { id: d.id, onorariu: { suma: v.suma, moneda: v.moneda, plati: o.plati.filter(function (p, i) { return (v.p || []).indexOf(String(i)) >= 0; }) } }).then(function () { spune('Salvat.'); }); }]]);
  },
  plata: function (x) { var d = dosarul(x.id); fereastra('Plată primită', h`<div class="doua">${camp('suma', 'Suma', '', { tip: 'number', extra: 'min="0" step="0.01" autofocus' })}${camp('data', 'Data', S.azi, { tip: 'date' })}</div>`, [['Adaugă', 'p', function (v) { if (!(+v.suma > 0)) throw new Error('Scrie suma.'); return server('dosarSalveaza', { id: d.id, onorariu: { suma: d.onorariu.suma, moneda: d.onorariu.moneda, plati: d.onorariu.plati.concat([{ data: v.data, suma: +v.suma }]) } }).then(function () { spune('Plata a fost adăugată.'); }); }]]); },

  analizeaza: function (x, t) {
    var l = $('#ilink').value.split(/\s+/).filter(Boolean), txt = $('#itext').value, tab = [];
    if (txt.trim()) { var sep = txt.indexOf('\t') >= 0 ? '\t' : /;/.test(txt.split('\n')[0]) ? ';' : ','; tab.push({ nume: 'Tabelul lipit', randuri: txt.split(/\r?\n/).filter(function (r) { return r.trim(); }).map(function (r) { return imparte(r, sep); }) }); }
    fa('importAnalizeaza', { linkuri: l, tabele: tab }, '', t).then(function (p) { importul = { plan: p, scoase: {} }; deseneaza(); window.scrollTo(0, 0); }).catch(tacut);
  },
  impV: function (x) { importul.v = x.v; deseneaza(); },
  impScoate: function (x) { importul.scoase[x.n] = !importul.scoase[x.n]; deseneaza(); },
  importInapoi: function () { importul = null; deseneaza(); },
  aplicaImport: function (x, t) {
    var l = importul.plan.dosare.filter(function (o) { return !importul.scoase[o.numar]; });
    if (!l.length) return spune('Nu ai ales niciun dosar.', { eroare: true });
    fa('importAplica', { dosare: l, titlu: importul.plan.surse.map(function (s) { return s.nume; }).join(', ') }, '', t).then(function (r) {
      importul = null; mergi('dosare');
      spune(plural(r.dosare, 'dosar adăugat', 'dosare adăugate') + ', ' + plural(r.clienti, 'client', 'clienți') + '. Pornesc prima citire de pe portal.');
      return ACT.verificaAcum({}, null);
    }).catch(tacut);
  },
  anuleazaImport: function (x) { intreaba('Anulezi importul?', 'Se scot dosarele și clienții adăugați de el. Rămân cele la care ai scris între timp o notă, o sarcină sau un termen.', 'Anulează importul', function () { return server('importAnuleaza', { id: x.id }).then(function (r) { spune('Importul a fost anulat.' + (r.pastrate ? ' Au rămas ' + r.pastrate + ', la care ai lucrat.' : '')); }); }, true); },

  verificaAcum: function (x, t) { return fa('verificaAcum', {}, '', t).then(function (r) { spune(r.pornit ? 'Verificarea pornește. Poți lucra mai departe.' : 'O verificare este deja în curs.'); vegheaza.cerut = true; if (r.pornit) { vegheaza.vechea = S.rulare ? S.rulare.id : ''; vegheaza.panaLa = Date.now() + 5 * 60 * 1000; if ($('#mers')) $('#mers').textContent = 'pornește o verificare…'; } if (DEMO) DEMO.porneste(); vegheaza(); }).catch(tacut); },
  demoVerifica: function () { DEMO.schimba(); ACT.verificaAcum({}, null); },
  salveazaSetari: function (x, t) { var v = citesteForma($('#fset')); v.ore = v.ore.split(/[^\d]+/).filter(Boolean); v.mementouri = v.mementouri.split(/[^\d]+/).filter(Boolean); fa('setariSalveaza', v, 'Setările au fost salvate.', t).catch(tacut); },
  instante: function () {
    fereastra('Instanțe verificate automat', h`<div>${optInst('').slice(1).filter(function (i) { return i[0] !== 'ICCJ'; }).sort(function (a, b) { return (S.netrecute.indexOf(b[0]) >= 0) - (S.netrecute.indexOf(a[0]) >= 0); }).map(function (i) { return h`<label class="bif"><input type="checkbox" name="i" data-lista="1" value="${i[0]}" ${brut(S.netrecute.indexOf(i[0]) >= 0 ? 'checked' : '')}>${i[1]}</label>`; })}</div>`, [['Salvează', 'p', function (v) { return server('setariSalveaza', { instanteNetrecute: v.i || [] }).then(function () { spune('Lista a fost salvată.'); }); }]]);
  },
  raport: function (x, t) { fa('raport', {}, '', t).then(function (r) { arataMail(r.subiect, r.html); }).catch(tacut); },
  vezMail: function (x) { var m = DEMO.mailuri()[+x.i]; arataMail(m.subject, m.htmlBody); },
  calendarAcum: function (x, t) { fa('calendarAcum', {}, '', t).then(function (r) { spune(r.ramase ? 'Calendarul se completează; restul termenelor intră în câteva minute.' : 'Calendarul este la zi.'); }).catch(tacut); },
  exporta: function (x, t) { fa('exportFoaie', {}, '', t).then(function (r) { fereastra('Exportul este gata', h`<p>Este o foaie în contul tău Google. Din ea: Fișier, Descarcă, Microsoft Excel.</p><p><a class="b p" href="${r.url}" target="_blank" rel="noopener">Deschide foaia</a></p>`, []); }).catch(tacut); },
  copii: function (x, t) {
    fa('copii', {}, '', t).then(function (l) {
      fereastra('Copii de siguranță', h`<p class="sec">Una pe zi, făcută la prima verificare.</p>${l.length ? alegere('z', 'Restaurează starea din', l.map(function (z) { return [z, dataLunga(z)]; })) : h`<p>Nicio copie încă.</p>`}`, [['Fă o copie acum', '', function () { return server('copieAcum').then(function () { spune('Copia de azi este gata.'); }); }]].concat(l.length ? [['Restaurează', 'r', function (v, b, w) { intreaba('Restaurezi starea din ' + dataScurta(v.z) + '?', 'Tot ce ai adăugat sau schimbat după acea copie se pierde.', 'Restaurează', function () { return server('restaureaza', { ziua: v.z }).then(function () { w.close(); spune('Datele au fost restaurate.'); }); }, true); return false; }]] : []));
    }).catch(tacut);
  }
};
function inchideMandat(l, stare) {
  function du() { return server('dosareStare', { ids: l, stare: stare }).then(function (r) {
    alese = {}; deseneaza();
    spune(stare === 'incheiat' ? 'Mandat încheiat. Dosarul nu se mai verifică.' : 'Redeschis. Se verifică din nou.');
    if (r.clientiFaraDosare.length) setTimeout(function () { intreaba('Oprești și căutarea după nume?', r.clientiFaraDosare.map(function (i) { return clientul(i).nume; }).join(', ') + ' nu mai are niciun dosar activ. Dacă oprești, nu se mai caută dosare noi pe acest nume.', 'Oprește căutarea', function () { return server('clientiStare', { ids: r.clientiFaraDosare, activ: false }).then(function () { spune('Clientul a fost trecut la încheiați.'); }); }); }, 0);
  }); }
  if (stare === 'activ') return du().catch(function (e) { spune(e.message, { eroare: true }); });
  setTimeout(function () { intreaba(l.length > 1 ? 'Închizi mandatul la ' + plural(l.length, 'dosar', 'dosare') + '?' : 'Închizi mandatul?', 'Se oprește verificarea și dispar mementourile viitoare. Îl poți redeschide oricând. Datele de pe portal se șterg după 1095 de zile, notele tale rămân.', 'Mandat încheiat', du); }, 0);
}
function formaSarcina(s) {
  s = s || {};
  fereastra(s.id ? 'Modifică sarcina' : 'Sarcină nouă', h`${camp('text', 'Ce ai de făcut', s.text, { extra: 'autofocus maxlength="500"' })}${camp('limita', 'Până la', s.limita, { tip: 'date', ajutor: 'Opțional' })}${alegere('dosarId', 'Dosar', optDosare('Fără dosar'), s.dosarId)}${alegere('clientId', 'Client', optClienti('Fără client'), s.clientId)}`,
    [].concat(s.id ? [['Șterge', 'r', function () { return server('sarcinaSterge', { id: s.id }).then(function () { spune('Sarcina a fost ștearsă.'); }); }]] : [], [['Salvează', 'p', function (v) { return server('sarcinaSalveaza', { id: s.id, text: v.text, limita: v.limita, dosarId: v.dosarId, clientId: v.clientId }).then(function () { spune('Sarcina a fost salvată.'); }); }]]));
}
/* E-mailul își are stilurile lui, de aceea stă într-un cadru separat de pagină. */
function arataMail(t, html) {
  var f = fereastra(t, h`<div class="mail" style="border:1px solid var(--linie);border-radius:6px;overflow:hidden"></div>`, [], { lat: true });
  $('.mail', f).attachShadow({ mode: 'open' }).innerHTML = html;
}
/* Un rând de tabel lipit, cu ghilimele pentru celulele care conțin separatorul. */
function imparte(r, sep) {
  var o = [], c = '', in2 = false;
  for (var i = 0; i < r.length; i++) {
    if (r[i] === '"') { if (in2 && r[i + 1] === '"') { c += '"'; i++; } else in2 = !in2; } else if (r[i] === sep && !in2) { o.push(c); c = ''; } else c += r[i];
  }
  o.push(c);
  return o.map(function (x) { return x.trim(); });
}

/* Pornirea */
ruta = dinHash();
server('stare').then(function (r) {
  S = r; deseneaza();
  if (S.rulare && !S.rulare.gata) vegheaza();
}).catch(function (e) { $('#radacina').innerHTML = pune(h`<div class="incarca">${SIGLA}<p>${e.message}</p><button class="b" onclick="location.reload()">Încearcă din nou</button></div>`); });
/* Telefonul ține pagina deschisă zile întregi: la revenire se citesc datele noi. */
var plecat = 0;
document.addEventListener('visibilitychange', function () {
  if (document.hidden) plecat = Date.now();
  else if (S && plecat && Date.now() - plecat > 5 * 60 * 1000 && !$('dialog[open]') && !importul) reincarca().catch(tacut);
});
