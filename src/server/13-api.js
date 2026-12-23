/* Ce poate cere pagina web. Toate cererile trec prin api(), care întoarce text JSON. */

function api(metoda, date) {
  try {
    if (!Object.prototype.hasOwnProperty.call(API, metoda)) throw new Error('Cerere necunoscută.');
    return JSON.stringify({ ok: true, r: API[metoda](date ? JSON.parse(date) : {}) });
  } catch (e) {
    return JSON.stringify({ ok: false, eroare: e.message || String(e) });
  }
}

function stareCompleta() {
  Depozit.uita();
  var azi = aziISO(), prag = plusZile(azi, -365), r = sistem('rulare', null), o = {};
  ['clienti', 'dosare', 'termene', 'note', 'sarcini', 'candidati', 'importuri'].forEach(function (t) { o[t] = Depozit.toate(t); });
  o.modificari = Depozit.toate('modificari').filter(function (m) { return !m.vazut || m.la > prag; });
  o.jurnal = Depozit.toate('jurnal').slice(-60).reverse();
  o.azi = azi; o.acum = acumISO();
  o.setari = setari();
  o.citiri = sistem('citiri', {});
  o.stare = sistem('stare', {});
  o.mailuri = sistem('mailuri', []);
  o.rulare = r && { id: r.id, inceput: r.inceput, total: r.coada.length, loc: r.loc, gata: r.gata, modificari: r.modificari, noi: r.noi, erori: r.erori.slice(0, 20), oprita: !!r.oprita };
  o.netrecute = listaNetrecute();
  o.instante = INSTANTE;
  o.legaturi = { baza: Depozit.carte().getUrl() };
  o.sterse = deSters(azi, 30).map(function (d) { return d.id; });
  o.cont = Session.getEffectiveUser().getEmail();
  return o;
}

/* Salvează și întoarce starea nouă, ca ecranul să arate mereu ce este cu adevărat salvat. */
function salvand(fn) { var r = cuLacat(fn); return { stare: stareCompleta(), r: r === undefined ? null : r }; }
function cere(v, mesaj) { if (!v) throw new Error(mesaj); return v; }
function dataSauGol(v, mesaj) { if (v && !esteDataISO(v)) throw new Error(mesaj || 'Data nu este corectă.'); return v || ''; }
function oraSauGol(v) { if (v && !esteOra(v)) throw new Error('Ora nu este corectă.'); return v || ''; }
function lung(s, n) { return String(s || '').trim().slice(0, n || 20000); }

function salveazaClientul(p) {
  var nume = cere(curat(p.nume), 'Scrie numele clientului.');
  if (normNume(nume).length < 3) throw new Error('Numele este prea scurt.');
  var dublu = Depozit.toate('clienti').filter(function (c) { return c.id !== p.id && normText(c.nume) === normText(nume); })[0];
  if (dublu) throw new Error('Există deja un client cu numele „' + dublu.nume + '”.');
  var c = p.id ? cere(Depozit.ia('clienti', p.id), 'Clientul nu mai există.') : { id: uid('c'), cautate: [], creat: acumISO(), activ: true };
  c.nume = nume.slice(0, 300);
  c.tip = p.tip === 'pj' || (!p.tip && esteFirma(nume)) ? 'pj' : 'pf';
  c.tel = lung(p.tel, 60); c.email = lung(p.email, 200); c.obs = lung(p.obs);
  c.variante = (p.variante || []).map(curat).filter(function (v, i, l) { return normNume(v).length >= 3 && normText(v) !== normText(nume) && l.indexOf(v) === i; }).slice(0, 10);
  if (p.activ !== undefined) c.activ = !!p.activ;
  c.cauta = p.cauta === undefined ? c.cauta !== false : !!p.cauta;
  return Depozit.pune('clienti', c);
}
function dosarNou(p) {
  return {
    id: uid('d'), numar: p.numar, clienti: p.clienti || [], propus: '', stare: 'activ', urmarit: true, etape: [], citit: false, inst: p.inst || '',
    obiect: lung(p.obiect, 1000), stadiu: lung(p.stadiu, 100), parti: p.parti || [], legate: [], creat: acumISO(), sursa: p.sursa || 'manual'
  };
}
function verificaClienti(l) {
  return (l || []).filter(Boolean).map(function (id) { cere(Depozit.ia('clienti', id), 'Clientul ales nu mai există.'); return id; });
}
/* Citește un singur dosar acum și salvează rezultatul. */
function citesteAcum(id) {
  var d = cere(Depozit.ia('dosare', id), 'Dosarul nu mai există.'), n = d.numar, r;
  if (d.stare !== 'activ') throw new Error('Dosarul are mandatul încheiat și nu se mai citește de pe portal.');
  r = dosarDupaNumar(n);
  return salvand(function () {
    var cit = sistem('citiri', {}), rl = { dosare: 0, modificari: 0, initiale: 0, negasite: [], id: 'manual' };
    salveazaDosar(rl, { x: ['d', id], numar: n, r: r }, cit, aziISO(), acumISO());
    puneSistem('citiri', cit);
    /* Avocatul se uită chiar acum la dosar; nu mai are rost un e-mail pentru ce vede. */
    Depozit.toate('modificari').forEach(function (m) { if (m.rulare === 'manual' && !m.trimis) { m.trimis = true; Depozit.pune('modificari', m); } });
    return { gasit: r.length, modificari: rl.modificari };
  });
}

