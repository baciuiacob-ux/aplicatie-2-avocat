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
