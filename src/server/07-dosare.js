/* Întrebări despre dosare folosite de verificare, e-mailuri, calendar și raport. */

function etapaCurenta(d, azi) {
  var e = d.etape || [];
  var cuTermen = e.filter(function (x) { return x.sedinte.some(function (s) { return s.data >= azi && !s.disparut; }); });
  return cuTermen[cuTermen.length - 1] || e[e.length - 1] || null;
}
function instDosar(d, azi) {
  var e = etapaCurenta(d, azi);
  return e ? e.inst : d.inst || '';
}
function neverificat(d, azi, lista) {
  var i = instDosar(d, azi);
  return !!i && !pePortalulVechi(i, lista);
}
function numeClienti(d) {
  return (d.clienti || []).map(function (id) { var c = Depozit.ia('clienti', id); return c ? c.nume : ''; }).filter(Boolean).join(', ');
}
function obiectDosar(d, azi) { var e = etapaCurenta(d, azi); return (e && e.obiect) || d.obiect || ''; }
function stadiuDosar(d, azi) { var e = etapaCurenta(d, azi); return (e && e.stadiu) || d.stadiu || ''; }

/* Toate termenele: ședințe de pe portal, termene limită confirmate și termene adăugate manual. */
function toateTermenele(dela, panala) {
  var r = [];
  Depozit.toate('dosare').forEach(function (d) {
    if (d.stare !== 'activ') return;
    (d.etape || []).forEach(function (e) {
      e.sedinte.forEach(function (s) {
        if (s.data < dela || (panala && s.data > panala)) return;
        r.push({ cheie: 's:' + d.id + ':' + s.id, fel: 'sedinta', data: s.data, ora: s.ora, dosar: d, inst: e.inst, complet: s.complet, titlu: 'Ședință', disparut: !!s.disparut, solutie: spuneSolutia(s) });
      });
    });
  });
  Depozit.toate('termene').forEach(function (t) {
    if (t.stare !== 'activ' || !t.data || t.data < dela || (panala && t.data > panala)) return;
    var d = t.dosarId ? Depozit.ia('dosare', t.dosarId) : null;
    if (d && d.stare !== 'activ') return;
    r.push({ cheie: 't:' + t.id, fel: t.tip, data: t.data, ora: t.ora || '', dosar: d, clientId: t.clientId, inst: t.inst || (d ? instDosar(d, dela) : ''), complet: t.complet || '', titlu: t.titlu, loc: t.loc || '', disparut: false, solutie: '' });
  });
  return r.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : (a.ora || '99') < (b.ora || '99') ? -1 : (a.ora || '99') > (b.ora || '99') ? 1 : 0; });
}

/* Zile cu două sau mai multe înfățișări. Termenele limită nu se pun: nu cer prezența undeva. */
function suprapuneri(dela, panala) {
  var z = {};
  toateTermenele(dela, panala).forEach(function (t) {
    if (t.fel === 'limita' || t.disparut || t.solutie) return;
    (z[t.data] = z[t.data] || []).push(t);
  });
  return Object.keys(z).sort().filter(function (d) {
    var c = {};
    z[d].forEach(function (t) { c[t.dosar ? t.dosar.id : t.cheie] = 1; });
    return Object.keys(c).length > 1;
  }).map(function (d) { return { data: d, termene: z[d] }; });
}

/* Fără mișcare: niciun termen viitor și nicio schimbare de N luni. */
function ultimaMiscare(d) {
  var u = '';
  (d.etape || []).forEach(function (e) {
    if (e.modificat && e.modificat.slice(0, 10) > u) u = e.modificat.slice(0, 10);
    e.sedinte.forEach(function (s) { if (s.data > u) u = s.data; });
  });
  return u || (d.creat || '').slice(0, 10);
}
function faraMiscare(d, azi, luni, cuManuale) {
  if (d.stare !== 'activ' || (cuManuale && cuManuale[d.id])) return false;
  var u = ultimaMiscare(d);
  if (!u || u >= azi) return false;
  var p = azi.split('-').map(Number), n = p[0] * 12 + p[1] - 1 - luni;
  var prag = Math.floor(n / 12) + '-' + doua(n % 12 + 1) + '-' + doua(Math.min(p[2], 28));
  return u < prag;
}
function dosareCuManuale(azi) {
  var o = {};
  Depozit.toate('termene').forEach(function (t) { if (t.dosarId && t.stare === 'activ' && t.data >= azi) o[t.dosarId] = 1; });
  return o;
}

/* Din soluțiile cu cale de atac face propuneri de termen limită. Devin active doar după confirmare. */
function propuneCaiAtac(dosar, azi, zileInapoi) {
  var prag = plusZile(azi, -zileInapoi), n = 0;
  var are = {};
  Depozit.toate('termene').forEach(function (t) { if (t.dosarId === dosar.id && t.sedintaId) are[t.sedintaId] = t; });
  (dosar.etape || []).forEach(function (e) {
    var ultim = null;
    e.sedinte.forEach(function (s) {
      if (s.data > azi || s.data < prag) return;
      var c = gasesteCaleAtac(spuneSolutia(s));
      if (c && c.unitate !== 'ore') ultim = [s, c];
    });
    if (!ultim) return;
    var s = ultim[0], c = ultim[1];
    if (are[s.id]) return;
    var t = {
      id: uid('t'), tip: 'limita', fel: c.fel, titlu: titluCale(c.fel), dosarId: dosar.id, sedintaId: s.id, inst: e.inst,
      durata: c.durata, regula: c.unitate, dela: c.dela, comunicat: '', data: '', ora: '', stare: 'propus', creat: acumISO(), textSolutie: spuneSolutia(s)
    };
    if (c.dela === 'pronuntare') {
      t.comunicat = s.pronuntat || s.data;
      t.data = calculTermen(t.comunicat, t.durata, t.regula).data;
    }
    Depozit.pune('termene', t);
    n++;
  });
  return n;
}
function titluCale(fel) {
  return { apel: 'Termen de apel', recurs: 'Termen de recurs', contestatie: 'Termen de contestație', plangere: 'Termen de plângere', reexaminare: 'Termen de reexaminare' }[fel] || 'Termen limită';
}
