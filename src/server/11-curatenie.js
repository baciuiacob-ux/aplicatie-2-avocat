/* Păstrarea datelor, copiile de siguranță și exportul. */

var ZILE_PORTAL = 1095, ZILE_STRAINE = 30, ZILE_JURNAL = 90;

/* Dosarele cu mandat încheiat ale căror date de pe portal ajung la termen în cel mult „inainte” zile. */
function deSters(azi, inainte) {
  var cit = sistem('citiri', {});
  return Depozit.toate('dosare').filter(function (d) {
    if (d.stare === 'activ' || !(d.etape || []).length) return false;
    var la = (cit[d.id] && cit[d.id].la) || d.incheiatLa || d.creat;
    return plusZile(la, ZILE_PORTAL) <= plusZile(azi, inainte);
  });
}
function curatenieZilnica() {
  var azi = aziISO();
  if (sistem('curatenie', '') === azi) return;
  copieDeSiguranta(azi);
  cuLacat(function () {
    var sterse = 0;
    deSters(azi, 0).forEach(function (d) {
      Depozit.toate('modificari').filter(function (m) { return m.dosarId === d.id; }).forEach(function (m) { Depozit.sterge('modificari', m.id); });
      Depozit.toate('termene').forEach(function (t) { if (t.dosarId === d.id && t.textSolutie) { delete t.textSolutie; Depozit.pune('termene', t); } });
      d.etape = []; d.citit = false; d.datePortalSterse = azi;
      Depozit.pune('dosare', d);
      sterse++;
    });
    Depozit.toate('candidati').forEach(function (k) {
      if (!k.redus && k.gasit.slice(0, 10) < plusZile(azi, -ZILE_STRAINE)) {
        Depozit.pune('candidati', { id: k.id, clientId: k.clientId, numar: k.numar, inst: k.inst, gasit: k.gasit, stare: k.stare, trimis: true, redus: true });
        sterse++;
      } else if (k.redus && k.stare === 'respins' && k.gasit.slice(0, 10) < plusZile(azi, -ZILE_PORTAL)) { Depozit.sterge('candidati', k.id); sterse++; }
    });
    Depozit.toate('jurnal').forEach(function (j) { if (j.la.slice(0, 10) < plusZile(azi, -ZILE_JURNAL)) Depozit.sterge('jurnal', j.id); });
    var l = sistem('stergeri', []);
    if (sterse) l.unshift({ la: azi, cate: sterse });
    puneSistem('stergeri', l.filter(function (x) { return x.la > plusZile(azi, -ZILE_PORTAL); }));
    puneSistem('curatenie', azi);
  });
}

/* Copia zilnică: tot conținutul, ca text, în altă foaie de calcul; se păstrează 30 de zile. */
function foaieCopii() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('COPII');
  if (id) return SpreadsheetApp.openById(id);
  var f = SpreadsheetApp.create('Dosare – copii de siguranță');
  p.setProperty('COPII', f.getId());
  return f;
}
function copieDeSiguranta(azi) {
  Depozit.uita();
  var tot = {};
  TABELE.forEach(function (t) { if (t !== 'jurnal') tot[t] = Depozit.toate(t); });
  var s = JSON.stringify(tot), r = [];
  for (var i = 0; i < s.length; i += MARIME_BUCATA) r.push(['§' + s.slice(i, i + MARIME_BUCATA)]);
  var c = foaieCopii(), veche = c.getSheetByName(azi);
  if (veche && c.getSheets().length > 1) c.deleteSheet(veche);
  else if (veche) veche.setName('înlocuită ' + acumISO().slice(11, 19).replace(/:/g, '-'));
  var f = c.insertSheet(azi);
  if (r.length > f.getMaxRows()) f.insertRowsAfter(f.getMaxRows(), r.length - f.getMaxRows());
  f.getRange(1, 1, r.length, 1).setNumberFormat('@').setValues(r);
  var prag = plusZile(azi, -setari().zileCopii);
  c.getSheets().forEach(function (x) { var n = x.getName(); if (/^\d{4}-\d\d-\d\d$/.test(n) && n < prag) c.deleteSheet(x); });
  SpreadsheetApp.flush();
}
function listaCopii() {
  return foaieCopii().getSheets().map(function (f) { return f.getName(); }).filter(function (n) { return /^\d{4}-\d\d-\d\d$/.test(n); }).sort().reverse();
}
function restaureazaCopia(ziua) {
  var f = foaieCopii().getSheetByName(ziua);
  if (!f) throw new Error('Copia din ' + ziua + ' nu mai există.');
  var tot = JSON.parse(f.getDataRange().getValues().map(function (r) { return String(r[0]).slice(1); }).join(''));
  cuLacat(function () {
    /* Legătura cu calendarul și lista e-mailurilor trimise rămân cele de acum, ca să nu apară dubluri. */
    var pastrate = ['calendarId', 'calendarEv', 'mailuri', 'raportTrimis', 'suprapuneri', 'avertizat', 'curatenie', 'rulare'];
    TABELE.forEach(function (t) {
      if (t === 'jurnal' || !tot[t]) return;
      var noi = {};
      tot[t].forEach(function (x) { noi[x.id] = 1; });
      Depozit.toate(t).forEach(function (x) { if (!noi[x.id] && !(t === 'sistem' && pastrate.indexOf(x.id) >= 0)) Depozit.sterge(t, x.id); });
      tot[t].forEach(function (x) { if (!(t === 'sistem' && pastrate.indexOf(x.id) >= 0)) Depozit.pune(t, x); });
    });
  });
}

