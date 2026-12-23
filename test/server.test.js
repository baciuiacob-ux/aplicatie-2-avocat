import test from 'node:test';
import assert from 'node:assert/strict';
import { aplicatie } from './ajutor.js';

const P = (o) => ({ data: '2026-01-10', inst: 'TribunalulBUCURESTI', sectie: 'Secția a III-a', stadiu: 'Fond', obiect: 'pretenții', parti: [['POPA ȘTEFAN', 'Reclamant'], ['ALFA SRL', 'Pârât']], sedinte: [], cai: [], ...o });
const S = (data, o) => ({ data, ora: '09:00', complet: 'C5', ...o });
const client = (a, nume, x) => a.api('clientSalveaza', { nume, ...x }).r;
const dosar = (a, numar, clienti) => a.api('dosarAdauga', { numar, clienti }).r.id;
const eq = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);

test('zile: Paște, sărbători și termene', () => {
  const { c } = aplicatie();
  eq([2024, 2025, 2026, 2027, 2028].map(c.pasteOrtodox), ['2024-05-05', '2025-04-20', '2026-04-12', '2027-05-02', '2028-04-16']);
  assert.equal(c.motivNelucrator('2026-04-10'), 'Vinerea Mare');
  assert.equal(c.motivNelucrator('2026-06-01'), 'Rusaliile');
  assert.equal(c.motivNelucrator('2026-12-23'), '');
  // 30 de zile libere de la 1 martie 2027: 1 aprilie (joi)
  eq(c.calculTermen('2027-03-01', 30, 'zile'), { data: '2027-04-01', brut: '2027-04-01', prelungit: '' });
  // se împlinește vineri, 25 decembrie: trece peste Crăciun și weekend, până luni, 28
  eq(c.calculTermen('2026-11-24', 30, 'zile'), { data: '2026-12-28', brut: '2026-12-25', prelungit: 'Crăciunul' });
  assert.equal(c.calculTermen('2027-01-31', 1, 'luni').brut, '2027-02-28');
  assert.equal(c.calculTermen('2026-12-15', 2, 'saptamani').data, '2026-12-29');
  assert.equal(c.calculTermen('2026-12-15', 10, 'pline').data, '2026-12-25');
  assert.throws(() => c.calculTermen('2026-02-30', 5, 'zile'));
  assert.throws(() => c.calculTermen('2026-02-20', 0, 'zile'));
});

test('calea de atac se citește din textul soluției', () => {
  const { c } = aplicatie();
  const g = (s) => { const r = c.gasesteCaleAtac(s); return r && [r.fel, r.durata, r.unitate, r.dela].join(' '); };
  assert.equal(g('Admite acţiunea. Cu drept de apel în termen de 30 de zile de la comunicare.'), 'apel 30 zile comunicare');
  assert.equal(g('Cu apel în 30 zile de la comunicare. Cererea de apel se depune la Tribunalul Bucureşti.'), 'apel 30 zile comunicare');
  assert.equal(g('Cu recurs în termen de 15 zile de la comunicare, ce se va depune la CAB.'), 'recurs 15 zile comunicare');
  assert.equal(g('Cu drept de contestație în 3 zile de la pronunțare.'), 'contestatie 3 zile pronuntare');
  assert.equal(g('Cu drept de apel în termen de 10 (zece) zile de la data comunicării.'), 'apel 10 zile comunicare');
  assert.equal(g('Respinge apelul ca nefondat. Cu recurs în 30 de zile de la comunicare.'), 'recurs 30 zile comunicare');
  assert.equal(g('Definitivă.'), null);
  assert.equal(g('Amână cauza la 30 zile.'), null);
});

