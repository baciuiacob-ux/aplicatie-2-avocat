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
