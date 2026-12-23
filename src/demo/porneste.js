/* Pregătește demonstrația: import, prima citire, câteva note, apoi o verificare cu noutăți. */

var DEMO = (function () {
  var portal = falsPortal([]), pas = 0;
  FALS.portal = portal;
  function lucratoare(n) { var d = plusZile(aziISO(), n), k = n < 0 ? -1 : 1; while (motivNelucrator(d)) d = plusZile(d, k); return d; }
  function ap(m, p) { var r = JSON.parse(api(m, JSON.stringify(p || {}))); if (!r.ok) throw new Error(r.eroare); return r.r; }
  function verifica() {
    ruleazaProgramat();
    for (var i = 0; i < 30; i++) { var t = FALS.declansatoare.filter(function (x) { return x.f === 'continuaVerificarea'; })[0]; if (!t) return; continuaVerificarea(); }
  }
  portal.dosare = dosareInventate(lucratoare);
  /* Starea „de acum câteva zile”: fără noutățile de azi. */
  var acum = portal.dosare.map(function (d) { return Object.assign({}, d, { sedinte: d.sedinte.map(function (s) { return Object.assign({}, s); }) }); });
  portal.dosare[2].sedinte[1] = Object.assign({}, portal.dosare[2].sedinte[1], { solutie: '', sumar: '', document: '', nrDocument: '', dataDocument: '', pronuntat: '' });
  portal.dosare[1].sedinte[1] = Object.assign({}, portal.dosare[1].sedinte[1], { data: lucratoare(19), ora: '08:30' });
  portal.dosare = portal.dosare.filter(function (d) { return d.numar !== '8821/999/2026'; });

  instaleaza();
  var foaie = SpreadsheetApp.create('Lista mea de dosare (exemplu)'), f = foaie.getSheets()[0];
  var t = [['Număr dosar', 'Instanța', 'Client', 'Părți', 'Obiect', 'Termen', 'Ora']].concat([
    ['9101/999/2026', 'Tribunalul București', 'Moraru Exemplu Valeria', '', '', '', ''], ['1188/999/2024', 'Tribunalul București', 'Moraru Exemplu Valeria', '', '', '', ''],
    ['4417/999/2026', 'Judecătoria Cornetu', 'Dobre Inventat Radu', '', '', '', ''], ['2208/999/2026', 'Judecătoria Sectorului 4 București', 'Trans Imaginar Logistic SRL', '', '', '', ''],
    ['7730/999/2025', 'Tribunalul București', 'Păun Fictiv Andrei', '', '', '', ''], ['3051/999/2026', 'Tribunalul Ilfov', 'Asociația Vecinii Demonstrativi', '', '', '', ''],
    ['5120/999/2026', 'Judecătoria Buftea', '', 'creditor: TRANS IMAGINAR LOGISTIC SRL; debitor: NORDIC FICTIV CONSTRUCT SRL', 'ordonanță de plată', '', ''],
    ['640/999/2026', 'Judecătoria Constanța', 'Trans Imaginar Logistic SRL', 'reclamant: TRANS IMAGINAR LOGISTIC SRL; pârât: DEPOZITUL PLĂSMUIT SRL', 'pretenții', lucratoare(9), '11:00']]);
  f.getRange(1, 1, t.length, 7).setValues(t);
  var p = ap('importAnalizeaza', { linkuri: [foaie.getUrl()] });
  ap('importAplica', { dosare: p.dosare, titlu: 'Lista mea' });
  verifica();

  var S0 = ap('stare'), d = function (n) { return S0.dosare.filter(function (x) { return x.numar === n; })[0]; }, m = d('9101/999/2026'), pa = d('7730/999/2025');
  var ma = S0.clienti.filter(function (c) { return /Moraru/.test(c.nume); })[0], tr = S0.clienti.filter(function (c) { return /Trans/.test(c.nume); })[0];
  ap('clientSalveaza', { id: ma.id, nume: ma.nume, tip: 'pf', tel: '0700 555 010', email: 'valeria@exemplu.ro', obs: 'Preferă să fie sunată după ora 17.', variante: [] });
  ap('clientSalveaza', { id: tr.id, nume: tr.nume, tip: 'pj', tel: '0700 555 022', email: 'juridic@exemplu.ro', obs: '', variante: ['Trans Imaginar'] });
  ap('notaSalveaza', { dosarId: m.id, sedintaId: m.etape[0].sedinte[1].id, text: 'Expertul cere acces în imobil. Clienta a promis cheile până vineri. Judecătoarea a insistat să nu mai cerem amânare.' });
  ap('notaSalveaza', { dosarId: pa.id, sedintaId: pa.etape[1].sedinte[0].id, text: 'Apelanta nu a depus statele de plată. De invocat decăderea la termenul următor.' });
  ap('dosarSalveaza', { id: m.id, onorariu: { suma: 6000, moneda: 'RON', plati: [{ data: lucratoare(-180), suma: 2500 }, { data: lucratoare(-60), suma: 1500 }] } });
  ap('sarcinaSalveaza', { mai: [{ text: 'Depune răspunsul la obiecțiunile expertului', limita: lucratoare(4), dosarId: m.id }, { text: 'Pregătește concluziile scrise', limita: aziISO(), dosarId: pa.id }, { text: 'Cere clientei extrasul de carte funciară', limita: lucratoare(-3), clientId: ma.id }, { text: 'Trimite factura pentru luna trecută', clientId: tr.id }] });
  ap('termenSalveaza', { tip: 'limita', fel: 'prescriptie', titlu: 'Prescripție, factură neplătită', data: lucratoare(10), clientId: tr.id });

  /* Verificarea „de azi”, cu noutăți. */
  portal.dosare = acum;
  verifica();

  return {
    linkuri: foaie.getUrl(),
    api: api,
    mailuri: function () { return FALS.mailuri; },
    porneste: function () { setTimeout(function () { stergeDeclansatoare('verificareCeruta'); verifica(); }, 900); },
    /* La fiecare apăsare, portalul inventat arată altceva. */
    schimba: function () {
      pas++;
      var g = function (n, i) { return portal.dosare.filter(function (x) { return x.numar === n && (!i || x.inst === i); })[0]; };
      if (pas === 1) { g('3051/999/2026').sedinte[1].ora = '09:15'; g('5120/999/2026').sedinte.push({ data: lucratoare(24), ora: '09:00', complet: 'C 5' }); }
      else if (pas === 2) portal.dosare.push({ numar: '9950/999/2026', inst: 'TribunalulBUCURESTI', data: aziISO(), sectie: 'Secția a III-a Civilă', stadiu: 'Fond', obiect: 'acțiune în constatare', parti: [['PĂUN FICTIV ANDREI', 'Pârât'], ['RECUPERĂRI ÎNCHIPUITE SRL', 'Reclamant']], sedinte: [{ data: lucratoare(33), ora: '10:00', complet: 'C 8' }] });
      else { var x = g('9101/999/2026').sedinte[2]; x.data = lucratoare(6 + pas * 3); x.ora = '1' + pas % 10 + ':00'; }
    }
  };
})();