test('nume, numere și instanțe', () => {
  const { c } = aplicatie();
  assert.ok(c.numeSePotriveste('Popa Ștefan', 'POPA ŞTEFAN'));
  assert.ok(c.numeSePotriveste('Ștefan Popa', 'POPA ŞTEFAN - MARIN'));
  assert.ok(!c.numeSePotriveste('Popa Ștefan', 'POPARDĂ ŞTEFAN'));
  assert.ok(c.numeSePotriveste('Alfa Construct SRL', 'S.C. ALFA CONSTRUCT S.R.L.'));
  assert.ok(!c.numeSePotriveste('Ion Ion', 'ION VASILE'));
  assert.equal(c.normNumar(' 123 / 3 / 2024 /A1 '), '123/3/2024/a1');
  for (const n of ['1/3/2024', '1/3/2024*', '1/3/2024/a1', '77/3/2022/a3', '1/3/2024/a1.2', '12/3/2024**']) assert.ok(c.esteNumar(n), n);
  for (const n of ['1/2024', 'abc', '1/3/24', '']) assert.ok(!c.esteNumar(n), n);
  assert.equal(Object.keys(c.INSTANTE).length, 247);
  assert.equal(c.codInstanta('Tribunalul Bucureşti'), 'TribunalulBUCURESTI');
  assert.equal(c.codInstanta('Judecătoria Sectorului 4 București'), 'JudecatoriaSECTORUL4BUCURESTI');
  assert.equal(c.codInstanta('Judecătoria Sector 1'), 'JudecatoriaSECTORUL1BUCURESTI');
  assert.equal(c.codInstanta('CURTEA DE APEL BUCUREŞTI'), 'CurteadeApelBUCURESTI');
  assert.equal(c.codInstanta('Înalta Curte de Casație și Justiție - SECȚIA I'), 'ICCJ');
  for (const i of c.NETRECUTE) assert.ok(c.INSTANTE[i], i);
});

test('XML: caractere interzise, răspuns gol, răspuns tăiat, eroare SOAP', () => {
  const a = aplicatie({ dosare: [P({ numar: '1/3/2026', obiect: 'a & b <c>' })] }), { c } = a;
  const bun = a.portal('<numarDosar>1/3/2026</numarDosar>').text;
  assert.equal(c.citesteDosare(bun)[0].obiect, 'a & b <c>');
  assert.equal(c.citesteDosare(bun.replace('a &amp; b', 'a&#x0;b'))[0].obiect, 'a b <c>');
  assert.equal(c.citesteDosare(a.portal('<numarDosar>9/3/2026</numarDosar>').text).length, 0);
  assert.throws(() => c.citesteDosare(bun.slice(0, 700)), /incomplet/);
  assert.throws(() => c.citesteDosare('<html><body>x</body></html>'), /neașteptat/);
  assert.throws(() => c.citesteDosare('<s:Envelope><s:Body><s:Fault><faultstring>rău</faultstring></s:Fault></s:Body></s:Envelope>'), /rău/);
});

test('verificare: prima citire nu anunță, apoi fiecare schimbare vine pe e-mail o singură dată', () => {
  const d = P({ numar: '100/3/2026', sedinte: [S('2027-01-14')] });
  const a = aplicatie({ dosare: [d] });
  const cl = client(a, 'Popa Ștefan'), id = dosar(a, '100/3/2026', [cl]);
  a.verifica();
  assert.equal(a.G.mailuri.length, 0);
  assert.equal(a.stare().modificari.length, 0);

  a.la('2026-12-23T13:05:00+02:00'); a.verifica();
  assert.equal(a.G.mailuri.length, 0);

  const idS = a.stare().dosare[0].etape[0].sedinte[0].id;
  a.api('notaSalveaza', { dosarId: id, sedintaId: idS, text: 'secretul meu' });
  d.sedinte[0] = S('2027-02-11', { ora: '10:30' });
  d.stadiu = 'Rejudecare';
  a.la('2026-12-23T19:05:00+02:00'); a.verifica();
  assert.equal(a.G.mailuri.length, 1);
  const m = a.G.mailuri[0];
  assert.match(m.htmlBody, /Termen mutat/);
  assert.match(m.htmlBody, /14 ianuarie 2027, ora 09:00/);
  assert.match(m.htmlBody, /11 februarie 2027, ora 10:30/);
  assert.match(m.htmlBody, /Stadiu schimbat/);
  assert.doesNotMatch(m.htmlBody + m.body, /secretul/);
  assert.equal(a.stare().dosare[0].etape[0].sedinte[0].id, idS, 'nota rămâne legată de termenul mutat');

  a.la('2026-12-24T07:05:00+02:00'); a.verifica();
  assert.equal(a.G.mailuri.length, 1);
});

