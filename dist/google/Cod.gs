/* Pornirea aplicației. Funcția „instaleaza” se rulează o singură dată, din editorul Google;
   se poate rula din nou oricând, fără să piardă ceva. */

function instaleaza() {
  cuLacat(function () {
    var s = sistem('stare', {});
    if (!s.instalat) { s.instalat = acumISO(); puneSistem('stare', s); }
    TABELE.forEach(function (t) { Depozit.toate(t); });
    var c = Depozit.carte(), goala = c.getSheets().filter(function (f) { return TABELE.indexOf(f.getName()) < 0; });
    goala.forEach(function (f) { if (c.getSheets().length > 1 && f.getLastRow() === 0) c.deleteSheet(f); });
  });
  puneProgramul();
  var p;
  try { p = API.probaPortal(); } catch (e) { p = { eroare: e.message }; }
  Logger.log(p.eroare
    ? 'Aplicația este instalată, dar portalul instanțelor NU răspunde de la Google: ' + p.eroare
    : 'Gata. Portalul instanțelor răspunde (' + p.ms + ' ms). Urmează: Implementați (Deploy) > Implementare nouă.');
  return p;
}

function doGet() {
  try {
    var u = ScriptApp.getService().getUrl();
    if (u && /\/exec$/.test(u)) PropertiesService.getScriptProperties().setProperty('LINK', u);
  } catch (e) { /* linkul din e-mailuri este doar o comoditate */ }
  return HtmlService.createHtmlOutputFromFile('index').setTitle('Dosare')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* Funcții comune: texte, date calendaristice, numere de dosar.
   Datele se țin peste tot ca text „AAAA-LL-ZZ”, iar orele ca „HH:MM”, în ora României. */

var FUS = 'Europe/Bucharest';

function acumISO() { return Utilities.formatDate(new Date(), FUS, "yyyy-MM-dd'T'HH:mm:ss"); }
function aziISO() { return acumISO().slice(0, 10); }

function uid(prefix) {
  return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 14);
}

/* Calcul pe zile fără fus orar: totul se face în UTC, la prânz. */
function dinISO(iso) {
  var p = String(iso).slice(0, 10).split('-');
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12));
}
function inISO(d) { return d.toISOString().slice(0, 10); }
function plusZile(iso, n) {
  var d = dinISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return inISO(d);
}
function zileIntre(a, b) { return Math.round((dinISO(b) - dinISO(a)) / 864e5); }
function ziuaSapt(iso) { return dinISO(iso).getUTCDay(); }
function esteDataISO(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  return inISO(dinISO(s)) === s;
}
function esteOra(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || '')); }

var ZILE = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
var LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august',
  'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
function dataLunga(iso) {
  var d = dinISO(iso);
  return ZILE[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + LUNI[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}
function dataScurta(iso) {
  var d = dinISO(iso);
  return d.getUTCDate() + ' ' + LUNI[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}

/* Acceptă 2026-12-23, 23.12.2026, 23/12/2026 și datele venite din foi de calcul. */
function citesteData(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, FUS, 'yyyy-MM-dd');
  var s = String(v).trim(), m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) s = m[1] + '-' + doua(m[2]) + '-' + doua(m[3]);
  else if ((m = s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/))) s = m[3] + '-' + doua(m[2]) + '-' + doua(m[1]);
  else return '';
  return esteDataISO(s) ? s : '';
}
function citesteOra(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, FUS, 'HH:mm');
  var m = String(v).match(/(\d{1,2})[:.](\d{2})/);
  if (!m) return '';
  var s = doua(m[1]) + ':' + m[2];
  return esteOra(s) ? s : '';
}
function doua(n) { return ('0' + n).slice(-2); }

/* „ș/ț” cu virgulă, „ş/ţ” cu sedilă și literele fără semne trebuie să însemne același lucru. */
function faraDiacritice(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd');
}
function normText(s) {
  return faraDiacritice(s).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
}
function curat(s) { return String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim(); }

/* Numele părților fără forma juridică, pentru comparații. */
var FORME = /\b(S C|SC|S R L|SRL|S A|SA|S N C|SNC|S R L D|SRLD|P F A|PFA|I I|C I I|CII|S P R L|SPRL|I P U R L|IPURL)\b/g;
function normNume(s) {
  var n = normText(s);
  var f = n.replace(FORME, ' ').replace(/\s+/g, ' ').trim();
  return f || n;
}
function esteFirma(s) {
  return /\b(SC|SRL|SA|SNC|SRLD|PFA|SPRL|IPURL|CII|ASOCIATIA|FUNDATIA|SINDICATUL|CONFEDERATIA|FEDERATIA|PRIMARIA|COMUNA|ORASUL|MUNICIPIUL|CONSILIUL|DIRECTIA|MINISTERUL|SOCIETATEA|COMPANIA|BANCA|BANK|GRUP|GROUP|INTERNATIONAL|COOPERATIVA|AUTORITATEA|AGENTIA|INSPECTORATUL)\b/
    .test(normText(s).replace(/\bS R L\b/, 'SRL').replace(/\bS A\b/, 'SA'));
}

/* Numele căutat apare în numele părții: toate cuvintele, în orice ordine. */
function numeSePotriveste(cautat, parte) {
  var a = normNume(cautat).split(' ').filter(Boolean);
  var b = normNume(parte).split(' ').filter(Boolean);
  if (!a.length) return false;
  return a.every(function (c) {
    var i = b.indexOf(c);
    if (i < 0) return false;
    b.splice(i, 1);
    return true;
  });
}

/* Un client poate fi trecut ca „POPA ANA și POPA ION” sau „X SRL (fosta Y SRL)”. Portalul nu găsește nimic după
   un asemenea nume, deci se caută fiecare nume separat. Unde împărțirea nu este sigură, numele rămâne întreg. */
function desparteNume(s) {
  var r = [], t = curat(s), m = t.match(/^(.+?)\s*\(\s*(?:fost[aă]?|actual[aă]?|zis[aă]?|n[aă]scut[aă]?)\s+([^)]+)\)\s*(.*)$/i);
  if (m) {
    var inainte = m[1].split(' '), vechi = curat(m[2]);
    r.push(curat(m[1] + ' ' + m[3]));
    if (esteFirma(t) || vechi.indexOf(' ') > 0) r.push(vechi);
    else r.push(m[3] ? curat(inainte.slice(0, -1).concat(vechi, m[3]).join(' ')) : curat([vechi].concat(inainte.slice(1)).join(' ')));
  } else r.push(t);
  var toate = [];
  r.forEach(function (n) {
    var b = n.split(/\s+(?:și|şi|si)\s+|\s+&\s+/i), firma = esteFirma(n);
    var sigur = b.length > 1 && n.indexOf(',') < 0 && b.every(function (x) { return firma ? esteFirma(x) && normNume(x).length >= 3 : normText(x).split(' ').length >= 2; });
    (sigur ? b : [n]).forEach(function (x) { if (toate.indexOf(x) < 0) toate.push(x); });
  });
  return toate;
}
function numeDeCautat(c) {
  var r = [], v = {};
  [c.nume].concat(c.variante || []).forEach(function (n) {
    desparteNume(n).forEach(function (x) { var k = normNume(x); if (k.length >= 4 && !v[k]) { v[k] = 1; r.push(x); } });
  });
  return r;
}
/* Mai mulți oameni trecuți într-un singur nume, dar care nu se pot despărți sigur. */
function numeNesigur(c) {
  return !esteFirma(c.nume) && numeDeCautat(c).some(function (n) { return /,|\s(și|şi|si)\s/i.test(n); });
}
function esteNumele(c, parte) { return numeDeCautat(c).some(function (n) { return numeSePotriveste(n, parte); }); }

/* Numărul de dosar: fără spații, terminațiile (/a1, asterisc) se păstrează, pentru că arată alt dosar. */
var FORMA_NUMAR = /^\d+\/\d+\/\d{4}(\*+)?(\/a?\d+(\.\d+)*(\*+)?)*$/;
function normNumar(s) {
  return String(s || '').replace(/\s+/g, '').replace(/\/A(?=\d)/g, '/a');
}
function esteNumar(s) { return FORMA_NUMAR.test(normNumar(s)); }

