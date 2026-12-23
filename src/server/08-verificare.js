/* Verificarea portalului: de trei ori pe zi, la orele din setări.
   Google oprește o rulare după 6 minute, așa că lista se parcurge pe bucăți: fiecare rulare lucrează
   cel mult 4 minute, își notează locul și se reprogramează singură după un minut. */

var BUGET_MS = 4 * 60 * 1000;
var LOT = 15;

/* Punctul de pornire al ceasului zilnic. */
function ruleazaProgramat() { pornesteVerificare('programat'); }
function continuaVerificarea() { stergeDeclansatoare('continuaVerificarea'); verificaMaiDeparte(); }

function pornesteVerificare(motiv) {
  var pornit = cuLacat(function () {
    var r = sistem('rulare', null);
    /* O rulare rămasă neterminată mai mult de două ore este abandonată. */
    if (r && !r.gata && milisecundeDeLa(r.inceput) < 2 * 3600 * 1000) return false;
    var coada = [], frecvente = sistem('frecvente', {}), azi = aziISO();
    Depozit.toate('dosare').forEach(function (d) { if (d.stare === 'activ' && d.urmarit !== false) coada.push(['d', d.id]); });
    Depozit.toate('clienti').forEach(function (c) {
      if (!c.activ || c.cauta === false) return;
      numeDeCautat(c).forEach(function (n, i) {
        var f = frecvente[normNume(n)];
        /* Numele frecvente cer câte o căutare la fiecare instanță: o dată pe zi, nu de trei ori. */
        if (f === undefined) coada.push(['c', c.id, i]);
        else if (f !== azi) { listaNetrecute().forEach(function (inst) { coada.push(['c', c.id, i, inst]); }); frecvente[normNume(n)] = azi; }
      });
    });
    puneSistem('frecvente', frecvente);
    puneSistem('rulare', {
      id: uid('r'), motiv: motiv, inceput: acumISO(), coada: coada, loc: 0, gata: false, cereri: 0,
      dosare: 0, nume: 0, modificari: 0, noi: 0, initiale: 0, erori: [], negasite: [], esecuriLaRand: 0
    });
    return true;
  });
  if (pornit) verificaMaiDeparte();
  return pornit;
}
function milisecundeDeLa(iso) { return dinISOcuOra(acumISO()) - dinISOcuOra(iso); }
function dinISOcuOra(s) {
  var m = String(s).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)/);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : 0;
}

function verificaMaiDeparte() {
  var start = Date.now();
  while (true) {
    Depozit.uita();
    var r = sistem('rulare', null);
    if (!r || r.gata) return;
    if (r.loc >= r.coada.length || r.oprita) break;
    if (Date.now() - start > BUGET_MS) {
      stergeDeclansatoare('continuaVerificarea');
      ScriptApp.newTrigger('continuaVerificarea').timeBased().after(60 * 1000).create();
      return;
    }
    lucreazaLot(r.id, r.coada.slice(r.loc, r.loc + LOT), start + BUGET_MS);
  }
  incheieVerificarea();
}

/* Întâi citește portalul, fără lacăt, ca aplicația să rămână folosibilă; apoi salvează tot lotul odată. */
function lucreazaLot(idRulare, lot, pana) {
  var cereriInainte = _cereri, rez = [], la = 0, esecuri = sistem('rulare', {}).esecuriLaRand || 0;
  for (; la < lot.length; la++) {
    if (la && Date.now() > pana) break;
    var x = lot[la], o = { x: x };
    if (_cereri) Utilities.sleep(PORTAL_PAUZA);
    try {
      if (x[0] === 'd') {
        var d = Depozit.ia('dosare', x[1]);
        if (d) { o.numar = d.numar; o.r = dosarDupaNumar(d.numar); }
      } else {
        var c = Depozit.ia('clienti', x[1]);
        if (c) { o.nume = numeDeCautat(c)[x[2]]; if (o.nume) o.r = dosareDupaNume(o.nume, x[3]); if (o.r && o.r.plin && !x[3]) o.frecvent = true; }
      }
      esecuri = 0;
    } catch (e) {
      if (e.preaMulte && x[0] === 'c' && !x[3]) o.frecvent = true;
      else { o.eroare = e.message; if (!e.preaMulte) esecuri++; }
    }
    rez.push(o);
    if (esecuri >= 5) { la++; break; }
  }
  cuLacat(function () {
    var r = sistem('rulare', null), azi = aziISO(), acum = acumISO(), citiri = sistem('citiri', {});
    if (!r || r.id !== idRulare) return;
    rez.forEach(function (o) {
      if (o.frecvent) {
        var f = sistem('frecvente', {});
        f[normNume(o.nume)] = azi;
        puneSistem('frecvente', f);
        listaNetrecute().forEach(function (inst) { r.coada.push(['c', o.x[1], o.x[2], inst]); });
        return;
      }
      if (o.eroare) {
        r.erori.push({ ce: o.x[0] === 'd' ? 'dosar' : 'nume', id: o.x[1], text: o.eroare });
        if (o.x[0] === 'd') { var z = citiri[o.x[1]] || {}; z.eroare = o.eroare; citiri[o.x[1]] = z; }
        return;
      }
      if (!o.r) return;
      if (o.x[0] === 'd') salveazaDosar(r, o, citiri, azi, acum);
      else salveazaCautare(r, o, azi, acum);
    });
    r.loc += la;
    r.cereri += _cereri - cereriInainte;
    r.esecuriLaRand = esecuri;
    if (esecuri >= 5) r.oprita = true;
    puneSistem('citiri', citiri);
    puneSistem('rulare', r);
  });
}