test('soluție nouă: e-mail, document și propunere de termen de apel', () => {
  const d = P({ numar: '100/3/2026', sedinte: [S('2026-12-22')] });
  const a = aplicatie({ dosare: [d] });
  dosar(a, '100/3/2026', [client(a, 'Popa Ștefan')]);
  Object.assign(d.sedinte[0], { solutie: 'Admite cererea', sumar: 'Cu drept de apel în 30 de zile de la comunicare.', document: 'Hotarare', nrDocument: '12/2026' });
  a.verifica();
  assert.match(a.G.mailuri[0].htmlBody, /Soluție nouă/);
  let t = a.stare().termene;
  assert.equal(t.length, 1);
  assert.equal(t[0].stare, 'propus'); assert.equal(t[0].data, ''); assert.equal(t[0].durata, 30);
  assert.throws(() => a.api('termenSalveaza', { id: t[0].id, stare: 'activ' }), /Alege data/);
  a.api('termenSalveaza', { id: t[0].id, stare: 'activ', comunicat: '2027-01-04', data: a.api('calculeaza', { start: '2027-01-04', durata: 30, regula: 'zile' }).data });
  a.verifica();
  t = a.stare().termene;
  assert.equal(t.length, 1, 'nu se propune de două ori');
  const cal = Object.values(Object.values(a.G.calendare)[0].ev);
  assert.ok(cal.some((e) => /Termen de apel/.test(e.titlu) && e.zi));
});

test('termen dispărut, răspuns gol și portal căzut nu șterg nimic', () => {
  const d = P({ numar: '100/3/2026', sedinte: [S('2026-11-05', { solutie: 'Amână cauza' }), S('2027-01-14')] });
  const a = aplicatie({ dosare: [d] });
  dosar(a, '100/3/2026', [client(a, 'Popa Ștefan')]);
  a.verifica();
  const toate = d.sedinte.slice();
  d.sedinte = [toate[0]];
  a.verifica();
  assert.match(a.G.mailuri[0].htmlBody, /dispărut/);
  let s = a.stare().dosare[0].etape[0].sedinte;
  assert.equal(s.length, 2); assert.equal(s[1].disparut, true);
  assert.ok(Object.values(Object.values(a.G.calendare)[0].ev).some((e) => /^DE VERIFICAT/.test(e.titlu)));
  a.verifica();
  assert.equal(a.G.mailuri.length, 1, 'dispariția se anunță o dată');
  d.sedinte = toate;
  a.verifica();
  assert.match(a.G.mailuri[0].htmlBody, /reapărut/);

  a.portal.dosare = [];
  a.verifica();
  assert.equal(a.stare().dosare[0].etape[0].sedinte.length, 2);
  a.portal.cazut = true;
  a.verifica();
  const st = a.stare();
  assert.equal(st.dosare[0].etape[0].sedinte.length, 2);
  assert.equal(st.jurnal[0].ok, false);
});

test('portal căzut: se oprește repede și avertizează după două zile, o dată pe zi', () => {
  const a = aplicatie({ dosare: Array.from({ length: 30 }, (_, i) => P({ numar: i + 1 + '/3/2026' })) });
  for (let i = 1; i <= 30; i++) dosar(a, i + '/3/2026', []);
  a.verifica();
  a.portal.cazut = true; a.G.cereri.length = 0;
  a.la('2026-12-24T07:05:00+02:00'); a.verifica();
  assert.equal(a.G.cereri.length, 25, '5 dosare × 5 încercări');
  assert.equal(a.G.mailuri.filter((m) => /două zile/.test(m.subject)).length, 0);
  a.la('2026-12-25T13:05:00+02:00'); a.verifica(); a.verifica();
  assert.equal(a.G.mailuri.filter((m) => /două zile/.test(m.subject)).length, 1);
});

