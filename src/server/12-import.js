/* Importul listelor existente. Nimic nu se salvează la analiză; aplicarea se poate anula.
   Recunoaște trei forme de tabel:
   1. „Este client? | Nume | … | Numerele dosarelor” – alegerea clienților
   2. „Clientul meu | Numărul dosarului | Instanța” – completări
   3. orice tabel care are o coloană cu numărul dosarului (Ajust, dosarul electronic, o listă proprie) */

var COLOANE = {
  numar: /^(NUMARUL? (DE |DOSARULUI|DOSAR)|NR DOSAR|NUMAR DOSAR|DOSAR|NUMAR|NR DOSARULUI|DOSARUL)/,
  inst: /^(INSTANTA|INSTITUTI)/, obiect: /^OBIECT/, stadiu: /^STADIU/, complet: /^COMPLET/, sectie: /^SECTI/,
  client: /^CLIENT/, parti: /^(PARTI|PARTEA 1|PARTILE|NUME PARTI)/, parti2: /^CELELALTE PARTI/,
  data: /^(TERMEN|DATA TERMEN|URMATORUL TERMEN|PRIMUL TERMEN|DATA SEDINT|DATA$)/, ora: /^ORA/, obs: /^OBSERVATI/
};

/* „apelant: POPESCU ION; intimat: X SRL; Y SRL” – calitatea se păstrează până la următoarea. */
function citesteParti(s) {
  var cal = '', r = [];
  String(s || '').split(/;|\n/).forEach(function (b) {
    b = curat(b);
    var m = b.match(/^([a-zăâîșțşţ][a-zăâîșțşţ \/-]{2,40}):\s*(.+)$/i);
    if (m && m[1].split(' ').length <= 4) { cal = curat(m[1]); b = curat(m[2]); }
    if (b) r.push({ nume: b, calitate: cal ? cal.charAt(0).toUpperCase() + cal.slice(1).toLowerCase() : '' });
  });
  return r;
}
function numereDin(s) {
  return String(s || '').split(/[,;\s]+/).map(normNumar).filter(esteNumar);
}

function citesteTabel(t, d) {
  var cap = -1, col = null, fel = '';
  for (var i = 0; i < Math.min(t.randuri.length, 15) && cap < 0; i++) {
    var h = t.randuri[i].map(normText);
    if (h.some(function (x) { return /^ESTE CLIENT/.test(x); }) && h.some(function (x) { return /DOSARELOR/.test(x); })) {
      fel = 'clienti'; cap = i;
      col = { da: h.findIndex(function (x) { return /^ESTE CLIENT/.test(x); }), nume: h.indexOf('NUME'), numere: h.findIndex(function (x) { return /^NUMERELE DOSARELOR/.test(x); }) };
    } else {
      var c = {};
      h.forEach(function (x, k) { Object.keys(COLOANE).some(function (n) { if (c[n] === undefined && COLOANE[n].test(x)) { c[n] = k; return true; } return false; }); });
      if (c.numar !== undefined) { fel = 'dosare'; cap = i; col = c; }
    }
  }
  if (cap < 0) {
    /* Fără cap de tabel: o simplă listă de numere. */
    var n = 0;
    t.randuri.forEach(function (r) { r.forEach(function (v) { numereDin(v).forEach(function (x) { n++; adauga(d, x, t.nume); }); }); });
    d.surse.push({ nume: t.nume, fel: n ? 'listă de numere' : 'nerecunoscut', randuri: n });
    if (!n) d.probleme.push('În „' + t.nume + '” nu am găsit nicio coloană cu numere de dosar.');
    return;
  }
  var nr = 0;
  for (var j = cap + 1; j < t.randuri.length; j++) {
    var r = t.randuri[j], v = function (k) { return col[k] === undefined || col[k] < 0 ? '' : r[col[k]]; };
    if (fel === 'clienti') {
      var nume = curat(v('nume')), ale = numereDin(v('numere'));
      if (!nume || !ale.length) continue;
      nr++;
      var da = normText(v('da')) === 'DA' && !/\?/.test(String(v('da')));
      ale.forEach(function (x) {
        var o = adauga(d, x, t.nume);
        if (!o.parti.some(function (p) { return normText(p.nume) === normText(nume); })) o.parti.push({ nume: nume, calitate: '' });
        if (da) alege(d, o, nume);
      });
      continue;
    }
    var numar = normNumar(v('numar'));
    if (!numar) continue;
    if (!esteNumar(numar)) { d.probleme.push('Rândul ' + (j + 1) + ' din „' + t.nume + '”: „' + curat(v('numar')).slice(0, 40) + '” nu arată ca un număr de dosar.'); continue; }
    nr++;
    var o2 = adauga(d, numar, t.nume), cod = codInstanta(curat(v('inst')));
    if (v('inst') && !cod) d.probleme.push('Instanță nerecunoscută la ' + numar + ': „' + curat(v('inst')).slice(0, 60) + '”.');
    if (cod && o2.instante.indexOf(cod) < 0) o2.instante.push(cod);
    if (!o2.obiect) o2.obiect = curat(v('obiect'));
    if (!o2.stadiu) o2.stadiu = curat(v('stadiu'));
    var parti = citesteParti([v('parti'), v('parti2')].filter(Boolean).join('; '));
    parti.forEach(function (p) {
      var ex = o2.parti.filter(function (q) { return normText(q.nume) === normText(p.nume); })[0];
      if (!ex) o2.parti.push(p); else if (!ex.calitate) ex.calitate = p.calitate;
    });
    citesteNumeClienti(v('client')).forEach(function (n2) { alege(d, o2, n2); });
    var data = citesteData(v('data'));
    if (data) {
      var ora = citesteOra(v('ora')) || citesteOra(String(v('data')).replace(/^\S+/, ''));
      if (!o2.termene.some(function (x) { return x.data === data && x.ora === ora; })) o2.termene.push({ data: data, ora: ora, complet: curat(v('complet')), inst: cod });
    }
  }
  d.surse.push({ nume: t.nume, fel: fel === 'clienti' ? 'alegerea clienților' : 'listă de dosare', randuri: nr });
}
function citesteNumeClienti(v) { return String(v || '').split(/;|\n/).map(curat).filter(function (x) { return x.length > 2; }); }
function adauga(d, numar, sursa) {
  var k = numar.toLowerCase(), o = d.dupa[k];
  if (!o) { o = d.dupa[k] = { numar: numar, instante: [], parti: [], clienti: [], termene: [], obiect: '', stadiu: '', surse: [], propus: '' }; d.lista.push(o); }
  if (o.surse.indexOf(sursa) < 0) o.surse.push(sursa);
  return o;
}
function alege(d, o, nume) {
  var k = normText(nume);
  if (!d.clienti[k]) d.clienti[k] = curat(nume);
  if (o.clienti.indexOf(d.clienti[k]) < 0) o.clienti.push(d.clienti[k]);
}

