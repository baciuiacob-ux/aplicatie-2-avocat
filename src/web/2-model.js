/* Ce se poate afla din starea primită: legături, termene, suprapuneri, etichete. */

function gaseste(t, id) { return id ? S[t].filter(function (x) { return x.id === id; })[0] || null : null; }
function clientul(id) { return gaseste('clienti', id); }
function dosarul(id) { return gaseste('dosare', id); }
function instN(c) { return S.instante[c] || c || ''; }
function clientiiD(d) { return d.clienti.map(clientul).filter(Boolean); }
function numeC(d) { return clientiiD(d).map(function (c) { return c.nume; }).join(', '); }
function etapaD(d) {
  var e = d.etape || [], v = e.filter(function (x) { return x.sedinte.some(function (s) { return s.data >= S.azi && !s.disparut; }); });
  return v[v.length - 1] || e[e.length - 1] || null;
}
function instD(d) { var e = etapaD(d); return e ? e.inst : d.inst || ''; }
function obiectD(d) { var e = etapaD(d); return (e && e.obiect) || d.obiect || ''; }
function stadiuD(d) { var e = etapaD(d); return (e && e.stadiu) || d.stadiu || ''; }
function partiD(d) { var e = etapaD(d); return e && e.parti.length ? e.parti : d.parti || []; }
function nevD(d) { var i = instD(d); return !!i && S.netrecute.indexOf(i) < 0; }
function activ(d) { return d.stare === 'activ'; }
function solutia(s) { return solutieIntreaga(s, '\n'); }

function scurteazaInst(c) {
  return instN(c).replace('Judecătoria ', 'Jud. ').replace('Tribunalul ', 'Trib. ').replace('Curtea de Apel ', 'C.A. ').replace('Înalta Curte de Casație și Justiție', 'Înalta Curte').replace(/Sectorul (\d) București/, 'Sector $1');
}
/* „X c. Y”: prima parte de fiecare fel; restul se numără. */
function titluParti(d) {
  var p = partiD(d);
  if (!p.length) return '';
  var c0 = normText(p[0].calitate), alta = p.filter(function (x) { return normText(x.calitate) !== c0; })[0] || p[1];
  if (!alta) return p[0].nume;
  var rest = p.length - 2;
  return p[0].nume + ' c. ' + alta.nume + (rest > 0 ? ' și ' + (rest === 1 ? 'încă o parte' : 'alte ' + plural(rest, '', 'părți')) : '');
}

function termene(dela, panala, f) {
  var r = [];
  S.dosare.forEach(function (d) {
    if (!activ(d)) return;
    (d.etape || []).forEach(function (e) {
      e.sedinte.forEach(function (s) {
        if (s.data >= dela && (!panala || s.data <= panala)) r.push({ fel: 'sedinta', data: s.data, ora: s.ora, d: d, inst: e.inst, complet: s.complet, s: s, titlu: 'Ședință', disparut: s.disparut, gata: !!solutia(s) });
      });
    });
  });
  S.termene.forEach(function (t) {
    if (t.stare !== 'activ' || !t.data || t.data < dela || (panala && t.data > panala)) return;
    var d = dosarul(t.dosarId);
    if (d && !activ(d)) return;
    r.push({ fel: t.tip, data: t.data, ora: t.ora, d: d, c: clientul(t.clientId), inst: t.inst || (d ? instD(d) : ''), complet: t.complet, t: t, titlu: t.titlu });
  });
  if (f) r = r.filter(f);
  return r.sort(function (a, b) { return a.data === b.data ? ((a.ora || '99') < (b.ora || '99') ? -1 : (a.ora || '99') > (b.ora || '99') ? 1 : 0) : a.data < b.data ? -1 : 1; });
}
function prezente(l) { return l.filter(function (t) { return t.fel !== 'limita' && !t.disparut && !t.gata; }); }
function eSuprapus(l) { var o = {}; prezente(l).forEach(function (t) { o[t.d ? t.d.id : t.t.id] = 1; }); return Object.keys(o).length > 1; }
function peZile(l) { var o = {}; l.forEach(function (t) { (o[t.data] = o[t.data] || []).push(t); }); return o; }
function urmatorul(d) {
  var m = null;
  (d.etape || []).forEach(function (e) { e.sedinte.forEach(function (s) { if (s.data >= S.azi && !s.disparut && !solutia(s) && (!m || s.data < m.data)) m = s; }); });
  S.termene.forEach(function (t) { if (t.dosarId === d.id && t.tip === 'manual' && t.stare === 'activ' && t.data >= S.azi && (!m || t.data < m.data)) m = t; });
  return m;
}
function miscarea(d) {
  var u = '';
  (d.etape || []).forEach(function (e) { if ((e.modificat || '').slice(0, 10) > u) u = e.modificat.slice(0, 10); e.sedinte.forEach(function (s) { if (s.data > u) u = s.data; }); });
  return u || (d.creat || '').slice(0, 10);
}
function lunaMinus(iso, n) { var p = iso.split('-').map(Number), x = p[0] * 12 + p[1] - 1 - n; return Math.floor(x / 12) + '-' + doua(x % 12 + 1) + '-' + doua(Math.min(p[2], 28)); }
function statD(d) { return activ(d) && !urmatorul(d) && miscarea(d) < lunaMinus(S.azi, S.setari.luniFaraMiscare); }