test('dosare noi după nume: confirmare, respingere, fără anunț repetat, omonime parțiale filtrate', () => {
  const a = aplicatie({ dosare: [P({ numar: '1/3/2020' })] });
  const cl = client(a, 'Popa Ștefan');
  a.verifica();
  let st = a.stare();
  assert.equal(st.candidati.length, 1);
  assert.equal(a.G.mailuri.length, 1); assert.match(a.G.mailuri[0].subject, /Prima citire/);
  a.api('candidatNu', { ids: [st.candidati[0].id] });
  a.portal.dosare.push(P({ numar: '2/94/2026', inst: 'JudecatoriaBUFTEA', sedinte: [S('2027-03-01')] }), P({ numar: '3/3/2026', parti: [['POPARDĂ ȘTEFANIA', 'Reclamant']] }));
  a.verifica();
  st = a.stare();
  const as = st.candidati.filter((k) => k.stare === 'asteapta');
  assert.equal(as.length, 1); assert.equal(as[0].numar, '2/94/2026');
  assert.match(a.G.mailuri[0].subject, /1 dosar nou de confirmat/);
  a.verifica();
  assert.equal(a.G.mailuri.length, 2);
  a.api('candidatDa', { ids: [as[0].id] });
  a.verifica();
  st = a.stare();
  assert.equal(st.dosare.length, 1); assert.equal(st.dosare[0].clienti[0], cl); assert.equal(st.dosare[0].etape.length, 1);
  assert.equal(a.G.mailuri.length, 2, 'prima citire a dosarului confirmat nu trimite e-mail');
});

test('același număr la fond și apel: două etape, anunț la apariția apelului', () => {
  const a = aplicatie({ dosare: [P({ numar: '5/3/2026' })] });
  dosar(a, '5/3/2026', [client(a, 'Popa Ștefan')]);
  a.portal.dosare.push(P({ numar: '5/3/2026', inst: 'CurteadeApelBUCURESTI', data: '2026-12-20', stadiu: 'Apel', sedinte: [S('2027-02-02')] }), P({ numar: '5/3/2026/a1' }));
  a.verifica();
  const d = a.stare().dosare[0];
  assert.deepEqual(d.etape.map((e) => e.inst), ['TribunalulBUCURESTI', 'CurteadeApelBUCURESTI']);
  assert.match(a.G.mailuri[0].htmlBody, /Dosarul a ajuns la Curtea de Apel București/);
});

test('dacă e-mailul nu pleacă, noutățile vin la verificarea următoare', () => {
  const d = P({ numar: '100/3/2026' }), a = aplicatie({ dosare: [d] });
  dosar(a, '100/3/2026', [client(a, 'Popa Ștefan')]);
  d.sedinte = [S('2027-01-14')];
  a.G.mailStricat = true; a.verifica();
  assert.match(a.stare().stare.pasiGresiti[0], /e-mailul cu noutăți/);
  assert.equal(Object.values(Object.values(a.G.calendare)[0].ev).length, 1, 'calendarul se face oricum');
  a.G.mailStricat = false; a.verifica();
  assert.equal(a.G.mailuri.length, 1); assert.match(a.G.mailuri[0].htmlBody, /Termen nou/);
});

test('suprapuneri: anunț cu 7 zile înainte, o dată, și din nou dacă apare încă un termen', () => {
  const ds = [1, 2, 3].map((i) => P({ numar: i + '/3/2026', sedinte: i < 3 ? [S('2027-01-14', { ora: '0' + (8 + i) + ':00' })] : [] }));
  const a = aplicatie({ dosare: ds });
  ds.forEach((d) => dosar(a, d.numar, []));
  a.verifica();
  assert.equal(a.G.mailuri.length, 0);
  a.la('2027-01-07T07:05:00+02:00'); a.verifica(); a.verifica();
  assert.equal(a.G.mailuri.length, 1); assert.match(a.G.mailuri[0].subject, /2 termene în aceeași zi: joi, 14 ianuarie/);
  ds[2].sedinte = [S('2027-01-14', { ora: '12:00' })];
  a.verifica();
  assert.equal(a.G.mailuri.filter((m) => /3 termene în aceeași zi/.test(m.subject)).length, 1);
});