/* tabele: [{nume, randuri: [[celule]]}] */
function analizeazaTabele(tabele) {
  var d = { dupa: {}, lista: [], clienti: {}, surse: [], probleme: [] };
  Depozit.toate('clienti').forEach(function (c) { d.clienti[normText(c.nume)] = c.nume; });
  tabele.forEach(function (t) { citesteTabel(t, d); });
  var alesi = Object.keys(d.clienti).map(function (k) { return d.clienti[k]; });
  var existente = {};
  Depozit.toate('dosare').forEach(function (x) { existente[x.numar.toLowerCase()] = x; });
  d.lista.forEach(function (o) {
    o.exista = !!existente[o.numar.toLowerCase()];
    if (!o.clienti.length) {
      var g = alesi.filter(function (n) { return o.parti.some(function (p) { return esteNumele({ nume: n }, p.nume); }); });
      if (g.length) o.propus = g[0];
    }
  });
  /* Nume foarte apropiate: se arată, nu se unesc singure. */
  var asem = [], f = {};
  alesi.forEach(function (n) { var k = normNume(n).split(' ').sort().join(' '); if (f[k] && f[k] !== n) asem.push([f[k], n]); else f[k] = n; });
  return {
    dosare: d.lista, surse: d.surse, probleme: d.probleme.slice(0, 60), asemanatoare: asem,
    total: d.lista.length, noi: d.lista.filter(function (o) { return !o.exista; }).length,
    cuClient: d.lista.filter(function (o) { return o.clienti.length; }).length,
    propuse: d.lista.filter(function (o) { return o.propus; }).length,
    faraClient: d.lista.filter(function (o) { return !o.clienti.length && !o.propus; }).length
  };
}
function citesteFoi(linkuri) {
  var t = [];
  linkuri.forEach(function (l) {
    var m = String(l).match(/\/d\/([\w-]{20,})/) || String(l).match(/^([\w-]{30,})$/);
    if (!m) throw new Error('„' + String(l).slice(0, 60) + '” nu este un link Google Sheets.');
    var c;
    try { c = SpreadsheetApp.openById(m[1]); } catch (e) { throw new Error('Nu pot deschide foaia ' + String(l).slice(0, 60) + '. Verifică linkul și contul.'); }
    c.getSheets().forEach(function (f) {
      if (f.getLastRow() > 0) t.push({ nume: c.getName() + (c.getSheets().length > 1 ? ' / ' + f.getName() : ''), randuri: f.getDataRange().getValues() });
    });
  });
  return t;
}