var API = {
  stare: function () { return stareCompleta(); },
  mersVerificare: function () { Depozit.uita(); var r = sistem('rulare', null); return r && { id: r.id, loc: r.loc, total: r.coada.length, gata: r.gata, oprita: !!r.oprita, modificari: r.modificari, noi: r.noi }; },

  clientSalveaza: function (p) { return salvand(function () { return salveazaClientul(p).id; }); },
  clientSterge: function (p) {
    return salvand(function () {
      if (Depozit.toate('dosare').some(function (d) { return d.clienti.indexOf(p.id) >= 0; })) throw new Error('Clientul are dosare. Mută-le la alt client sau marchează clientul ca încheiat.');
      ['candidati', 'note', 'sarcini', 'termene'].forEach(function (t) { Depozit.toate(t).forEach(function (x) { if (x.clientId === p.id) Depozit.sterge(t, x.id); }); });
      Depozit.toate('dosare').forEach(function (d) { if (d.propus === p.id) { d.propus = ''; Depozit.pune('dosare', d); } });
      Depozit.sterge('clienti', p.id);
    });
  },
  /* Caută imediat pe portal după numele clientului. */
  clientCauta: function (p) {
    var c = cere(Depozit.ia('clienti', p.id), 'Clientul nu mai există.'), frecvente = [], rez = numeDeCautat(c).map(function (n, i) {
      if (i) Utilities.sleep(PORTAL_PAUZA);
      try { return { x: ['c', c.id, i], nume: n, r: dosareDupaNume(n) }; } catch (e) { if (!e.preaMulte) throw e; frecvente.push(n); return null; }
    }).filter(Boolean);
    return salvand(function () {
      var r = { nume: 0, noi: 0, erori: [] }, f = sistem('frecvente', {});
      frecvente.forEach(function (n) { if (f[normNume(n)] === undefined) f[normNume(n)] = ''; });
      puneSistem('frecvente', f);
      rez.forEach(function (o) { salveazaCautare(r, o, aziISO(), acumISO()); });
      Depozit.toate('candidati').forEach(function (k) { if (k.clientId === c.id && !k.trimis) { k.trimis = true; Depozit.pune('candidati', k); } });
      return { noi: r.noi, atentie: r.erori.map(function (e) { return e.text; }).concat(frecvente.map(function (n) { return 'Numele „' + n + '” este foarte frecvent. Se caută pe rând la fiecare instanță, la verificarea următoare.'; })).join(' ') };
    });
  },

  dosarAdauga: function (p) {
    var numar = normNumar(p.numar), ex;
    if (!esteNumar(numar)) throw new Error('Numărul dosarului trebuie să arate ca 1234/302/2026.');
    ex = Depozit.toate('dosare').filter(function (d) { return d.numar.toLowerCase() === numar.toLowerCase(); })[0];
    if (ex) return { stare: stareCompleta(), r: { id: ex.id, exista: true } };
    var gasite = [], eroare = '';
    try { gasite = dosarDupaNumar(numar); } catch (e) { eroare = e.message; }
    return salvand(function () {
      if (Depozit.toate('dosare').some(function (d) { return d.numar.toLowerCase() === numar.toLowerCase(); })) throw new Error('Dosarul tocmai a fost adăugat.');
      var d = Depozit.pune('dosare', dosarNou({ numar: numar, clienti: verificaClienti(p.clienti), inst: p.inst && INSTANTE[p.inst] ? p.inst : instDinNumar(numar), obiect: p.obiect }));
      if (gasite.length) {
        var cit = sistem('citiri', {}), rl = { dosare: 0, modificari: 0, initiale: 0, negasite: [], id: 'manual' };
        salveazaDosar(rl, { x: ['d', d.id], numar: numar, r: gasite }, cit, aziISO(), acumISO());
        puneSistem('citiri', cit);
      }
      Depozit.toate('candidati').forEach(function (k) { if (k.numar.toLowerCase() === numar.toLowerCase()) Depozit.sterge('candidati', k.id); });
      return { id: d.id, gasit: gasite.length, eroare: eroare };
    });
  },
  dosarSalveaza: function (p) {
    return salvand(function () {
      var d = cere(Depozit.ia('dosare', p.id), 'Dosarul nu mai există.');
      if (p.clienti) { d.clienti = verificaClienti(p.clienti); d.propus = ''; }
      if (p.propus === '') d.propus = '';
      if (p.inst !== undefined) d.inst = p.inst && INSTANTE[p.inst] ? p.inst : '';
      if (p.obiect !== undefined) d.obiect = lung(p.obiect, 1000);
      if (p.stadiu !== undefined) d.stadiu = lung(p.stadiu, 100);
      if (p.urmarit !== undefined) d.urmarit = !!p.urmarit;
      if (p.legate) {
        var noi = p.legate.filter(function (x) { return x !== d.id && Depozit.ia('dosare', x); });
        Depozit.toate('dosare').forEach(function (x) {
          if (x.id === d.id) return;
          var are = (x.legate || []).indexOf(d.id) >= 0, vrea = noi.indexOf(x.id) >= 0;
          if (are !== vrea) { x.legate = (x.legate || []).filter(function (y) { return y !== d.id; }).concat(vrea ? [d.id] : []); Depozit.pune('dosare', x); }
        });
        d.legate = noi;
      }
      if (p.onorariu) {
        var suma = +p.onorariu.suma || 0;
        if (suma < 0) throw new Error('Onorariul nu poate fi negativ.');
        d.onorariu = {
          suma: suma, moneda: p.onorariu.moneda === 'EUR' ? 'EUR' : 'RON',
          plati: (p.onorariu.plati || []).map(function (x) { return { data: cere(dataSauGol(x.data), 'Fiecare plată are nevoie de dată.'), suma: +x.suma || 0 }; }).filter(function (x) { return x.suma > 0; })
        };
      }
      Depozit.pune('dosare', d);
    });
  },
  dosareStare: function (p) {
    return salvand(function () {
      var fara = [];
      p.ids.forEach(function (id) {
        var d = Depozit.ia('dosare', id);
        if (!d) return;
        d.stare = p.stare === 'incheiat' ? 'incheiat' : 'activ';
        d.incheiatLa = d.stare === 'incheiat' ? acumISO() : '';
        Depozit.pune('dosare', d);
      });
      if (p.stare === 'incheiat') Depozit.toate('clienti').forEach(function (c) {
        var ale = Depozit.toate('dosare').filter(function (d) { return d.clienti.indexOf(c.id) >= 0; });
        if (c.activ && ale.some(function (d) { return p.ids.indexOf(d.id) >= 0; }) && !ale.some(function (d) { return d.stare === 'activ'; })) fara.push(c.id);
      });
      return { clientiFaraDosare: fara };
    });
  },
  clientiStare: function (p) { return salvand(function () { p.ids.forEach(function (id) { var c = Depozit.ia('clienti', id); if (c) { c.activ = !!p.activ; Depozit.pune('clienti', c); } }); }); },
  dosarSterge: function (p) { return salvand(function () { stergeDosarul(p.id); }); },
  dosarCiteste: function (p) { return citesteAcum(p.id); },

  candidatDa: function (p) {
    return salvand(function () {
      p.ids.forEach(function (id) {
        var k = Depozit.ia('candidati', id);
        if (!k) return;
        var d = Depozit.toate('dosare').filter(function (x) { return x.numar.toLowerCase() === k.numar.toLowerCase(); })[0];
        if (!d) d = dosarNou({ numar: k.numar, inst: k.inst, obiect: k.obiect, stadiu: k.stadiu, parti: k.parti, sursa: 'portal' });
        if (d.clienti.indexOf(k.clientId) < 0) d.clienti = d.clienti.concat([k.clientId]);
        Depozit.pune('dosare', d);
        Depozit.sterge('candidati', id);
        /* Dacă același dosar a fost găsit și după alt client, rămâne de hotărât separat. */
      });
    });
  },
  candidatNu: function (p) {
    return salvand(function () { p.ids.forEach(function (id) { var k = Depozit.ia('candidati', id); if (k) { k.stare = 'respins'; k.trimis = true; Depozit.pune('candidati', k); } }); });
  },
  candidatInapoi: function (p) {
    return salvand(function () { p.ids.forEach(function (id) { var k = Depozit.ia('candidati', id); if (k) { k.stare = 'asteapta'; Depozit.pune('candidati', k); } }); });
  },

  notaSalveaza: function (p) {
    return salvand(function () {
      var t = cere(lung(p.text), 'Nota este goală.'), n = p.id ? cere(Depozit.ia('note', p.id), 'Nota nu mai există.') : { id: uid('n'), creat: acumISO(), dosarId: p.dosarId || '', clientId: p.clientId || '', sedintaId: p.sedintaId || '' };
      cere(n.dosarId || n.clientId, 'Nota trebuie legată de un client sau de un dosar.');
      if (p.id) n.modificat = acumISO();
      n.text = t;
      Depozit.pune('note', n);
      if (p.sarcina) Depozit.pune('sarcini', { id: uid('a'), text: lung(p.sarcina.text, 500), limita: dataSauGol(p.sarcina.limita), dosarId: n.dosarId, clientId: n.clientId, gata: false, creat: acumISO() });
      return n.id;
    });
  },
  notaSterge: function (p) { return salvand(function () { Depozit.sterge('note', p.id); }); },

  sarcinaSalveaza: function (p) {
    return salvand(function () {
      (p.mai ? p.mai : [p]).forEach(function (x) {
        var s = x.id ? cere(Depozit.ia('sarcini', x.id), 'Sarcina nu mai există.') : { id: uid('a'), creat: acumISO(), gata: false };
        if (x.text !== undefined) s.text = cere(lung(x.text, 500), 'Scrie ce ai de făcut.');
        cere(s.text, 'Scrie ce ai de făcut.');
        if (x.limita !== undefined) s.limita = dataSauGol(x.limita);
        if (x.dosarId !== undefined) s.dosarId = x.dosarId;
        if (x.clientId !== undefined) s.clientId = x.clientId;
        if (x.gata !== undefined) { s.gata = !!x.gata; s.gataLa = s.gata ? acumISO() : ''; }
        s.limita = s.limita || ''; s.dosarId = s.dosarId || ''; s.clientId = s.clientId || '';
        Depozit.pune('sarcini', s);
      });
    });
  },
  sarcinaSterge: function (p) { return salvand(function () { Depozit.sterge('sarcini', p.id); }); },

  termenSalveaza: function (p) {
    return salvand(function () {
      var t = p.id ? cere(Depozit.ia('termene', p.id), 'Termenul nu mai există.') : { id: uid('t'), tip: p.tip === 'limita' ? 'limita' : 'manual', creat: acumISO(), stare: 'activ' };
      if (p.fel !== undefined) t.fel = lung(p.fel, 40);
      if (p.titlu !== undefined) t.titlu = cere(lung(p.titlu, 200), 'Scrie ce fel de termen este.');
      cere(t.titlu, 'Scrie ce fel de termen este.');
      if (p.dosarId !== undefined) t.dosarId = p.dosarId;
      if (p.clientId !== undefined) t.clientId = p.clientId;
      if (p.data !== undefined) t.data = dataSauGol(p.data);
      if (p.ora !== undefined) t.ora = oraSauGol(p.ora);
      if (p.loc !== undefined) t.loc = lung(p.loc, 300);
      if (p.complet !== undefined) t.complet = lung(p.complet, 100);
      if (p.comunicat !== undefined) t.comunicat = dataSauGol(p.comunicat);
      if (p.durata !== undefined) t.durata = +p.durata || 0;
      if (p.regula !== undefined) t.regula = lung(p.regula, 20);
      if (p.stare !== undefined) t.stare = cere({ propus: 1, activ: 1, depus: 1, renuntat: 1 }[p.stare] && p.stare, 'Stare necunoscută.');
      if (t.stare === 'activ') cere(t.data, 'Alege data.');
      t.dosarId = t.dosarId || ''; t.clientId = t.clientId || ''; t.ora = t.ora || '';
      Depozit.pune('termene', t);
      return t.id;
    });
  },
  termenSterge: function (p) { return salvand(function () { Depozit.sterge('termene', p.id); }); },
  calculeaza: function (p) { return calculTermen(p.start, p.durata, p.regula); },

  vazut: function (p) {
    return salvand(function () { p.ids.forEach(function (id) { var m = Depozit.ia('modificari', id); if (m && !m.vazut) { m.vazut = true; Depozit.pune('modificari', m); } }); });
  },

  importAnalizeaza: function (p) {
    Depozit.uita();
    var t = citesteFoi((p.linkuri || []).filter(Boolean));
    (p.tabele || []).forEach(function (x) { t.push(x); });
    if (!t.length) throw new Error('Pune un link Google Sheets sau lipește un tabel.');
    return analizeazaTabele(t);
  },
  importAplica: function (p) { var i = aplicaImport(p.dosare, lung(p.titlu, 200)); return { stare: stareCompleta(), r: { id: i.id, dosare: i.dosare.length, clienti: i.clienti.length, completate: i.completate.length } }; },
  importAnuleaza: function (p) { var i = anuleazaImport(p.id); return { stare: stareCompleta(), r: { pastrate: i.pastrate } }; },

  setariSalveaza: function (p) {
    var schimbaOre = false, r = salvand(function () {
      var s = sistem('setari', {});
      if (p.ore) {
        var o = p.ore.map(Number).filter(function (x, i, l) { return x === Math.floor(x) && x >= 6 && x <= 21 && l.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
        if (!o.length || o.length > 4) throw new Error('Alege între una și patru ore, între 6 și 21.');
        schimbaOre = true; s.ore = o;
      }
      if (p.email !== undefined) { if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(p.email)) throw new Error('Adresa de e-mail nu este corectă.'); s.email = p.email; }
      if (p.mementouri) s.mementouri = p.mementouri.map(Number).filter(function (x) { return x > 0 && x <= 28; }).sort(function (a, b) { return b - a; }).slice(0, 5);
      if (p.luniFaraMiscare) s.luniFaraMiscare = Math.min(60, Math.max(1, Math.floor(+p.luniFaraMiscare)));
      if (p.suprapunereZile) s.suprapunereZile = Math.min(30, Math.max(1, Math.floor(+p.suprapunereZile)));
      if (p.calendar !== undefined) s.calendar = !!p.calendar;
      if (p.numeAvocat !== undefined) s.numeAvocat = lung(p.numeAvocat, 120);
      if (p.instanteNetrecute) s.instanteNetrecute = p.instanteNetrecute.filter(function (x) { return INSTANTE[x]; });
      puneSistem('setari', s);
    });
    if (schimbaOre) puneProgramul();
    return r;
  },
  /* Pornește verificarea în fundal, ca pagina să nu aștepte. */
  verificaAcum: function () {
    Depozit.uita();
    var r = sistem('rulare', null);
    if (r && !r.gata && milisecundeDeLa(r.inceput) < 2 * 3600 * 1000) return { pornit: false };
    stergeDeclansatoare('verificareCeruta');
    ScriptApp.newTrigger('verificareCeruta').timeBased().after(1000).create();
    return { pornit: true };
  },
  raport: function () { Depozit.uita(); return compuneRaport(aziISO()); },
  calendarAcum: function () { sincronizeazaCalendar(); return { stare: stareCompleta(), r: { ramase: sistem('calendarRamase', false) } }; },
  exportFoaie: function () { Depozit.uita(); return { url: exportFoaie() }; },
  copii: function () { return listaCopii(); },
  copieAcum: function () { copieDeSiguranta(aziISO()); return listaCopii(); },
  restaureaza: function (p) { restaureazaCopia(p.ziua); return { stare: stareCompleta(), r: null }; },
  probaPortal: function () { var t = Date.now(), r = dosarDupaNumar('1/3/2024'); return { gasite: r.length, ms: Date.now() - t }; }
};
function verificareCeruta() { stergeDeclansatoare('verificareCeruta'); pornesteVerificare('cerut'); }