test('raportul de luni: o singură dată, doar lunea, cu neverificatele și fără mișcare', () => {
  const a = aplicatie({ dosare: [P({ numar: '1/3/2026', sedinte: [S('2027-01-04')] }), P({ numar: '2/3/2025', data: '2025-02-01', sedinte: [S('2025-03-03')] })] });
  const cl = client(a, 'Popa <b>Ștefan');
  dosar(a, '1/3/2026', [cl]); dosar(a, '2/3/2025', [cl]);
  a.api('dosarAdauga', { numar: '7/212/2026', clienti: [cl], inst: 'JudecatoriaCONSTANTA' });
  a.verifica();
  assert.equal(a.G.mailuri.length, 0);
  a.la('2026-12-28T07:05:00+02:00'); a.verifica(); a.la('2026-12-28T13:05:00+02:00'); a.verifica();
  assert.equal(a.G.mailuri.length, 1);
  const h = a.G.mailuri[0].htmlBody;
  assert.match(h, /Fără mișcare de 6 luni/); assert.match(h, /Neverificate automat/); assert.match(h, /Judecătoria Constanța/);
  assert.match(h, /Popa &lt;b&gt;Ștefan/); assert.doesNotMatch(h, /<b>Ștefan/);
});

test('mandat încheiat: nu se mai citește, iese din calendar, iar datele se șterg după 1095 de zile', () => {
  const a = aplicatie({ dosare: [P({ numar: '1/3/2026', sedinte: [S('2027-01-14')] })] });
  const cl = client(a, 'Popa Ștefan'), id = dosar(a, '1/3/2026', [cl]);
  a.api('notaSalveaza', { dosarId: id, text: 'notă' });
  a.verifica();
  assert.equal(Object.keys(Object.values(a.G.calendare)[0].ev).length, 1);
  const r = a.api('dosareStare', { ids: [id], stare: 'incheiat' });
  assert.deepEqual(r.r.clientiFaraDosare, [cl]);
  a.G.cereri.length = 0; a.verifica();
  assert.equal(a.G.cereri.filter((x) => /1\/3\/2026/.test(x)).length, 0);
  assert.equal(Object.keys(Object.values(a.G.calendare)[0].ev).length, 0);
  a.la('2029-11-27T07:05:00+02:00'); a.verifica();
  assert.equal(a.stare().dosare[0].etape.length, 1); assert.equal(a.stare().sterse.length, 1);
  a.la('2029-12-24T07:05:00+02:00'); a.verifica();
  const st = a.stare();
  assert.equal(st.dosare[0].etape.length, 0); assert.equal(st.note.length, 1);
});

test('rezultatele care nu privesc clienții rămân doar ca număr după 30 de zile', () => {
  const a = aplicatie({ dosare: [P({ numar: '1/3/2020' })] });
  client(a, 'Popa Ștefan'); a.verifica();
  a.api('candidatNu', { ids: [a.stare().candidati[0].id] });
  a.la('2027-01-25T07:05:00+02:00'); a.verifica();
  const k = a.stare().candidati;
  assert.equal(k.length, 1); assert.equal(k[0].parti, undefined); assert.equal(k[0].stare, 'respins');
});

test('calendar: mutare, ore de iarnă și de vară, mementouri', () => {
  const d = P({ numar: '1/3/2026', sedinte: [S('2027-01-14')] }), a = aplicatie({ dosare: [d] });
  dosar(a, '1/3/2026', [client(a, 'Popa Ștefan')]); a.verifica();
  const ev = () => Object.values(Object.values(a.G.calendare)[0].ev);
  assert.equal(ev()[0].start.toISOString(), '2027-01-14T07:00:00.000Z');
  assert.deepEqual([...ev()[0].mem], [14, 7, 3, 1].map((x) => x * 1440));
  d.sedinte = [S('2027-06-10')]; a.verifica();
  assert.equal(ev().length, 1); assert.equal(ev()[0].start.toISOString(), '2027-06-10T06:00:00.000Z');
});