/* Salvează planul văzut în previzualizare. Dosarele existente se completează, nu se dublează. */
function aplicaImport(plan, titlu) {
  return cuLacat(function () {
    var acum = acumISO(), azi = acum.slice(0, 10), im = { id: uid('i'), la: acum, titlu: titlu, clienti: [], dosare: [], termene: [], completate: [] };
    var cl = {}, ds = {};
    Depozit.toate('clienti').forEach(function (c) { cl[normText(c.nume)] = c; });
    Depozit.toate('dosare').forEach(function (d) { ds[d.numar.toLowerCase()] = d; });
    function client(n) {
      var k = normText(n), c = cl[k];
      if (!c) {
        c = cl[k] = { id: uid('c'), nume: curat(n), tip: esteFirma(n) ? 'pj' : 'pf', tel: '', email: '', obs: '', variante: [], activ: true, cauta: true, cautate: [], creat: acum };
        Depozit.pune('clienti', c); im.clienti.push(c.id);
      }
      return c.id;
    }
    plan.forEach(function (o) {
      var numar = normNumar(o.numar);
      if (!esteNumar(numar)) return;
      var d = ds[numar.toLowerCase()], ids = (o.clienti || []).map(client);
      if (!d) {
        d = ds[numar.toLowerCase()] = {
          id: uid('d'), numar: numar, clienti: ids, propus: !ids.length && o.propus ? client(o.propus) : '', stare: 'activ', urmarit: true, etape: [], citit: false,
          inst: (o.instante || [])[0] || instDinNumar(numar), obiect: o.obiect || '', stadiu: o.stadiu || '', parti: (o.parti || []).slice(0, 60), legate: [], creat: acum, sursa: 'import'
        };
        Depozit.pune('dosare', d); im.dosare.push(d.id);
      } else {
        var inainte = { id: d.id, clienti: d.clienti.slice(), propus: d.propus || '', inst: d.inst || '', obiect: d.obiect || '', stadiu: d.stadiu || '', parti: d.parti || [] };
        var s = JSON.stringify(d);
        if (!d.clienti.length && ids.length) { d.clienti = ids; d.propus = ''; }
        if (!d.inst) d.inst = (o.instante || [])[0] || '';
        if (!d.obiect) d.obiect = o.obiect || '';
        if (!d.stadiu) d.stadiu = o.stadiu || '';
        if (!(d.parti || []).length) d.parti = (o.parti || []).slice(0, 60);
        if (JSON.stringify(d) !== s) { Depozit.pune('dosare', d); im.completate.push(inainte); }
      }
      /* Termenele din listă intră ca termene proprii numai unde portalul nu le aduce. */
      if (!neverificat(d, azi)) return;
      (o.termene || []).forEach(function (t) {
        if (t.data < azi || Depozit.toate('termene').some(function (x) { return x.dosarId === d.id && x.data === t.data; })) return;
        var x = { id: uid('t'), tip: 'manual', fel: 'sedinta', titlu: 'Ședință', dosarId: d.id, clientId: '', inst: t.inst || d.inst, complet: t.complet || '', data: t.data, ora: t.ora || '', stare: 'activ', creat: acum };
        Depozit.pune('termene', x); im.termene.push(x.id);
      });
    });
    Depozit.pune('importuri', im);
    return im;
  });
}
/* Anularea scoate doar ce a adăugat importul și pe ce nu s-a lucrat între timp. */
function anuleazaImport(id) {
  return cuLacat(function () {
    var im = Depozit.ia('importuri', id), pastrate = 0;
    if (!im || im.anulat) throw new Error('Importul nu mai poate fi anulat.');
    function folosit(camp, x) {
      return ['note', 'sarcini', 'termene'].some(function (t) { return Depozit.toate(t).some(function (n) { return n[camp] === x && im.termene.indexOf(n.id) < 0 && n.stare !== 'propus'; }); });
    }
    im.dosare.forEach(function (d) {
      if (!Depozit.ia('dosare', d)) return;
      if (folosit('dosarId', d)) { pastrate++; return; }
      stergeDosarul(d);
    });
    im.completate.forEach(function (v) { var d = Depozit.ia('dosare', v.id); if (d) Depozit.pune('dosare', Object.assign(d, v)); });
    im.clienti.forEach(function (c) {
      if (!Depozit.ia('clienti', c)) return;
      if (folosit('clientId', c) || Depozit.toate('dosare').some(function (d) { return d.clienti.indexOf(c) >= 0 || d.propus === c; })) { pastrate++; return; }
      Depozit.toate('candidati').forEach(function (k) { if (k.clientId === c) Depozit.sterge('candidati', k.id); });
      Depozit.sterge('clienti', c);
    });
    im.anulat = acumISO(); im.pastrate = pastrate;
    Depozit.pune('importuri', im);
    return im;
  });
}
function stergeDosarul(id) {
  ['termene', 'modificari', 'note', 'sarcini'].forEach(function (t) { Depozit.toate(t).forEach(function (x) { if (x.dosarId === id) Depozit.sterge(t, x.id); }); });
  Depozit.toate('dosare').forEach(function (d) { if ((d.legate || []).indexOf(id) >= 0) { d.legate = d.legate.filter(function (x) { return x !== id; }); Depozit.pune('dosare', d); } });
  Depozit.sterge('dosare', id);
}