function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function plural(n, unu, multe) {
  if (n === 1) return '1 ' + unu;
  var u = n % 100;
  return n + (n !== 0 && (u === 0 || u >= 20) ? ' de ' : ' ') + multe;
}

/* Portalul scrie felul documentului ca un cod: „Hotarare”, „IncheiereFinalaDezinvestire”. */
function numeDoc(s) {
  var t = String(s || '').replace(/^_+/, '').replace(/_/g, ' ').replace(/([a-zăâîșț])([A-Z])/g, '$1 $2').toLowerCase()
    .replace(/hotarare/g, 'hotărâre').replace(/incheiere/g, 'încheiere').replace(/sentinta/g, 'sentință').replace(/sedinta/g, 'ședință').replace(/finala/g, 'finală').replace(/dezinvestire/g, 'dezînvestire');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/* Rezumatul repetă de obicei soluția; atunci se arată o singură dată. */
function solutieIntreaga(s, sep) {
  var a = s.solutie || '', b = s.sumar || '';
  if (a && b && normText(b).indexOf(normText(a)) === 0) return b;
  return [a, b].filter(Boolean).join(sep);
}

/* Zile nelucrătoare și termene procedurale. */

/* Paștele ortodox: algoritmul iulian (Meeus), plus 13 zile, valabil 1900–2099. */
function pasteOrtodox(an) {
  var a = an % 4, b = an % 7, c = an % 19;
  var d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  var luna = Math.floor((d + e + 114) / 31), zi = ((d + e + 114) % 31) + 1;
  return plusZile(an + '-' + doua(luna) + '-' + doua(zi), 13);
}

var _sarbatori = {};
function sarbatori(an) {
  if (_sarbatori[an]) return _sarbatori[an];
  var p = pasteOrtodox(an), o = {};
  [['01-01', 'Anul Nou'], ['01-02', 'Anul Nou'], ['01-06', 'Boboteaza'], ['01-07', 'Sfântul Ioan'],
    ['01-24', 'Ziua Unirii'], ['05-01', 'Ziua Muncii'], ['06-01', 'Ziua Copilului'],
    ['08-15', 'Adormirea Maicii Domnului'], ['11-30', 'Sfântul Andrei'], ['12-01', 'Ziua Națională'],
    ['12-25', 'Crăciunul'], ['12-26', 'Crăciunul']].forEach(function (x) { o[an + '-' + x[0]] = x[1]; });
  o[plusZile(p, -2)] = 'Vinerea Mare';
  o[p] = 'Paștele';
  o[plusZile(p, 1)] = 'Paștele';
  o[plusZile(p, 49)] = 'Rusaliile';
  o[plusZile(p, 50)] = 'Rusaliile';
  return (_sarbatori[an] = o);
}
function motivNelucrator(iso) {
  var s = sarbatori(+iso.slice(0, 4))[iso];
  if (s) return s;
  var z = ziuaSapt(iso);
  return z === 0 || z === 6 ? ZILE[z] : '';
}
function primaLucratoare(iso) {
  while (motivNelucrator(iso)) iso = plusZile(iso, 1);
  return iso;
}

/* Ultima zi a unui termen.
   'zile'    – pe zile libere: nu intră nici ziua de început, nici ziua împlinirii (art. 181 alin. 1 pct. 2 CPC)
   'saptamani', 'luni', 'ani' – se împlinește în ziua corespunzătoare; dacă luna nu o are, în ultima ei zi
   'pline'   – zile calendaristice pline, fără prelungire (pentru termene speciale)
   La primele patru, dacă ultima zi este nelucrătoare, termenul trece la prima zi lucrătoare. */
function calculTermen(start, durata, regula) {
  durata = +durata;
  if (!esteDataISO(start) || !(durata > 0) || durata !== Math.floor(durata)) throw new Error('Data de început sau durata nu este corectă.');
  var brut;
  if (regula === 'pline') return { data: plusZile(start, durata), brut: plusZile(start, durata), prelungit: '' };
  if (regula === 'saptamani') brut = plusZile(start, durata * 7);
  else if (regula === 'luni' || regula === 'ani') {
    var p = start.split('-').map(Number), n = p[0] * 12 + p[1] - 1 + durata * (regula === 'ani' ? 12 : 1);
    var an = Math.floor(n / 12), luna = n % 12, ultima = new Date(Date.UTC(an, luna + 1, 0, 12)).getUTCDate();
    brut = an + '-' + doua(luna + 1) + '-' + doua(Math.min(p[2], ultima));
  } else brut = plusZile(start, durata + 1);
  var fin = primaLucratoare(brut);
  return { data: fin, brut: brut, prelungit: fin === brut ? '' : motivNelucrator(brut) };
}

/* Caută în textul soluției calea de atac și durata ei.
   Exemplu: „Cu drept de apel în termen de 30 de zile de la comunicare.” */
function gasesteCaleAtac(text) {
  var t = faraDiacritice(text).toLowerCase().replace(/\s+/g, ' ');
  var cai = '(apel|recurs|contestatie|plangere|cerere de reexaminare|reexaminare)';
  var r = new RegExp('\\b' + cai + '\\b((?:(?!\\b' + cai + '\\b)[^.;]){0,90}?)\\b(\\d{1,3}|o|trei|cinci|zece|cincisprezece|treizeci)\\s*(?:\\([a-z ]+\\)\\s*)?(?:de\\s+)?(zile|zi|ore|luni|luna)\\s*(?:libere\\s*)?(?:de la|dela|de\\s+la data|incepand cu)\\s*(?:data\\s*)?(comunic|pronunt)');
  var m = t.match(r);
  if (!m) return null;
  var cuvinte = { o: 1, trei: 3, cinci: 5, zece: 10, cincisprezece: 15, treizeci: 30 };
  var fel = m[1] === 'cerere de reexaminare' ? 'reexaminare' : m[1];
  var nr = +(cuvinte[m[4]] || m[4]);
  if (m[5] === 'ore') return { fel: fel, durata: nr, unitate: 'ore', dela: m[6] === 'comunic' ? 'comunicare' : 'pronuntare' };
  return {
    fel: fel, durata: nr, unitate: /^lun/.test(m[5]) ? 'luni' : 'zile',
    dela: m[6] === 'comunic' ? 'comunicare' : 'pronuntare'
  };
}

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

/* Instanțele din serviciul portalului: 246 de coduri, cu numele lor scrise corect.
   Codul se obține din nume: fără diacritice, spații și cratime, cu majuscule. */

var ORASE = {
  CurteadeApel: ['Curtea de Apel', 'Alba Iulia,Bacău,Brașov,București,Cluj,Constanța,Craiova,Galați,Iași,Oradea,Pitești,Ploiești,Suceava,Târgu Mureș,Timișoara'],
  Tribunalul: ['Tribunalul', 'Alba,Arad,Argeș,Bacău,Bihor,Bistrița-Năsăud,Botoșani,Brăila,Brașov,București,Buzău,Călărași,Caraș-Severin,Cluj,Constanța,Covasna,Dâmbovița,Dolj,Galați,Giurgiu,Gorj,Harghita,Hunedoara,Ialomița,Iași,Ilfov,Maramureș,Mehedinți,Mureș,Neamț,Olt,Prahova,Sălaj,Satu Mare,Sibiu,Suceava,Teleorman,Timiș,Tulcea,Vâlcea,Vaslui,Vrancea'],
  Judecatoria: ['Judecătoria', 'Adjud,Agnita,Aiud,Alba Iulia,Aleșd,Alexandria,Arad,Avrig,Babadag,Bacău,Baia de Aramă,Baia Mare,Băilești,Bălcești,Balș,Bârlad,Beclean,Beiuș,Bicaz,Bistrița,Blaj,Bolintin Vale,Botoșani,Bozovici,Brad,Brăila,Brașov,Brezoi,Buftea,Buhuși,Buzău,Calafat,Călărași,Câmpeni,Câmpina,Câmpulung,Câmpulung Moldovenesc,Caracal,Caransebeș,Carei,Chișineu-Criș,Cluj-Napoca,Constanța,Corabia,Cornetu,Costești,Craiova,Curtea de Argeș,Dej,Deta,Deva,Dorohoi,Drăgășani,Dragomirești,Drobeta-Turnu Severin,Făgăraș,Făget,Fălticeni,Făurei,Fetești,Filiași,Focșani,Găești,Galați,Gheorgheni,Gherla,Giurgiu,Gurahonț,Gura Humorului,Hârlău,Hârșova,Hațeg,Horezu,Huedin,Hunedoara,Huși,Iași,Ineu,Însurăței,Întorsura Buzăului,Jibou,Lehliu-Gară,Liești,Lipova,Luduș,Lugoj,Măcin,Mangalia,Marghita,Medgidia,Mediaș,Miercurea Ciuc,Mizil,Moinești,Moldova Nouă,Moreni,Motru,Murgeni,Năsăud,Negrești-Oaș,Novaci,Odorheiul Secuiesc,Oltenița,Onești,Oradea,Orăștie,Oravița,Orșova,Panciu,Pașcani,Pătârlagele,Petroșani,Piatra-Neamț,Pitești,Ploiești,Podu Turcului,Pogoanele,Pucioasa,Răcari,Rădăuți,Răducăneni,Râmnicu Sărat,Râmnicu Vâlcea,Reghin,Reșița,Roman,Roșiori de Vede,Rupea,Săliște,Salonta,Sânnicolau Mare,Satu Mare,Săveni,Sebeș,Sectorul 1 București,Sectorul 2 București,Sectorul 3 București,Sectorul 4 București,Sectorul 5 București,Sectorul 6 București,Segarcea,Sfântu Gheorghe,Sibiu,Sighetu Marmației,Sighișoara,Șimleu Silvaniei,Sinaia,Slatina,Slobozia,Șomcuta Mare,Strehaia,Suceava,Târgoviște,Târgu Bujor,Târgu Cărbunești,Târgu Jiu,Târgu Lăpuș,Târgu Mureș,Târgu Neamț,Târgu Secuiesc,Târnăveni,Tecuci,Timișoara,Toplița,Topoloveni,Tulcea,Turda,Turnu Măgurele,Urziceni,Vălenii de Munte,Vânju Mare,Vaslui,Vatra Dornei,Videle,Vișeu de Sus,Zalău,Zărnești,Zimnicea']
};
var INSTANTE = (function () {
  var o = {
    CurteaMilitaradeApelBUCURESTI: 'Curtea Militară de Apel București',
    TribunalulComercialARGES: 'Tribunalul Specializat Argeș',
    TribunalulComercialCLUJ: 'Tribunalul Specializat Cluj',
    TribunalulComercialMURES: 'Tribunalul Specializat Mureș',
    TribunalulMilitarBUCURESTI: 'Tribunalul Militar București',
    TribunalulMilitarCLUJNAPOCA: 'Tribunalul Militar Cluj-Napoca',
    TribunalulMilitarIASI: 'Tribunalul Militar Iași',
    TribunalulMilitarTIMISOARA: 'Tribunalul Militar Timișoara',
    TribunalulMilitarTeritorialBUCURESTI: 'Tribunalul Militar Teritorial București',
    TribunalulpentruminoriSifamilieBRASOV: 'Tribunalul pentru minori și familie Brașov',
    JudecatoriaDarabani: 'Judecătoria Darabani',
    ICCJ: 'Înalta Curte de Casație și Justiție'
  };
  Object.keys(ORASE).forEach(function (p) {
    ORASE[p][1].split(',').forEach(function (n) {
      o[p + faraDiacritice(n).toUpperCase().replace(/[^A-Z0-9]/g, '')] = ORASE[p][0] + ' ' + n;
    });
  });
  return o;
})();
function numeInstanta(cod) { return INSTANTE[cod] || cod || ''; }

var _dupaNume = null;
/* Din „TRIBUNALUL ILFOV”, „Jud. Cornetu” sau „Judecătoria Sectorului 4 București” în codul portalului. */
function codInstanta(nume) {
  if (!nume) return '';
  if (INSTANTE[nume]) return nume;
  if (!_dupaNume) {
    _dupaNume = {};
    Object.keys(INSTANTE).forEach(function (c) { _dupaNume[normText(INSTANTE[c])] = c; });
    _dupaNume['INALTA CURTE'] = _dupaNume['ICCJ'] = 'ICCJ';
  }
  var n = normText(nume).replace(/^JUD /, 'JUDECATORIA ').replace(/^TRIB /, 'TRIBUNALUL ').replace(/^(CA|C A) /, 'CURTEA DE APEL ')
    .replace(/^TRIBUNAL /, 'TRIBUNALUL ').replace(/^(INALTA CURTE).*/, '$1')
    .replace(/SECTOR(ULUI|UL)? (\d)( BUCURESTI)?$/, 'SECTORUL $2 BUCURESTI')
    .replace(/BUCURESTI SECTORUL (\d) BUCURESTI$/, 'SECTORUL $1 BUCURESTI');
  return _dupaNume[n] || '';
}

/* Instanțele care încă publică pe portalul vechi (harta oficială, 23 decembrie 2026).
   Celelalte au trecut la ECRIS V, iar pe portalul vechi datele lor nu se mai actualizează. */
var NETRECUTE = ['CurteadeApelBUCURESTI', 'CurteaMilitaradeApelBUCURESTI', 'TribunalulMilitarBUCURESTI', 'TribunalulMilitarTeritorialBUCURESTI',
  'TribunalulBUCURESTI', 'TribunalulILFOV', 'TribunalulGIURGIU', 'TribunalulTELEORMAN', 'TribunalulCALARASI', 'TribunalulIALOMITA',
  'JudecatoriaSECTORUL1BUCURESTI', 'JudecatoriaSECTORUL2BUCURESTI', 'JudecatoriaSECTORUL3BUCURESTI', 'JudecatoriaSECTORUL4BUCURESTI',
  'JudecatoriaSECTORUL5BUCURESTI', 'JudecatoriaSECTORUL6BUCURESTI', 'JudecatoriaBUFTEA', 'JudecatoriaCORNETU',
  'JudecatoriaGIURGIU', 'JudecatoriaBOLINTINVALE', 'JudecatoriaALEXANDRIA', 'JudecatoriaROSIORIDEVEDE', 'JudecatoriaTURNUMAGURELE',
  'JudecatoriaVIDELE', 'JudecatoriaZIMNICEA', 'JudecatoriaCALARASI', 'JudecatoriaLEHLIUGARA', 'JudecatoriaOLTENITA',
  'JudecatoriaSLOBOZIA', 'JudecatoriaFETESTI', 'JudecatoriaURZICENI'];

function listaNetrecute() { return setari().instanteNetrecute || NETRECUTE; }
function pePortalulVechi(cod, lista) { return (lista || listaNetrecute()).indexOf(cod) >= 0; }

/* Al doilea număr din dosar arată instanța la care s-a înregistrat prima dată. Folosit doar până la prima
   citire de pe portal, când instanța nu este cunoscută din altă parte. */
var COD_INREGISTRARE = {
  2: 'CurteadeApelBUCURESTI', 3: 'TribunalulBUCURESTI', 4: 'JudecatoriaSECTORUL4BUCURESTI', 36: 'CurteadeApelCONSTANTA',
  87: 'TribunalulTELEORMAN', 93: 'TribunalulILFOV', 94: 'JudecatoriaBUFTEA', 99: 'TribunalulIASI', 105: 'TribunalulPRAHOVA',
  118: 'TribunalulCONSTANTA', 120: 'TribunalulDAMBOVITA', 192: 'JudecatoriaBOLINTINVALE', 212: 'JudecatoriaCONSTANTA',
  292: 'JudecatoriaROSIORIDEVEDE', 299: 'JudecatoriaSECTORUL1BUCURESTI', 300: 'JudecatoriaSECTORUL2BUCURESTI',
  301: 'JudecatoriaSECTORUL3BUCURESTI', 302: 'JudecatoriaSECTORUL5BUCURESTI', 303: 'JudecatoriaSECTORUL6BUCURESTI', 1748: 'JudecatoriaCORNETU'
};
function instDinNumar(numar) { return COD_INREGISTRARE[String(numar).split('/')[1]] || ''; }

/* Serviciul public al portalului vechi al instanțelor (SOAP, numai citire).
   Merge numai prin HTTP: varianta HTTPS răspunde cu eroarea 525. */

var PORTAL_URL = 'http://portalquery.just.ro/query.asmx';
var PORTAL_NS = 'portalquery.just.ro';
var PORTAL_PAUZA = 1000;

function escXml(s) { return esc(s).replace(/&#39;/g, '&apos;'); }

/* Portalul ține „ş/ţ” cu sedilă; „ș/ț” cu virgulă nu găsesc nimic, iar literele simple găsesc tot. */
function textPentruPortal(s) { return curat(faraDiacritice(s)); }

function cerereSoap(p) {
  return '<?xml version="1.0" encoding="utf-8"?>' +
    '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
    '<soap:Body><CautareDosare xmlns="' + PORTAL_NS + '">' +
    '<numarDosar>' + escXml(p.numar || '') + '</numarDosar><obiectDosar></obiectDosar>' +
    '<numeParte>' + escXml(p.nume || '') + '</numeParte>' +
    (p.institutie ? '<institutie>' + escXml(p.institutie) + '</institutie>' : '<institutie xsi:nil="true"/>') +
    (p.dela ? '<dataStart>' + p.dela + 'T00:00:00</dataStart>' : '<dataStart xsi:nil="true"/>') +
    (p.panala ? '<dataStop>' + p.panala + 'T00:00:00</dataStop>' : '<dataStop xsi:nil="true"/>') +
    '</CautareDosare></soap:Body></soap:Envelope>';
}

/* Cititor XML mic și tolerant: portalul trimite uneori caractere interzise, care opresc cititoarele stricte. */
function decXml(s) {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, function (_, h) { return semn(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (_, z) { return semn(+z); })
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
function semn(n) { return n < 32 && n !== 10 && n !== 9 ? ' ' : n > 0x10ffff ? ' ' : String.fromCodePoint(n); }
function citesteXml(xml) {
  var r = /<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<\?[\s\S]*?\?>|<!--[\s\S]*?-->/g;
  var rad = { n: '#', c: [], t: '' }, stiva = [rad], m, poz = 0;
  while ((m = r.exec(xml))) {
    var sus = stiva[stiva.length - 1];
    sus.t += xml.slice(poz, m.index);
    poz = r.lastIndex;
    if (!m[2]) continue;
    var nume = m[2].replace(/^.*:/, '');
    if (m[1]) {
      if (stiva.length < 2 || sus.n !== nume) throw new Error('Răspuns XML incomplet de la portal.');
      stiva.pop();
    } else {
      var e = { n: nume, c: [], t: '' };
      sus.c.push(e);
      if (!m[4]) stiva.push(e);
    }
  }
  if (stiva.length !== 1) throw new Error('Răspuns XML incomplet de la portal.');
  return rad;
}
function copil(e, n) {
  for (var i = 0; e && i < e.c.length; i++) if (e.c[i].n === n) return e.c[i];
  return null;
}
function text(e, n) { var c = copil(e, n); return c ? curat(decXml(c.t)) : ''; }
function copii(e, lista, n) { var l = copil(e, lista); return l ? l.c.filter(function (x) { return x.n === n; }) : []; }
/* Datele goale vin și ca „0001-01-01”. */
function dataXml(e, n) { var s = text(e, n).slice(0, 10); return esteDataISO(s) && s > '1900-01-01' ? s : ''; }

function citesteDosare(xml) {
  var rad = citesteXml(xml), plic = copil(rad, 'Envelope'), corp = copil(plic, 'Body');
  if (!corp) throw new Error('Răspuns neașteptat de la portal.');
  var er = copil(corp, 'Fault');
  if (er) throw new Error('Portalul a răspuns cu o eroare: ' + text(er, 'faultstring').slice(0, 200));
  var rasp = copil(corp, 'CautareDosareResponse');
  if (!rasp) throw new Error('Răspuns neașteptat de la portal.');
  return copii(rasp, 'CautareDosareResult', 'Dosar').map(function (d) {
    return {
      numar: normNumar(text(d, 'numar')), numarVechi: text(d, 'numarVechi'),
      inst: text(d, 'institutie'), data: dataXml(d, 'data'), modificat: text(d, 'dataModificare').slice(0, 19),
      sectie: text(d, 'departament'), categorie: text(d, 'categorieCazNume') || text(d, 'categorieCaz'),
      stadiu: text(d, 'stadiuProcesualNume') || text(d, 'stadiuProcesual'), obiect: text(d, 'obiect'),
      parti: copii(d, 'parti', 'DosarParte').map(function (p) {
        return parteCurata(text(p, 'nume'), text(p, 'calitateParte'));
      }).filter(function (p) { return p.nume; }),
      sedinte: copii(d, 'sedinte', 'DosarSedinta').map(function (s) {
        return {
          data: dataXml(s, 'data'), ora: citesteOra(text(s, 'ora')), complet: text(s, 'complet'),
          solutie: text(s, 'solutie'), sumar: text(s, 'solutieSumar'), pronuntat: dataXml(s, 'dataPronuntare'),
          document: text(s, 'documentSedinta').replace(/^_+/, ''), nrDocument: text(s, 'numarDocument'), dataDocument: dataXml(s, 'dataDocument')
        };
      }).filter(function (s) { return s.data; })
        .sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a.ora < b.ora ? -1 : a.ora > b.ora ? 1 : 0; }),
      cai: copii(d, 'caiAtac', 'DosarCaleAtac').map(function (c) {
        return { data: dataXml(c, 'dataDeclarare'), parte: text(c, 'parteDeclaratoare').replace(/,\s*$/, ''), tip: text(c, 'tipCaleAtac') };
      })
    };
  });
}

/* Instanțele scriu în numele părții și domiciliul ales („X SRL CU SEDIUL ALES LA CABINET AVOCAT…”), iar calitatea
   vine uneori de două ori („Reclamant Reclamant”). */
function parteCurata(nume, calitate) {
  var m = nume.match(/^(.{3,}?)[\s,(-]+((?:CU\s+)?(?:SEDIUL|SED\.?|DOMICILIUL|DOM\.?)\s+(?:PROCESUAL\s+|PROC\.?\s+)?ALES\b.*|(?:PRIN|LA)\s+(?:AV\.?|AVOCAT|CAB\.?|CABINET|C\.\s?A\.?|SCA|S\.C\.A\.?)(?=[\s.]).*)$/i);
  var j = calitate.length / 2 | 0, r = { nume: m ? curat(m[1]) : nume, calitate: calitate.slice(0, j) === calitate.slice(j + 1) ? calitate.slice(0, j) : calitate };
  if (m) r.ales = curat(m[2]);
  return r;
}

/* O cerere, cu cel mult 4 reîncercări la erori temporare. */
var _cereri = 0;
function cerePortal(p) {
  var asteapta = [1000, 2000, 4000, 8000], ultima;
  for (var i = 0; i <= asteapta.length; i++) {
    if (i) Utilities.sleep(asteapta[i - 1] + Math.floor(Math.random() * 400));
    var cod = 0, corp = '';
    _cereri++;
    try {
      var r = UrlFetchApp.fetch(PORTAL_URL, {
        method: 'post', contentType: 'text/xml; charset=utf-8',
        headers: { SOAPAction: '"' + PORTAL_NS + '/CautareDosare"' },
        payload: cerereSoap(p), muteHttpExceptions: true, followRedirects: false
      });
      cod = r.getResponseCode();
      corp = r.getContentText('UTF-8');
    } catch (e) { ultima = new Error('Portalul nu răspunde.'); continue; }
    if (cod === 200) {
      try { return citesteDosare(corp); } catch (e) { ultima = e; continue; }
    }
    ultima = new Error('Portalul a răspuns cu codul ' + cod + '.');
    /* La numele foarte frecvente portalul dă eroare de fiecare dată; se caută apoi pe fiecare instanță. */
    if (cod === 500 && /Eroare la cautarea dosarelor/i.test(corp)) {
      ultima.preaMulte = true;
      if (i >= 1 || p.institutie) break;
    }
    if (cod >= 300 && cod < 500 && cod !== 429 && cod !== 408) break;
  }
  throw ultima;
}

function dosarDupaNumar(numar) {
  var n = normNumar(numar);
  return cerePortal({ numar: n }).filter(function (d) { return d.numar.toLowerCase() === n.toLowerCase(); });
}
function dosareDupaNume(nume, inst) {
  var toate = cerePortal({ nume: textPentruPortal(nume), institutie: inst });
  var ale = toate.filter(function (d) { return d.parti.some(function (p) { return numeSePotriveste(nume, p.nume); }); });
  ale.plin = toate.length >= 1000;
  return ale;
}

/* Compară ce era salvat cu ce arată portalul acum.
   Regula de bază: nimic din ce era salvat nu se șterge pentru că portalul nu îl mai arată. */

function spuneSedinta(s) {
  return dataScurta(s.data) + (s.ora ? ', ora ' + s.ora : '') + (s.complet ? ', completul ' + s.complet : '');
}
function spuneSolutia(s) {
  return solutieIntreaga(s, ' – ');
}
function etapaNoua(p) {
  return {
    inst: p.inst, data: p.data, modificat: p.modificat, sectie: p.sectie, categorie: p.categorie, stadiu: p.stadiu,
    obiect: p.obiect, parti: p.parti, cai: p.cai, numarVechi: p.numarVechi,
    sedinte: p.sedinte.map(function (s) { return Object.assign({ id: uid('s') }, s); })
  };
}

/* Leagă ședințele vechi de cele noi, ca notele scrise la un termen să rămână la el. */
function potrivesteSedinte(vechi, noi, azi) {
  var perechi = [], liberV = vechi.slice(), liberN = noi.slice();
  function trece(test) {
    liberV = liberV.filter(function (v) {
      for (var i = 0; i < liberN.length; i++) if (test(v, liberN[i])) {
        perechi.push([v, liberN[i]]); liberN.splice(i, 1); return false;
      }
      return true;
    });
  }
  trece(function (v, n) { return v.data === n.data && v.complet === n.complet && v.ora === n.ora; });
  trece(function (v, n) { return v.data === n.data && v.complet === n.complet; });
  trece(function (v, n) { return v.data === n.data; });
  /* Termen viitor dispărut și exact unul nou apărut în viitor, fără soluție: a fost mutat (preschimbat). */
  var vv = liberV.filter(function (v) { return v.data >= azi && !spuneSolutia(v); });
  var nv = liberN.filter(function (n) { return n.data >= azi && !spuneSolutia(n); });
  if (vv.length === 1 && nv.length === 1) {
    perechi.push([vv[0], nv[0]]);
    liberV.splice(liberV.indexOf(vv[0]), 1); liberN.splice(liberN.indexOf(nv[0]), 1);
  }
  return { perechi: perechi, disparute: liberV, noi: liberN };
}

function comparaEtapa(v, p, azi) {
  var m = [], inst = numeInstanta(p.inst);
  function zi(fel, titlu, vechi, nou, sedintaId) { m.push({ fel: fel, titlu: titlu, vechi: vechi || '', nou: nou || '', inst: p.inst, sedintaId: sedintaId || '' }); }

  var pot = potrivesteSedinte(v.sedinte, p.sedinte, azi), rez = [];
  pot.perechi.forEach(function (x) {
    var a = x[0], b = Object.assign({ id: a.id }, x[1]);
    if (a.data !== b.data) zi('mutat', 'Termen mutat', spuneSedinta(a), spuneSedinta(b), a.id);
    else {
      if (a.ora !== b.ora && b.data >= azi) zi('ora', 'S-a schimbat ora termenului din ' + dataScurta(b.data), a.ora || 'fără oră', b.ora || 'fără oră', a.id);
      if (a.complet !== b.complet && b.data >= azi) zi('complet', 'S-a schimbat completul la termenul din ' + dataScurta(b.data), a.complet || 'necompletat', b.complet || 'necompletat', a.id);
      if (a.disparut) zi('reaparut', 'Termenul a reapărut pe portal', '', spuneSedinta(b), a.id);
    }
    if (spuneSolutia(a) !== spuneSolutia(b)) {
      /* Dacă soluția dispare de pe portal, rămâne cea salvată. */
      if (!spuneSolutia(b)) { b.solutie = a.solutie; b.sumar = a.sumar; }
      else zi('solutie', (spuneSolutia(a) ? 'Soluție modificată' : 'Soluție nouă') + ' la termenul din ' + dataScurta(b.data), spuneSolutia(a), spuneSolutia(b), a.id);
    }
    if (b.document && (a.document !== b.document || a.nrDocument !== b.nrDocument)) {
      /* Soluția și hotărârea apar de obicei împreună: un singur anunț. */
      var u = m[m.length - 1];
      if (u && u.fel === 'solutie' && u.sedintaId === a.id) u.nou += '\n' + numeDocument(b);
      else zi('document', 'Document nou la termenul din ' + dataScurta(b.data), '', numeDocument(b), a.id);
    }
    rez.push(b);
  });
  pot.noi.forEach(function (n) {
    var s = Object.assign({ id: uid('s') }, n);
    zi(n.data >= azi ? 'termen' : 'sedinta', n.data >= azi ? 'Termen nou' : 'Ședință adăugată', '', spuneSedinta(n) + (spuneSolutia(n) ? '. ' + spuneSolutia(n) : ''), s.id);
    if (spuneSolutia(n)) m[m.length - 1].cuSolutie = true;
    rez.push(s);
  });
  pot.disparute.forEach(function (s) {
    if (s.data >= azi && !s.disparut) zi('disparut', 'Termen dispărut de pe portal', spuneSedinta(s), 'de verificat la instanță', s.id);
    rez.push(Object.assign({}, s, { disparut: true }));
  });
  rez.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a.ora < b.ora ? -1 : a.ora > b.ora ? 1 : 0; });

  [['stadiu', 'Stadiu schimbat'], ['sectie', 'Secție schimbată'], ['obiect', 'Obiect schimbat'], ['categorie', 'Materie schimbată']].forEach(function (c) {
    if (p[c[0]] && v[c[0]] !== p[c[0]]) zi(c[0], c[1], v[c[0]], p[c[0]]);
  });

  function cheieP(x) { return normText(x.nume) + '|' + normText(x.calitate); }
  var pv = {}, pn = {};
  v.parti.forEach(function (x) { pv[cheieP(x)] = x; });
  p.parti.forEach(function (x) { pn[cheieP(x)] = x; });
  function spuneParti(l) {
    var t = l.slice(0, 6).map(function (x) { return x.nume + (x.calitate ? ' (' + x.calitate + ')' : ''); }).join('; ');
    return l.length > 6 ? t + ' și încă ' + (l.length - 6) : t;
  }
  var ies = v.parti.filter(function (x) { return !pn[cheieP(x)]; }), intra = p.parti.filter(function (x) { return !pv[cheieP(x)]; });
  if (p.parti.length && (ies.length || intra.length)) zi('parti', 'Părți schimbate', spuneParti(ies), spuneParti(intra));

  function cheieC(c) { return c.data + '|' + normText(c.parte) + '|' + normText(c.tip); }
  var cv = {};
  v.cai.forEach(function (c) { cv[cheieC(c)] = 1; });
  p.cai.forEach(function (c) {
    if (!cv[cheieC(c)]) zi('cale', 'Cale de atac declarată', '', [c.tip, c.parte, c.data && dataScurta(c.data)].filter(Boolean).join(', '));
  });

  return {
    etapa: {
      inst: p.inst, data: p.data || v.data, modificat: p.modificat, sectie: p.sectie || v.sectie, categorie: p.categorie || v.categorie,
      stadiu: p.stadiu || v.stadiu, obiect: p.obiect || v.obiect, numarVechi: p.numarVechi || v.numarVechi,
      parti: p.parti.length ? p.parti : v.parti, cai: p.cai.length ? p.cai : v.cai, sedinte: rez
    },
    modificari: m
  };
}
function numeDocument(s) {
  var d = numeDoc(s.document);
  return d + (s.nrDocument ? ' nr. ' + s.nrDocument : '') + (s.dataDocument ? ' din ' + dataScurta(s.dataDocument) : '');
}

/* Aplică răspunsul portalului pe un dosar. Întoarce modificările; la prima citire, lista este goală. */
function aplicaPortal(dosar, raspuns, azi) {
  var prima = !dosar.citit, m = [];
  if (!raspuns.length) return { prima: false, modificari: [], gol: true };
  var etape = (dosar.etape || []).slice();
  raspuns.forEach(function (p) {
    var i = etape.findIndex(function (e) { return e.inst === p.inst; });
    if (i < 0) {
      var e = etapaNoua(p);
      etape.push(e);
      if (!prima) {
        var urm = e.sedinte.filter(function (s) { return s.data >= azi; })[0];
        m.push({ fel: 'etapa', titlu: 'Dosarul a ajuns la ' + numeInstanta(p.inst), vechi: '', nou: [p.stadiu, urm ? 'termen ' + spuneSedinta(urm) : 'fără termen fixat'].filter(Boolean).join(', '), inst: p.inst, sedintaId: '' });
      }
    } else {
      var r = comparaEtapa(etape[i], p, azi);
      etape[i] = r.etapa;
      m = m.concat(r.modificari);
    }
  });
  etape.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
  dosar.etape = etape;
  dosar.citit = true;
  return { prima: prima, modificari: prima ? [] : m, gol: false };
}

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

/* E-mailurile: noutăți, suprapuneri, raportul de luni și avertizarea tehnică.
   Notele avocatului nu apar niciodată în e-mailuri. */

function linkAplicatie() { return PropertiesService.getScriptProperties().getProperty('LINK') || ScriptApp.getService().getUrl() || ''; }

function sablon(titlu, subtitlu, corp) {
  var l = linkAplicatie();
  return '<div style="background:#f4f3f5;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;color:#17151a">' +
    '<div style="max-width:640px;margin:0 auto;background:#fff;border-radius:6px;overflow:hidden">' +
    '<div style="background:#17151a;color:#fff;padding:28px 28px 26px"><div style="font-family:Georgia,\'Times New Roman\',serif;font-size:27px;line-height:1.2">' + esc(titlu) + '</div>' +
    (subtitlu ? '<div style="font-size:15px;margin-top:6px;color:#b3adba">' + esc(subtitlu) + '</div>' : '') + '</div>' +
    '<div style="padding:8px 28px 28px;font-size:15px;line-height:1.5">' + corp +
    (l ? '<div style="margin-top:26px"><a href="' + esc(l) + '" style="background:#17151a;color:#fff;text-decoration:none;padding:13px 22px;border-radius:6px;display:inline-block;font-weight:700">Deschide aplicația</a></div>' : '') +
    '</div></div><div style="max-width:640px;margin:14px auto 0;font-size:12px;line-height:1.5;color:#66616c">Sursa: portal.just.ro. Datele sunt informative și nu înlocuiesc citația sau comunicarea oficială.</div></div>';
}
function titluSec(t) { return '<h2 style="font-family:Georgia,\'Times New Roman\',serif;font-weight:400;font-size:21px;margin:30px 0 10px">' + esc(t) + '</h2>'; }
function rand(sus, jos, dreapta) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e0e4"><tr><td style="padding:10px 12px 10px 0;vertical-align:top"><div style="font-weight:700">' + sus + '</div>' +
    (jos ? '<div style="color:#66616c;font-size:14px">' + jos + '</div>' : '') + '</td>' + (dreapta ? '<td style="padding:10px 0;vertical-align:top;text-align:right;white-space:nowrap;font-size:14px">' + dreapta + '</td>' : '') + '</tr></table>';
}
function antetDosar(d, azi) { return esc(numeClienti(d) || 'Fără client ales') + ' · ' + esc(d.numar); }

function trimiteMail(subiect, html, fel) {
  var cui = setari().email;
  if (!cui) throw new Error('Nu este setată adresa de e-mail.');
  var t = html.replace(/<\/(div|h2|tr)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  MailApp.sendEmail({ to: cui, subject: subiect, htmlBody: html, body: t, name: 'Dosare' });
  var l = sistem('mailuri', []);
  l.unshift({ la: acumISO(), subiect: subiect, fel: fel });
  puneSistem('mailuri', l.slice(0, 30));
}

/* Lista se marchează „trimis” doar după ce e-mailul a plecat; altfel vine la verificarea următoare. */
function trimiteNoutati() {
  cuLacat(function () {
    var azi = aziISO();
    var m = Depozit.toate('modificari').filter(function (x) { return !x.trimis; });
    var k = Depozit.toate('candidati').filter(function (x) { return !x.trimis && x.stare === 'asteapta'; });
    var initiale = k.filter(function (x) { return x.initial; }), noi = k.filter(function (x) { return !x.initial; });
    var r = sistem('rulare', {});
    var primeleCitiri = r.initialeTrimise ? 0 : r.initiale || 0;
    if (!m.length && !k.length && primeleCitiri < 5) return;
    var h = compuneNoutati(m, noi, initiale, primeleCitiri, azi);
    trimiteMail(h.subiect, h.html, 'noutati');
    m.forEach(function (x) { x.trimis = true; Depozit.pune('modificari', x); });
    k.forEach(function (x) { x.trimis = true; Depozit.pune('candidati', x); });
    r.initialeTrimise = true;
    puneSistem('rulare', r);
  });
}
function compuneNoutati(m, noi, initiale, primeleCitiri, azi) {
  var pe = {}, ord = [];
  m.forEach(function (x) { if (!pe[x.dosarId]) { pe[x.dosarId] = []; ord.push(x.dosarId); } pe[x.dosarId].push(x); });
  var c = '';
  ord = ord.filter(function (id) { return Depozit.ia('dosare', id); });
  if (ord.length) {
    c += titluSec('Ce s-a schimbat');
    ord.forEach(function (id) {
      var d = Depozit.ia('dosare', id);
      c += '<div style="border-top:1px solid #e2e0e4;padding:12px 0"><div style="font-weight:700">' + antetDosar(d, azi) + '</div>';
      pe[id].forEach(function (x) {
        c += '<div style="margin-top:8px"><div>' + esc(x.titlu) + (x.inst ? '<span style="color:#66616c">, ' + esc(numeInstanta(x.inst)) + '</span>' : '') + '</div>' +
          (x.vechi ? '<div style="color:#66616c">Era: ' + esc(x.vechi) + '</div>' : '') +
          (x.nou ? '<div style="font-weight:700;color:#7d1531">' + (x.vechi ? 'Acum: ' : '') + esc(x.nou) + '</div>' : '') + '</div>';
      });
      c += '</div>';
    });
  }
  if (noi.length) {
    c += titluSec('Dosare noi, de confirmat');
    noi.slice(0, 40).forEach(function (k) { c += randCandidat(k); });
    if (noi.length > 40) c += rand('și încă ' + (noi.length - 40), '');
  }
  if (primeleCitiri || initiale.length) {
    c += titluSec('Prima citire de pe portal');
    if (primeleCitiri) c += '<p style="margin:0 0 8px">' + esc(plural(primeleCitiri, 'dosar a fost citit', 'dosare au fost citite')) + ' pentru prima dată. De acum primești doar schimbările.</p>';
    if (initiale.length) c += '<p style="margin:0">' + esc(plural(initiale.length, 'dosar găsit după numele clienților te așteaptă', 'dosare găsite după numele clienților te așteaptă')) + ' în „De confirmat”.</p>';
  }
  var s = [];
  if (ord.length === 1) { var d0 = Depozit.ia('dosare', ord[0]); s.push(pe[ord[0]][0].titlu + ', ' + (numeClienti(d0) || d0.numar)); }
  else if (ord.length) s.push('Schimbări în ' + plural(ord.length, 'dosar', 'dosare'));
  if (noi.length) s.push(plural(noi.length, 'dosar nou', 'dosare noi') + ' de confirmat');
  if (!s.length) s.push('Prima citire a dosarelor s-a încheiat');
  return { subiect: s.join(' și '), html: sablon(s.join(' și '), 'Verificarea din ' + dataLunga(azi) + ', ora ' + acumISO().slice(11, 16), c) };
}
function randCandidat(k) {
  var c = Depozit.ia('clienti', k.clientId);
  return rand(esc(k.numar) + ' · ' + esc(c ? c.nume : ''), esc([numeInstanta(k.inst), k.obiect, k.stadiu].filter(Boolean).join(', ')), k.urmator ? esc(dataScurta(k.urmator)) : '');
}

function randTermen(t) {
  var c = t.dosar ? numeClienti(t.dosar) : t.clientId && Depozit.ia('clienti', t.clientId) ? Depozit.ia('clienti', t.clientId).nume : '';
  var sus = [c || (t.dosar ? 'Fără client ales' : ''), t.dosar ? t.dosar.numar : ''].filter(Boolean).join(' · ') || t.titlu;
  return rand(esc(sus), esc([t.fel === 'sedinta' ? '' : t.titlu, numeInstanta(t.inst) || t.loc, t.complet && 'completul ' + t.complet].filter(Boolean).join(', ')) + (t.disparut ? ' <b style="color:#7d1531">De verificat: nu mai apare pe portal</b>' : ''), esc(t.ora || 'fără oră'));
}
function trimiteSuprapuneri() {
  cuLacat(function () {
    var azi = aziISO(), z = suprapuneri(azi, plusZile(azi, setari().suprapunereZile)), st = sistem('suprapuneri', {}), noi = [];
    z.forEach(function (x) {
      var semn = x.termene.map(function (t) { return t.cheie + '@' + t.ora; }).sort().join('|');
      if (st[x.data] !== semn) { st[x.data] = semn; noi.push(x); }
    });
    Object.keys(st).forEach(function (d) { if (d < azi) delete st[d]; });
    if (!noi.length) return;
    var c = noi.map(function (x) { return titluSec(dataLunga(x.data)) + x.termene.map(randTermen).join(''); }).join('');
    var t = noi.length === 1 ? plural(noi[0].termene.length, 'termen', 'termene') + ' în aceeași zi: ' + dataLunga(noi[0].data) : plural(noi.length, 'zi', 'zile') + ' cu termene suprapuse';
    trimiteMail(t, sablon(t, 'Ai timp să ceri substituire sau amânare.', c), 'suprapunere');
    puneSistem('suprapuneri', st);
  });
}

function trimiteRaportLuni() {
  cuLacat(function () {
    var azi = aziISO();
    if (ziuaSapt(azi) !== 1 || +acumISO().slice(11, 13) < setari().oraRaport || sistem('raportTrimis', '') === azi) return;
    var r = compuneRaport(azi);
    trimiteMail(r.subiect, r.html, 'raport');
    puneSistem('raportTrimis', azi);
  });
}
function compuneRaport(azi) {
  var s = setari(), sapt = plusZile(azi, -7), lista = listaNetrecute();
  var dosare = Depozit.toate('dosare'), active = dosare.filter(function (d) { return d.stare === 'activ'; });
  var noi = active.filter(function (d) { return (d.creat || '').slice(0, 10) > sapt && d.sursa !== 'import'; });
  var cand = Depozit.toate('candidati').filter(function (k) { return k.stare === 'asteapta'; });
  var term = toateTermenele(azi, plusZile(azi, 30)).filter(function (t) { return t.fel !== 'limita'; });
  var lim = toateTermenele(azi, plusZile(azi, 60)).filter(function (t) { return t.fel === 'limita'; });
  var prop = Depozit.toate('termene').filter(function (t) { return t.stare === 'propus' && (!t.dosarId || (Depozit.ia('dosare', t.dosarId) || {}).stare === 'activ'); });
  var sarc = Depozit.toate('sarcini').filter(function (x) { return !x.gata && x.limita && x.limita <= plusZile(azi, 14); }).sort(function (a, b) { return a.limita < b.limita ? -1 : 1; });
  var man = dosareCuManuale(azi), stat = active.filter(function (d) { return faraMiscare(d, azi, s.luniFaraMiscare, man); });
  var nev = active.filter(function (d) { return neverificat(d, azi, lista); });
  var st = sistem('stare', {}), c = '';
  if (!st.ultimaReusita || zileIntre(st.ultimaReusita.slice(0, 10), azi) >= 1) c += '<p style="background:#f8edf0;padding:12px 14px;border-radius:8px;margin:18px 0 0">Ultima verificare reușită a portalului: ' + esc(st.ultimaReusita ? dataScurta(st.ultimaReusita) + ', ora ' + st.ultimaReusita.slice(11, 16) : 'niciuna') + '. Datele de mai jos pot fi vechi.</p>';

  c += titluSec('Dosare noi');
  noi.forEach(function (d) { c += rand(antetDosar(d, azi), esc([numeInstanta(instDosar(d, azi)), obiectDosar(d, azi)].filter(Boolean).join(', '))); });
  cand.slice(0, 15).forEach(function (k) { c += randCandidat(k).replace('<div style="font-weight:700">', '<div style="font-weight:700">De confirmat: '); });
  if (cand.length > 15) c += rand('și încă ' + (cand.length - 15) + ' de confirmat', '');
  if (!noi.length && !cand.length) c += '<p style="margin:0">Niciunul săptămâna trecută.</p>';

  c += titluSec('Termene în următoarele 30 de zile');
  if (!term.length) c += '<p style="margin:0">Niciun termen.</p>';
  var zi = '';
  term.forEach(function (t) {
    if (t.data !== zi) { zi = t.data; c += '<div style="margin:14px 0 6px;font-weight:700;color:#7d1531">' + esc(dataLunga(zi)) + '</div>'; }
    c += randTermen(t);
  });
  if (lim.length || prop.length || sarc.length) {
    c += titluSec('Termene limită și sarcini');
    lim.forEach(function (t) { c += rand(esc(t.titlu) + (t.dosar ? ' · ' + antetDosar(t.dosar, azi) : ''), '', '<b>' + esc(dataScurta(t.data)) + '</b>'); });
    prop.forEach(function (t) { var d = Depozit.ia('dosare', t.dosarId); c += rand(esc(t.titlu) + (d ? ' · ' + antetDosar(d, azi) : ''), t.data ? 'Dată propusă, neconfirmată' : 'Lipsește data comunicării', t.data ? esc(dataScurta(t.data)) : ''); });
    sarc.forEach(function (x) { var d = x.dosarId && Depozit.ia('dosare', x.dosarId); c += rand(esc(x.text), d ? antetDosar(d, azi) : '', (x.limita < azi ? '<b style="color:#7d1531">depășită, </b>' : '') + esc(dataScurta(x.limita))); });
  }
  if (stat.length) {
    c += titluSec('Fără mișcare de ' + plural(s.luniFaraMiscare, 'lună', 'luni'));
    stat.forEach(function (d) { c += rand(antetDosar(d, azi), esc(numeInstanta(instDosar(d, azi))), 'din ' + esc(dataScurta(ultimaMiscare(d)))); });
  }
  if (nev.length) {
    c += titluSec('Neverificate automat') + '<p style="margin:0 0 8px;color:#66616c">Instanțele acestea publică pe portalul nou sau sunt la Înalta Curte. Urmărește-le tu.</p>';
    nev.forEach(function (d) { c += rand(antetDosar(d, azi), esc(numeInstanta(instDosar(d, azi)))); });
  }
  c += titluSec('Toate dosarele în curs (' + active.length + ')');
  var urm = {};
  toateTermenele(azi).forEach(function (t) { if (t.dosar && t.fel !== 'limita' && !urm[t.dosar.id]) urm[t.dosar.id] = t.data; });
  active.slice().sort(function (a, b) { return (numeClienti(a) || 'ž').localeCompare(numeClienti(b) || 'ž', 'ro'); }).forEach(function (d) {
    c += rand(antetDosar(d, azi), esc([numeInstanta(instDosar(d, azi)), stadiuDosar(d, azi)].filter(Boolean).join(', ')), urm[d.id] ? esc(dataScurta(urm[d.id])) : 'fără termen');
  });
  var sters = deSters(azi, 30);
  if (sters.length) c += titluSec('Se șterg în 30 de zile') + sters.map(function (d) { return rand(antetDosar(d, azi), 'Mandat încheiat; datele de pe portal ajung la termenul de păstrare.'); }).join('');
  var t7 = term.filter(function (t) { return t.data <= plusZile(azi, 6); }).length;
  var t = t7 ? plural(t7, 'termen', 'termene') + ' săptămâna aceasta' : 'Niciun termen săptămâna aceasta';
  return { subiect: 'Raportul de luni: ' + t.charAt(0).toLowerCase() + t.slice(1), html: sablon(t, 'Raportul din ' + dataLunga(azi) + ' · ' + plural(active.length, 'dosar în curs', 'dosare în curs'), c) };
}

function trimiteAvertizare() {
  cuLacat(function () {
    var azi = aziISO(), st = sistem('stare', {}), ref = st.ultimaReusita || st.instalat;
    if (!ref || milisecundeDeLa(ref) < 48 * 3600 * 1000 || sistem('avertizat', '') === azi) return;
    var n = Depozit.toate('dosare').filter(function (d) { return d.stare === 'activ' && d.urmarit !== false; }).length;
    var r = sistem('rulare', {}), er = (r.erori || [])[0];
    var c = '<p>Lipsa altor e-mailuri <b>nu</b> înseamnă că nu s-a schimbat nimic. Verifică direct pe portal dosarele cu termen apropiat.</p>' +
      rand(plural(n, 'dosar neverificat', 'dosare neverificate'), er ? 'Ultima eroare: ' + esc(er.text) : '') + titluSec('Termenele din următoarele 7 zile, după ultimele date') + toateTermenele(azi, plusZile(azi, 7)).map(function (t) { return rand(esc(dataLunga(t.data)), '') + randTermen(t); }).join('');
    trimiteMail('Portalul nu a putut fi verificat de două zile', sablon('Portalul nu a putut fi verificat de două zile', 'Ultima verificare reușită: ' + (st.ultimaReusita ? dataScurta(st.ultimaReusita) + ', ora ' + st.ultimaReusita.slice(11, 16) : 'niciuna'), c), 'avertizare');
    puneSistem('avertizat', azi);
  });
}

/* Google Calendar: un calendar separat, „Termene dosare”. Aplicația scrie în el, nu citește din el. */

var CALENDAR_NUME = 'Termene dosare';
var CALENDAR_PE_RULARE = 120;

function calendarulNostru() {
  var id = sistem('calendarId', ''), c = id ? CalendarApp.getCalendarById(id) : null;
  if (!c) {
    c = CalendarApp.createCalendar(CALENDAR_NUME, { timeZone: FUS, summary: 'Termenele din aplicația Dosare. Modificările se fac în aplicație.' });
    puneSistem('calendarId', c.getId());
    puneSistem('calendarEv', {});
  }
  return c;
}
function evenimentDorit(t) {
  var client = t.dosar ? numeClienti(t.dosar) : t.clientId && Depozit.ia('clienti', t.clientId) ? Depozit.ia('clienti', t.clientId).nume : '';
  var ce = t.fel === 'sedinta' ? '' : t.titlu + ': ';
  return {
    titlu: (t.disparut ? 'DE VERIFICAT: ' : '') + ce + ([client, t.dosar && t.dosar.numar].filter(Boolean).join(', ') || (t.fel === 'sedinta' ? 'Ședință' : '')).trim(),
    data: t.data, ora: t.ora || '', loc: numeInstanta(t.inst) || t.loc || '',
    text: [t.dosar && 'Dosar ' + t.dosar.numar, client && 'Client: ' + client, t.inst && 'Instanța: ' + numeInstanta(t.inst), t.complet && 'Completul: ' + t.complet,
      t.disparut && 'Termenul nu mai apare pe portal. Verifică la instanță.', 'Scris de aplicația Dosare; modificările făcute aici se pierd.'].filter(Boolean).join('\n')
  };
}
function sincronizeazaCalendar() {
  if (!setari().calendar) return;
  cuLacat(function () {
    var azi = aziISO(), cal = calendarulNostru(), ev = sistem('calendarEv', {}), dorite = {}, n = 0, mem = setari().mementouri;
    toateTermenele(azi).forEach(function (t) { dorite[t.cheie] = evenimentDorit(t); });
    var ramase = false;
    try {
      Object.keys(ev).forEach(function (k) {
        if (dorite[k]) return;
        /* Evenimentele trecute rămân în calendar, ca istoric; cele viitoare fără termen se șterg. */
        if (ev[k].data >= azi) { var e = cal.getEventById(ev[k].id); if (e) try { e.deleteEvent(); } catch (x) { if (!/not exist|deleted|nu există/i.test(x.message)) throw x; } }
        delete ev[k];
      });
      Object.keys(dorite).forEach(function (k) {
        var d = dorite[k], semn = JSON.stringify([d, mem]);
        if (ev[k] && ev[k].semn === semn) return;
        if (n >= CALENDAR_PE_RULARE) { ramase = true; return; }
        n++;
        if (ev[k]) { var v = cal.getEventById(ev[k].id); if (v) try { v.deleteEvent(); } catch (x) { if (!/not exist|deleted|nu există/i.test(x.message)) throw x; } delete ev[k]; }
        var e, opt = { description: d.text, location: d.loc };
        if (d.ora) {
          var s = momentRo(d.data, d.ora);
          e = cal.createEvent(d.titlu, s, new Date(s.getTime() + 3600 * 1000), opt);
        } else e = cal.createAllDayEvent(d.titlu, momentRo(d.data, '00:00'), opt);
          /* La evenimentele fără oră mementoul se numără de la miezul nopții; minus 9 ore înseamnă ora 9 dimineața. */
        e.removeAllReminders();
        mem.forEach(function (z) { if (z > 0 && z <= 28) e.addPopupReminder(z * 1440 - (d.ora ? 0 : 540)); });
        ev[k] = { id: e.getId(), semn: semn, data: d.data };
        if (n % 10 === 0) Utilities.sleep(500);
      });
    } finally {
      /* Ce s-a creat se ține minte și dacă o operație următoare dă eroare, ca să nu apară dubluri. */
      puneSistem('calendarEv', ev);
      var id = sistem('calendarId', '');
      Depozit.scrie();
      puneSistem('calendarRamase', ramase);
      if (!id) puneSistem('calendarId', cal.getId());
    }
    if (ramase) {
      stergeDeclansatoare('sincronizeazaCalendar');
      ScriptApp.newTrigger('sincronizeazaCalendar').timeBased().after(60 * 1000).create();
    }
  });
}
/* Momentul exact pentru o dată și oră din România, oricare ar fi fusul scriptului. */
function momentRo(data, ora) { return Utilities.parseDate(data + ' ' + ora, FUS, 'yyyy-MM-dd HH:mm'); }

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