function salveazaDosar(r, o, citiri, azi, acum) {
  var d = Depozit.ia('dosare', o.x[1]);
  if (!d || d.stare !== 'activ' || d.numar !== o.numar) return;
  r.dosare++;
  var inainte = JSON.stringify(d), p = aplicaPortal(d, o.r, azi), z = citiri[d.id] || {};
  delete z.eroare;
  z.incercat = acum;
  if (p.gol) { z.gol = (z.gol || 0) + 1; r.negasite.push(d.id); } else { z.la = acum; z.gol = 0; }
  citiri[d.id] = z;
  if (p.prima) r.initiale++;
  p.modificari.forEach(function (m) {
    Depozit.pune('modificari', Object.assign({ id: uid('m'), dosarId: d.id, la: acum, vazut: false, trimis: false, rulare: r.id }, m));
    r.modificari++;
  });
  if (JSON.stringify(d) !== inainte) Depozit.pune('dosare', d);
  if (!p.gol) propuneCaiAtac(d, azi, 120);
}

/* Dosare noi după nume. Rămân doar cele necunoscute; avocatul hotărăște dacă sunt ale clientului. */
function salveazaCautare(r, o, azi, acum) {
  var c = Depozit.ia('clienti', o.x[1]);
  if (!c || !c.activ) return;
  r.nume++;
  /* La numele căutate pe instanțe, toate bucățile primei căutări rămân „prima căutare”. */
  var cheieN = c.id + '|' + normNume(o.nume), prime = r.prime || (r.prime = {});
  var stiut = (c.cautate || []).some(function (n) { return n === normNume(o.nume); }), primaOara = !stiut || !!prime[cheieN];
  if (!stiut) prime[cheieN] = 1;
  var stiute = {};
  Depozit.toate('dosare').forEach(function (d) { stiute[d.numar.toLowerCase()] = 1; });
  var cand = {};
  Depozit.toate('candidati').forEach(function (k) { cand[k.clientId + '|' + k.numar.toLowerCase()] = k; });
  o.r.forEach(function (p) {
    if (!p.numar || stiute[p.numar.toLowerCase()]) return;
    var cheie = c.id + '|' + p.numar.toLowerCase(), k = cand[cheie];
    var urm = p.sedinte.filter(function (s) { return s.data >= azi; })[0];
    if (k) {
      /* Același număr la altă instanță: completează candidatul, nu face altul. */
      if (k.stare === 'asteapta' && !k.redus && k.inst !== p.inst && p.data > (k.data || '')) {
        k.inst = p.inst; k.stadiu = p.stadiu; k.data = p.data; k.urmator = urm ? urm.data : k.urmator;
        Depozit.pune('candidati', k);
      }
      return;
    }
    k = {
      id: uid('k'), clientId: c.id, numar: p.numar, inst: p.inst, obiect: p.obiect, stadiu: p.stadiu, data: p.data, categorie: p.categorie,
      parti: p.parti.slice(0, 40), nrParti: p.parti.length, urmator: urm ? urm.data : '', cautat: o.nume, gasit: acum,
      stare: 'asteapta', initial: primaOara, trimis: false
    };
    cand[cheie] = k;
    Depozit.pune('candidati', k);
    r.noi++;
  });
  if (!stiut) { c.cautate = (c.cautate || []).concat([normNume(o.nume)]); Depozit.pune('clienti', c); }
  if (o.r.plin) r.erori.push({ ce: 'limita', id: c.id, text: 'Numele „' + o.nume + '” are peste 1.000 de rezultate; portalul nu le arată pe toate.' });
}

function incheieVerificarea() {
  cuLacat(function () {
    var r = sistem('rulare', null), acum = acumISO();
    if (!r || r.gata) return;
    var reusite = r.dosare + r.nume, stare = sistem('stare', {});
    var ok = !r.oprita && (r.coada.length === 0 || reusite > 0);
    if (ok) stare.ultimaReusita = acum;
    stare.ultima = acum;
    r.gata = true; r.terminat = acum; r.ok = ok;
    puneSistem('stare', stare);
    puneSistem('rulare', r);
    Depozit.pune('jurnal', {
      id: uid('j'), la: r.inceput, terminat: acum, motiv: r.motiv, ok: ok, dosare: r.dosare, nume: r.nume, cereri: r.cereri,
      modificari: r.modificari, noi: r.noi, negasite: r.negasite.length,
      erori: r.erori.length, mesaj: r.oprita ? 'Portalul nu a răspuns, verificarea s-a oprit.' : r.erori.length ? r.erori[0].text : ''
    });
  });
  /* Fiecare pas se încearcă separat: dacă se strică unul, celelalte tot se fac. */
  var pasi = [['e-mailul cu noutăți', trimiteNoutati], ['anunțul de suprapunere', trimiteSuprapuneri], ['calendarul', sincronizeazaCalendar],
    ['raportul de luni', trimiteRaportLuni], ['avertizarea tehnică', trimiteAvertizare], ['curățenia', curatenieZilnica]];
  var gresite = [];
  pasi.forEach(function (p) { try { p[1](); } catch (e) { gresite.push(p[0] + ': ' + e.message); } });
  cuLacat(function () {
    var s = sistem('stare', {});
    s.pasiGresiti = gresite;
    puneSistem('stare', s);
  });
}

function stergeDeclansatoare(functie) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === functie) ScriptApp.deleteTrigger(t); });
}
function puneProgramul() {
  stergeDeclansatoare('ruleazaProgramat');
  setari().ore.forEach(function (o) {
    ScriptApp.newTrigger('ruleazaProgramat').timeBased().everyDays(1).atHour(o).nearMinute(5).inTimezone(FUS).create();
  });
}