/* O foaie nouă, ușor de citit și de descărcat ca Excel. */
function exportFoaie() {
  var azi = aziISO(), c = SpreadsheetApp.create('Export dosare ' + azi), urm = {};
  toateTermenele(azi).forEach(function (t) { if (t.dosar && t.fel !== 'limita' && !urm[t.dosar.id]) urm[t.dosar.id] = t; });
  function pune(nume, cap, r) {
    var f = c.insertSheet(nume), v = [cap].concat(r);
    if (v.length > f.getMaxRows()) f.insertRowsAfter(f.getMaxRows(), v.length - f.getMaxRows());
    f.getRange(1, 1, v.length, cap.length).setNumberFormat('@').setValues(v.map(function (x) { return x.map(function (y) { return String(y === undefined || y === null ? '' : y).slice(0, 49000); }); }));
    f.getRange(1, 1, 1, cap.length).setFontWeight('bold');
    f.setFrozenRows(1);
  }
  var dn = function (id) { var d = Depozit.ia('dosare', id); return d ? d.numar : ''; }, cn = function (id) { var x = Depozit.ia('clienti', id); return x ? x.nume : ''; };
  pune('Dosare', ['Număr', 'Client', 'Instanța', 'Stadiu', 'Obiect', 'Părți', 'Termen următor', 'Ora', 'Stare'], Depozit.toate('dosare').map(function (d) {
    var e = etapaCurenta(d, azi), t = urm[d.id];
    return [d.numar, numeClienti(d), numeInstanta(instDosar(d, azi)), stadiuDosar(d, azi), obiectDosar(d, azi), (e ? e.parti : d.parti || []).map(function (p) { return p.nume + (p.calitate ? ' (' + p.calitate + ')' : ''); }).join('; '), t ? t.data : '', t ? t.ora : '', d.stare === 'activ' ? 'în curs' : 'mandat încheiat'];
  }));
  pune('Clienți', ['Nume', 'Telefon', 'E-mail', 'Observații', 'Activ'], Depozit.toate('clienti').map(function (x) { return [x.nume, x.tel, x.email, x.obs, x.activ ? 'da' : 'nu']; }));
  pune('Termene', ['Data', 'Ora', 'Ce', 'Dosar', 'Client', 'Instanța', 'Completul'], toateTermenele(azi).map(function (t) { return [t.data, t.ora, t.titlu, t.dosar ? t.dosar.numar : '', t.dosar ? numeClienti(t.dosar) : cn(t.clientId), numeInstanta(t.inst), t.complet]; }));
  pune('Note', ['Data', 'Dosar', 'Client', 'Text'], Depozit.toate('note').map(function (n) { return [n.creat, dn(n.dosarId), cn(n.clientId), n.text]; }));
  pune('Sarcini', ['Text', 'Până la', 'Dosar', 'Client', 'Gata'], Depozit.toate('sarcini').map(function (n) { return [n.text, n.limita, dn(n.dosarId), cn(n.clientId), n.gata ? 'da' : 'nu']; }));
  c.deleteSheet(c.getSheets()[0]);
  SpreadsheetApp.flush();
  return c.getUrl();
}