test('200 de dosare: verificarea se împarte în rulări de sub 6 minute și citește tot', () => {
  const ds = Array.from({ length: 200 }, (_, i) => P({ numar: i + 1 + '/3/2026', parti: [['CLIENT NR' + (i % 67), 'Reclamant']], sedinte: [S('2027-02-' + String(1 + i % 28).padStart(2, '0'))] }));
  const a = aplicatie({ dosare: ds });
  a.c.aplicaImport(ds.map((d) => ({ numar: d.numar, clienti: [d.parti[0][0]] })), 'proba');
  const n = a.verifica(), st = a.stare();
  assert.ok(n >= 1);
  assert.equal(st.dosare.filter((d) => d.etape.length).length, 200);
  assert.equal(st.jurnal[0].dosare, 200); assert.equal(st.jurnal[0].nume, 67); assert.equal(st.candidati.length, 0);
  assert.equal(Object.keys(Object.values(a.G.calendare)[0].ev).length, 200);
  assert.equal(a.G.mailuri.length, 1); assert.match(a.G.mailuri[0].htmlBody, /200 de dosare au fost citite/);
});

test('import: cele trei liste, dubluri, clienți propuși, anulare', () => {
  const a = aplicatie();
  const tabele = [
    { nume: 'Clienți', randuri: [['Este client?', 'Nume', 'Câte dosare', 'Numerele dosarelor', 'De ce'], ['', 'Un grup', '', '', ''], ['DA', 'BETA SRL', 2, '1/3/2026, 1/3/2026/a1', ''], ['DA?', 'GAMA SRL', 1, '2/3/2026', ''], ['', 'POPA ION', 1, '1/3/2026', '']] },
    { nume: 'Insolvențe', randuri: [['Clientul meu (scrie numele)', 'Numărul dosarului', 'Instanța', 'Câte părți apar'], ['', '9/87/2023', 'Tribunalul Teleorman', 88]] },
    { nume: 'DEN', randuri: [['Nr.', 'Instanța', 'Număr dosar', 'An', 'Complet', 'Partea 1 (calitate: nume)', 'Celelalte părți (calitate: nume)', 'Total', 'Observații'],
      [1, 'Tribunalul București', '1/3/2026', 2026, 'C1', 'reclamant: BETA S.R.L.', 'pârât: POPA ION; X SA', 3, ''],
      [2, 'Curtea de Apel București', '1/3/2026', 2026, 'C1', 'apelant: BETA S.R.L.', '', 1, ''],
      [3, 'Judecătoria Buftea', '5/94/2025', 2025, '', 'reclamant: SC BETA SRL', 'pârât: ALTUL', 2, ''],
      [4, 'Tribunalul Marte', 'x', 2025, '', '', '', 0, '']] }
  ];
  const p = a.api('importAnalizeaza', { tabele });
  assert.equal(p.total, 5);
  const d = Object.fromEntries(p.dosare.map((x) => [x.numar, x]));
  assert.deepEqual(d['1/3/2026'].clienti, ['BETA SRL']); assert.deepEqual(d['1/3/2026'].instante, ['TribunalulBUCURESTI', 'CurteadeApelBUCURESTI']);
  assert.deepEqual(d['2/3/2026'].clienti, []); assert.equal(d['5/94/2025'].propus, 'BETA SRL');
  assert.equal(d['1/3/2026'].parti.find((x) => x.nume === 'POPA ION').calitate, 'Pârât');
  assert.equal(p.probleme.length, 1);
  assert.equal(a.stare().dosare.length, 0, 'analiza nu salvează nimic');
  const r = a.api('importAplica', { dosare: p.dosare, titlu: 'primul' });
  assert.deepEqual([r.r.dosare, r.r.clienti], [5, 1]);
  assert.equal(a.api('importAplica', { dosare: p.dosare, titlu: 'din nou' }).r.dosare, 0);
  const id = a.stare().dosare.find((x) => x.numar === '2/3/2026').id;
  a.api('notaSalveaza', { dosarId: id, text: 'lucrat' });
  assert.equal(a.api('importAnuleaza', { id: r.r.id }).r.pastrate, 1);
  assert.deepEqual(a.stare().dosare.map((x) => x.numar), ['2/3/2026']);
});

