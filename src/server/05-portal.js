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
