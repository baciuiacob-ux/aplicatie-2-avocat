/* Baza de date: o foaie de calcul privată din contul Google al avocatului.
   Fiecare tabel este o filă; fiecare rând este o înregistrare JSON, împărțită pe coloane
   pentru că o celulă are limită de lungime. Textul începe cu „§”, ca foaia să nu îl transforme
   în număr, dată sau formulă. */

var TABELE = ['clienti', 'dosare', 'termene', 'note', 'sarcini', 'modificari', 'candidati', 'jurnal', 'importuri', 'sistem'];
var MARIME_BUCATA = 40000;
var MAX_BUCATI = 25;

var Depozit = (function () {
  var carte = null, cache = {};

  function deschide() {
    if (carte) return carte;
    var p = PropertiesService.getScriptProperties(), id = p.getProperty('BAZA');
    if (id) return (carte = SpreadsheetApp.openById(id));
    carte = SpreadsheetApp.create('Dosare – baza de date (nu modifica manual)');
    p.setProperty('BAZA', carte.getId());
    return carte;
  }
  function fila(nume) {
    var f = deschide().getSheetByName(nume);
    if (!f) {
      f = deschide().insertSheet(nume);
      f.getRange(1, 1, f.getMaxRows(), f.getMaxColumns()).setNumberFormat('@');
    }
    return f;
  }
  function bucati(rec) {
    var s = JSON.stringify(rec), b = [];
    for (var i = 0; i < s.length; i += MARIME_BUCATA) b.push('§' + s.slice(i, i + MARIME_BUCATA));
    if (b.length > MAX_BUCATI) throw new Error('Înregistrarea ' + rec.id + ' este prea mare pentru a fi salvată.');
    return b;
  }
  function incarca(t) {
    if (cache[t]) return cache[t];
    if (TABELE.indexOf(t) < 0) throw new Error('Tabel necunoscut: ' + t);
    var f = fila(t), c = { ordine: [], dupa: {}, rand: {}, latime: {}, murdar: {}, sterse: {} };
    if (f.getLastRow() > 0) {
      f.getDataRange().getValues().forEach(function (r, i) {
        var id = String(r[0] || '');
        if (!id) return;
        var s = '', n = 0;
        for (var k = 1; k < r.length && r[k] !== ''; k++) { s += String(r[k]).slice(1); n++; }
        var rec;
        try { rec = JSON.parse(s); } catch (e) { throw new Error('Rândul ' + (i + 1) + ' din fila „' + t + '” este deteriorat. Restaurează copia de siguranță.'); }
        if (!c.dupa[id]) c.ordine.push(id);
        c.dupa[id] = rec; c.rand[id] = i + 1; c.latime[id] = n;
      });
    }
    return (cache[t] = c);
  }

  function toate(t) { var c = incarca(t); return c.ordine.map(function (id) { return c.dupa[id]; }); }
  function ia(t, id) { return incarca(t).dupa[id] || null; }
  function pune(t, rec) {
    var c = incarca(t);
    if (!rec.id) throw new Error('Înregistrare fără identificator.');
    if (!c.dupa[rec.id]) c.ordine.push(rec.id);
    c.dupa[rec.id] = rec; c.murdar[rec.id] = true; delete c.sterse[rec.id];
    return rec;
  }
  function sterge(t, id) {
    var c = incarca(t);
    if (!c.dupa[id]) return;
    delete c.dupa[id]; delete c.murdar[id];
    c.ordine.splice(c.ordine.indexOf(id), 1);
    if (c.rand[id]) c.sterse[id] = true;
  }

  function scrie() {
    Object.keys(cache).forEach(function (t) {
      var c = cache[t], noi = [], f = null;
      Object.keys(c.murdar).forEach(function (id) {
        var b = bucati(c.dupa[id]);
        if (!c.rand[id]) { noi.push([id, b]); return; }
        f = f || fila(t);
        var lat = Math.max(b.length, c.latime[id] || 0), r = [id].concat(b);
        while (r.length < lat + 1) r.push('');
        f.getRange(c.rand[id], 1, 1, r.length).setValues([r]);
        c.latime[id] = b.length;
      });
      if (noi.length) {
        f = f || fila(t);
        var start = f.getLastRow() + 1, lat = Math.max.apply(null, noi.map(function (x) { return x[1].length; }));
        var lipsa = start + noi.length - 1 - f.getMaxRows();
        if (lipsa > 0) f.insertRowsAfter(f.getMaxRows(), lipsa + 200);
        f.getRange(start, 1, noi.length, lat + 1).setValues(noi.map(function (x) {
          var r = [x[0]].concat(x[1]);
          while (r.length < lat + 1) r.push('');
          return r;
        }));
        noi.forEach(function (x, i) { c.rand[x[0]] = start + i; c.latime[x[0]] = x[1].length; });
      }
      c.murdar = {};
      var st = Object.keys(c.sterse);
      if (st.length) {
        f = f || fila(t);
        /* O foaie trebuie să păstreze cel puțin un rând, de aceea există mereu rânduri goale la final. */
        if (f.getMaxRows() - st.length < 50) f.insertRowsAfter(f.getMaxRows(), 200);
        st.map(function (id) { return c.rand[id]; }).sort(function (a, b) { return b - a; })
          .forEach(function (r) { f.deleteRow(r); });
        delete cache[t];
      }
    });
    SpreadsheetApp.flush();
  }

  return {
    toate: toate, ia: ia, pune: pune, sterge: sterge, scrie: scrie,
    uita: function () { cache = {}; },
    reset: function () { cache = {}; carte = null; },
    carte: deschide
  };
})();

/* Orice scriere trece pe aici: un singur scriitor o dată, cu datele recitite după obținerea lacătului.
   Dacă funcția dă eroare, nu se scrie nimic. */
var _areLacat = false;
function cuLacat(fn) {
  if (_areLacat) return fn();
  var l = LockService.getScriptLock();
  if (!l.tryLock(25000)) throw new Error('Aplicația salvează altceva chiar acum. Încearcă din nou în câteva secunde.');
  _areLacat = true;
  try {
    Depozit.uita();
    var r = fn();
    Depozit.scrie();
    return r;
  } catch (e) {
    Depozit.uita();
    throw e;
  } finally {
    _areLacat = false;
    l.releaseLock();
  }
}

/* Valori unice (setări, starea verificărilor, legătura cu calendarul), ținute în fila „sistem”. */
function sistem(cheie, implicit) {
  var r = Depozit.ia('sistem', cheie);
  return r ? r.v : implicit;
}
function puneSistem(cheie, v) { Depozit.pune('sistem', { id: cheie, v: v }); }

var SETARI_IMPLICITE = {
  ore: [7, 13, 19],
  email: '',
  mementouri: [14, 7, 3, 1],
  luniFaraMiscare: 6,
  suprapunereZile: 7,
  oraRaport: 7,
  calendar: true,
  numeAvocat: '',
  zileCopii: 30,
  instanteNetrecute: null
};
function setari() {
  var s = sistem('setari', {}), o = {};
  Object.keys(SETARI_IMPLICITE).forEach(function (k) { o[k] = s[k] === undefined || s[k] === null ? SETARI_IMPLICITE[k] : s[k]; });
  if (!o.email) o.email = Session.getEffectiveUser().getEmail();
  return o;
}
