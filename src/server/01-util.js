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