test('baza de date: înregistrări foarte lungi, ștergeri, erori fără scriere parțială, lacăt ocupat', () => {
  const a = aplicatie(), { c } = a, lunga = '=1+1 „ghilimele” ' + 'ș'.repeat(120000);
  c.cuLacat(() => { for (let i = 0; i < 1200; i++) c.Depozit.pune('note', { id: 'n' + i, text: i === 5 ? lunga : 'nota ' + i }); });
  c.Depozit.reset();
  assert.equal(c.Depozit.toate('note').length, 1200); assert.equal(c.Depozit.ia('note', 'n5').text, lunga);
  c.cuLacat(() => { c.Depozit.pune('note', { id: 'n5', text: 'scurt' }); c.Depozit.sterge('note', 'n0'); c.Depozit.sterge('note', 'n1199'); c.Depozit.sterge('note', 'n600'); });
  c.Depozit.reset();
  assert.equal(c.Depozit.toate('note').length, 1197); assert.equal(c.Depozit.ia('note', 'n5').text, 'scurt'); assert.equal(c.Depozit.ia('note', 'n601').text, 'nota 601');
  assert.throws(() => c.cuLacat(() => { c.Depozit.pune('note', { id: 'zz', text: '' }); throw new Error('stop'); }), /stop/);
  assert.equal(c.Depozit.ia('note', 'zz'), null);
  a.G.lacatStrain = true;
  assert.throws(() => a.api('clientSalveaza', { nume: 'Ana Pop' }), /Încearcă din nou/);
});

test('copie de siguranță și restaurare', () => {
  const a = aplicatie({ dosare: [P({ numar: '1/3/2026' })] });
  client(a, 'Popa Ștefan'); a.verifica();
  assert.deepEqual([...a.api('copii')], ['2026-12-23']);
  const c2 = client(a, 'Greșit Adăugat');
  a.api('restaureaza', { ziua: '2026-12-23' });
  assert.deepEqual(a.stare().clienti.map((x) => x.nume), ['Popa Ștefan']);
  assert.ok(c2);
  a.api('copieAcum'); a.api('copieAcum');
  a.la('2027-02-10T07:05:00+02:00'); a.verifica();
  assert.deepEqual([...a.api('copii')], ['2027-02-10']);
  assert.match(a.api('exportFoaie').url, /^https:/);
});

test('date greșite sunt refuzate cu mesaj clar', () => {
  const a = aplicatie(), n = (m, p, r) => assert.throws(() => a.api(m, p), r);
  n('clientSalveaza', { nume: ' ' }, /Scrie numele/);
  client(a, 'Popa Ștefan'); n('clientSalveaza', { nume: 'POPA STEFAN' }, /Există deja/);
  n('dosarAdauga', { numar: '12/2026' }, /trebuie să arate/);
  n('termenSalveaza', { titlu: 'x', data: '2026-13-01' }, /Data nu/);
  n('termenSalveaza', { titlu: 'x', data: '2026-12-30', ora: '25:00' }, /Ora nu/);
  n('setariSalveaza', { ore: [3] }, /între 6 și 21/);
  n('setariSalveaza', { email: 'a@b.ro,c@d.ro' }, /corectă/);
  n('constructor', {}, /necunoscută/);
  n('importAnalizeaza', { linkuri: ['http://x'] }, /nu este un link/);
});

test('instalarea pune trei ore și se poate repeta', () => {
  const a = aplicatie({ dosare: [P({ numar: '1/3/2024' })] });
  a.c.instaleaza(); a.c.instaleaza();
  eq(a.G.declansatoare.map((t) => t.ora), [7, 13, 19]);
  assert.match(a.G.jurnal.at(-1), /răspunde/);
  a.api('setariSalveaza', { ore: [8, 20] });
  eq(a.G.declansatoare.map((t) => t.ora), [8, 20]);
});