function deConfirmat() { return S.candidati.filter(function (k) { return k.stare === 'asteapta'; }); }
function clientiPropusi() { return S.dosare.filter(function (d) { return activ(d) && d.propus && !d.clienti.length && clientul(d.propus); }); }
function noutati() { return S.modificari.filter(function (m) { return !m.vazut && dosarul(m.dosarId); }).sort(function (a, b) { return a.la < b.la ? 1 : -1; }); }
function propuneri() { return S.termene.filter(function (t) { var d = dosarul(t.dosarId); return t.stare === 'propus' && (!d || activ(d)); }); }
function sarciniD() { return S.sarcini.filter(function (s) { return !s.gata; }).sort(function (a, b) { return (a.limita || '9') < (b.limita || '9') ? -1 : 1; }); }

function candva(iso) {
  var n = zileIntre(S.azi, iso);
  return n === 0 ? 'azi' : n === 1 ? 'mâine' : n === -1 ? 'ieri' : n > 1 ? 'peste ' + plural(n, 'zi', 'zile') : 'acum ' + plural(-n, 'zi', 'zile');
}
function ziScurt(iso) { var d = dinISO(iso); return ZILE[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + LUNI[d.getUTCMonth()]; }
function laMoment(s) { return s ? (s.slice(0, 10) === S.azi ? 'azi' : s.slice(0, 10) === plusZile(S.azi, -1) ? 'ieri' : dataScurta(s)) + ', ora ' + s.slice(11, 16) : 'niciodată'; }
function mare(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function bani(n, m) { return Number(n || 0).toLocaleString('ro-RO', { maximumFractionDigits: 2 }) + (m === 'EUR' ? ' €' : ' lei'); }

/* Titlul zilei: ce trebuie să știe avocatul întâi. */
function constatare() {
  var l = prezente(termene(S.azi, plusZile(S.azi, 13))), z = peZile(l), azi = z[S.azi] || [];
  function minute(o) { return o ? +o.slice(0, 2) * 60 + +o.slice(3) : null; }
  function unde(t) { return t.inst ? instN(t.inst) : t.titlu; }
  if (azi.length === 1) return { t: 'Azi ai o ședință' + (azi[0].ora ? ', la ' + azi[0].ora : ''), s: [unde(azi[0]), azi[0].d && (numeC(azi[0].d) || azi[0].d.numar)].filter(Boolean).join(', ') + '.' };
  if (azi.length > 1) return { t: 'Azi ai ' + plural(azi.length, '', 'ședințe') + (azi[0].ora ? ', prima la ' + azi[0].ora : ''), s: azi.map(function (t) { return (t.ora ? t.ora + ' ' : '') + unde(t); }).join(', apoi ') + '.' };
  var zs = Object.keys(z).sort().filter(function (d) { return eSuprapus(z[d]); })[0];
  if (zs) {
    var a = z[zs], locuri = {};
    a.forEach(function (t) { locuri[t.inst || t.titlu] = 1; });
    var dif = a.length === 2 && a[0].ora && a[1].ora ? minute(a[1].ora) - minute(a[0].ora) : null;
    return {
      t: mare(ziScurt(zs)).replace(/ (?=[a-z]+$)/, '\u00a0') + ', ai ' + plural(a.length, '', 'ședințe') + (dif === 0 ? ' la aceeași oră' : dif !== null && dif < 180 ? ' la ' + (dif < 60 ? plural(dif, 'minut', 'minute') : dif === 60 ? 'o oră' : Math.floor(dif / 60) + 'h' + (dif % 60 ? doua(dif % 60) : '')) + ' distanță' : ''),
      s: a.map(function (t) { return (t.ora ? t.ora + ' ' : '') + unde(t); }).join(' și ') + '. ' + (Object.keys(locuri).length > 1 ? 'Sunt în locuri diferite: ai timp să ceri substituire.' : 'Sunt în același loc.')
    };
  }
  if (l.length) return { t: 'Următoarea ședință este ' + (zileIntre(S.azi, l[0].data) === 1 ? 'mâine' : ziScurt(l[0].data)) + (l[0].ora ? ', la ' + l[0].ora : ''), s: [unde(l[0]), l[0].d && (numeC(l[0].d) || l[0].d.numar)].filter(Boolean).join(', ') + '.' };
  var urm = prezente(termene(S.azi))[0];
  if (urm) return { t: 'Două săptămâni fără ședințe', s: 'Următoarea este ' + ziScurt(urm.data) + ', la ' + unde(urm) + '.' };
  return { t: S.dosare.length ? 'Nicio ședință fixată' : 'Bun venit', s: S.dosare.length ? 'Când apare un termen pe portal, îl vezi aici.' : 'Începe cu importul dosarelor pe care le ai deja sau adaugă primul client.' };
}