test('clienți trecuți doi pe un rând sau cu numele vechi: se caută fiecare nume', () => {
  const { c } = aplicatie();
  eq(c.desparteNume('POPA ANA și POPA ION'), ['POPA ANA', 'POPA ION']);
  eq(c.desparteNume('ALFA CITY & CLUB SRL (fosta ALFA CITY)'), ['ALFA CITY & CLUB SRL', 'ALFA CITY']);
  eq(c.desparteNume('POPA (fosta DINU) ANA'), ['POPA ANA', 'DINU ANA']);
  eq(c.desparteNume('POPA ANA (fostă DINU)'), ['POPA ANA', 'DINU ANA']);
  eq(c.desparteNume('CONSTRUCȚII ȘI INSTALAȚII SRL'), ['CONSTRUCȚII ȘI INSTALAȚII SRL']);
  eq(c.desparteNume('ALFA SRL și BETA SRL'), ['ALFA SRL', 'BETA SRL']);
  // nesigur: al doilea ar putea fi doar un prenume, deci nu se ghicește
  eq(c.desparteNume('POPA ANA, MARIA IOANA și ION'), ['POPA ANA, MARIA IOANA și ION']);
  assert.equal(c.numeNesigur({ nume: 'POPA ANA, MARIA IOANA și ION' }), true);
  assert.equal(c.numeNesigur({ nume: 'POPA ANA și POPA ION' }), false);

  const a = aplicatie();
  client(a, 'POPA ANA și POPA ION');
  a.portal.dosare.push(P({ numar: '5/3/2026', parti: [['POPA ION', 'Pârât']] }));
  a.verifica();
  assert.equal(a.stare().candidati.length, 1);
});

test('nume foarte frecvente: portalul dă eroare, căutarea se face pe fiecare instanță, o dată pe zi', () => {
  const a = aplicatie({ dosare: [P({ numar: '5/3/2026', parti: [['POPA MARIA', 'Pârât']] }), P({ numar: '6/94/2026', inst: 'JudecatoriaBUFTEA', parti: [['POPA MARIA', 'Pârât']] })] });
  a.portal.frecvente = ['Popa Maria'];
  const id = client(a, 'Popa Maria');
  assert.match(a.api('clientCauta', { id }).r.atentie, /foarte frecvent/);
  a.verifica();
  let st = a.stare();
  assert.equal(st.candidati.length, 2);
  assert.ok(st.candidati.every((k) => k.initial));
  assert.equal(st.jurnal[0].erori, 0);
  assert.equal(a.G.mailuri.length, 1);
  const n = a.G.cereri.length;
  a.la('2026-12-23T13:05:00+02:00'); a.verifica();
  assert.equal(a.G.cereri.length, n);
  // a doua zi: un dosar nou se anunță ca noutate
  a.portal.dosare.push(P({ numar: '7/93/2026', inst: 'TribunalulILFOV', parti: [['POPA MARIA', 'Pârât']] }));
  a.la('2026-12-24T07:05:00+02:00'); a.verifica();
  st = a.stare();
  assert.equal(st.candidati.length, 3);
  assert.match(a.G.mailuri[0].subject, /1 dosar nou de confirmat/);
});

test('părți: domiciliul ales se desparte de nume, calitatea dublă se scurtează', () => {
  const { c } = aplicatie();
  const p = (n, q = '') => { const r = c.parteCurata(n, q); return [r.nume, r.ales || '', r.calitate]; };
  eq(p('ALFA SRL CU SEDIUL ALES LA CABINET AVOCAT POPA', 'Reclamant Reclamant'), ['ALFA SRL', 'CU SEDIUL ALES LA CABINET AVOCAT POPA', 'Reclamant']);
  eq(p('BETA S.R.L. LA AV. POPA ION', 'Petent Reclamant'), ['BETA S.R.L.', 'LA AV. POPA ION', 'Petent Reclamant']);
  eq(p('POPA ANA DOM ALES LA DINU'), ['POPA ANA', 'DOM ALES LA DINU', '']);
  eq(p('GAMA SRL ( FOSTA DELTA SRL)'), ['GAMA SRL ( FOSTA DELTA SRL)', '', '']);
  eq(p('LA CABANA SRL'), ['LA CABANA SRL', '', '']);
  eq(p('CASA DE PENSII A MUNICIPIULUI'), ['CASA DE PENSII A MUNICIPIULUI', '', '']);
});
