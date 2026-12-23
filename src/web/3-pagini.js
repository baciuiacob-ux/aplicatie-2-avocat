/* Paginile. Fiecare întoarce HTML; acțiunile sunt în 4-actiuni.js, legate prin data-a. */

var ruta = { p: 'azi' }, filtre = {}, alese = {};
var MENIU = [['azi', 'Azi'], ['confirmat', 'De confirmat'], ['clienti', 'Clienți'], ['dosare', 'Dosare'], ['termene', 'Termene'], ['sarcini', 'Sarcini'], ['import', 'Import'], ['setari', 'Setări']];

function numarMeniu(p) {
  if (p === 'confirmat') return deConfirmat().length + clientiPropusi().length;
  if (p === 'azi') return noutati().length;
  if (p === 'sarcini') return S.sarcini.filter(function (s) { return !s.gata && s.limita && s.limita <= S.azi; }).length;
  return 0;
}
function radacina(p) { return { client: 'clienti', dosar: 'dosare' }[p] || p; }

function cadru(corp) {
  var act = radacina(ruta.p), v = S.rulare && !S.rulare.gata;
  function buton(x, jos) {
    var n = numarMeniu(x[0]);
    return h`<button data-a="mergi" data-p="${x[0]}" ${brut(act === x[0] ? 'aria-current="page"' : '')}>${ic(x[0])}<span>${jos || x[1]}</span>${n ? h`<b>${n}</b>` : ''}</button>`;
  }
  var maiN = numarMeniu('confirmat');
  return h`${DEMO ? h`<div class="demo">Demonstrație cu persoane și dosare inventate. <button data-a="demoVerifica">Simulează o verificare a portalului</button></div>` : ''}
  <div class="app"><nav class="lat" aria-label="Meniu"><div class="marca">${SIGLA}Dosare</div>${MENIU.map(function (x) { return buton(x); })}
    <div class="stareV"><strong>${v ? 'Se verifică portalul' : 'Portal verificat'}</strong><span id="mers">${v ? S.rulare.loc + ' din ' + S.rulare.total : laMoment(S.stare.ultimaReusita)}</span></div></nav>
  <div><div class="sus"><div class="cauta">${ic('cauta')}<input id="cauta" type="search" placeholder="Caută client, număr, notă" aria-label="Caută" autocomplete="off"><div id="gasite"></div></div>
    <button class="b p" data-a="adauga" aria-label="Adaugă">${ic('plus')}<span>Adaugă</span></button></div><main id="pag">${corp}</main></div></div>
  <nav class="jos" aria-label="Meniu">${buton(['azi'], 'Azi')}${buton(['dosare'], 'Dosare')}${buton(['termene'], 'Termene')}${buton(['sarcini'], 'Sarcini')}
    <button data-a="maiMult" ${brut(['azi', 'dosare', 'termene', 'sarcini'].indexOf(act) < 0 ? 'aria-current="page"' : '')}>${ic('mai')}<span>Mai mult</span>${maiN ? h`<b>${maiN}</b>` : ''}</button></nav>`;
}

/* ---------- Azi ---------- */
function pagAzi() {
  var c = constatare(), z = peZile(termene(S.azi, plusZile(S.azi, 13))), zile = [];
  for (var i = 0; i < 14; i++) zile.push(plusZile(S.azi, i));
  var nou = noutati(), lim = termene(plusZile(S.azi, -30), plusZile(S.azi, 30), function (t) { return t.fel === 'limita'; }), prop = propuneri();
  var sar = sarciniD().filter(function (s) { return s.limita && s.limita <= plusZile(S.azi, 7); }), conf = deConfirmat().length, pro = clientiPropusi().length;
  var st = S.stare, vechi = S.dosare.length && (!st.ultimaReusita || zileIntre(st.ultimaReusita.slice(0, 10), S.azi) >= 2), er = S.rulare && S.rulare.gata && S.rulare.erori.length;
  return h`<section class="erou"><div class="rasfat"><div class="spus"><h1>${c.t}</h1><p>${c.s}</p></div>${urmeaza()}</div>
    <div class="condica" role="list">${zile.map(function (d) {
      var l = z[d] || [], x = dinISO(d), nel = motivNelucrator(d), arata = l.slice(0, 3);
      return h`<button role="listitem" class="zi ${d === S.azi ? 'azi' : eSuprapus(l) ? 'supra' : nel && !l.length ? 'liber' : ''}" data-a="ziua" data-d="${d}" aria-label="${dataLunga(d)}: ${l.length ? plural(l.length, 'termen', 'termene') : 'nimic'}">
        <header>${d === S.azi ? 'azi' : ZILE[x.getUTCDay()].slice(0, 3)}<b>${x.getUTCDate()}</b></header>
        ${arata.map(function (t) { return h`<span class="pas ${t.fel === 'limita' ? 'lim' : ''}"><b>${t.fel === 'limita' ? 'Limită' : t.ora || 'fără oră'}</b><span>${t.d ? clientScurt(t.d) : t.titlu}</span></span>`; })}
        ${l.length > 3 ? h`<span class="rest">și încă ${l.length - 3}</span>` : ''}${nel && !l.length && ZILE.indexOf(nel) < 0 ? h`<span class="rest">${nel}</span>` : ''}</button>`;
    })}</div></section>
  <div class="pag">${vechi || (st.pasiGresiti || []).length ? h`<div class="avert ros" style="margin-top:20px"><div><b>${vechi ? 'Portalul nu a fost verificat de cel puțin două zile.' : 'Ultima verificare nu s-a încheiat complet.'}</b> ${vechi ? 'Datele pot fi vechi; uită-te direct pe portal la dosarele cu termen apropiat.' : st.pasiGresiti.join('; ')}</div><button class="b" data-a="verificaAcum">Verifică acum</button></div>` : ''}
  ${!S.dosare.length ? inceput() : h`<div class="doi"><section><div class="titlu"><h2>Ce s-a schimbat${nou.length ? ' (' + nou.length + ')' : ''}</h2>${nou.length > 1 ? h`<button class="b l" data-a="vazutTot">Le-am văzut pe toate</button>` : ''}</div>
    <div class="foaie">${nou.length ? nou.slice(0, 40).map(function (m) { return randNoutate(m, true); }) : h`<div class="gol"><b>Nicio noutate</b><span>Ultima verificare a portalului: ${laMoment(st.ultimaReusita)}. Dacă apare ceva, primești și un e-mail.</span></div>`}</div></section>
  <section>${conf + pro ? h`<button class="avert" style="width:100%" data-a="mergi" data-p="confirmat"><span><b>${plural(conf + pro, 'dosar așteaptă', 'dosare așteaptă')} răspunsul tău</b><br>${[conf && plural(conf, 'găsit', 'găsite') + ' după numele clienților', pro && pro + ' cu client propus'].filter(Boolean).join(', ')}</span></button>` : ''}
    <div class="titlu"><h2>De făcut</h2></div><div class="foaie">
    ${prop.map(function (t) { var d = dosarul(t.dosarId); return h`<div class="rind"><div><span class="et gal">${t.data ? 'De confirmat' : 'Când s-a comunicat?'}</span><div class="tare" style="margin-top:4px">${t.titlu}</div><div class="sec mic">${d ? h`${clientScurt(d)}, ${d.numar}` : ''}</div></div><button class="b s g" data-a="limita" data-id="${t.id}">Completează</button></div>`; })}
    ${lim.map(randLimita)}${sar.map(randSarcina)}
    ${!prop.length && !lim.length && !sar.length ? h`<div class="gol"><b>Nimic urgent</b><span>Aici apar termenele de apel și sarcinile din următoarele zile.</span></div>` : ''}</div>
    ${er ? h`<p class="mic sec" style="margin-top:14px">La ultima verificare, ${plural(S.rulare.erori.length, 'cerere nu a reușit', 'cereri nu au reușit')}. Se reiau la următoarea. <button class="b l s" data-a="mergi" data-p="setari">Vezi jurnalul</button></p>` : ''}</section></div>`}</div>`;
}
/* Ședința următoare, cu ce trebuie știut înainte de plecarea la instanță. */
function urmeaza() {
  var t = prezente(termene(S.azi)).filter(function (x) { return x.fel !== 'limita'; })[0];
  if (!t) return '';
  var n = zileIntre(S.azi, t.data), d = t.d;
  return h`<aside class="urmeaza" aria-label="Ședința următoare"><div class="cand">${mare(n < 2 ? candva(t.data) + ', ' + ziScurt(t.data) : ziScurt(t.data) + ', ' + candva(t.data))}</div>
    <div class="ora">${t.ora || 'fără oră'}</div><div class="cine">${d ? clientScurt(d) : t.titlu}</div>
    <div class="unde">${[t.inst ? instN(t.inst) : t.loc, t.complet && 'completul ' + t.complet].filter(Boolean).join(', ')}</div>${d ? h`<div class="unde">${d.numar}</div>
    <div class="sir"><button class="b p" data-a="fisa" data-id="${d.id}">Fișa de ședință</button><button class="b" data-a="dosar" data-id="${d.id}">Deschide dosarul</button></div>` : ''}</aside>`;
}
function inceput() {
  return h`<div class="doi"><div class="foaie"><h2>Adu dosarele pe care le ai</h2><p style="margin:8px 0 16px">Din foi Google sau dintr-un tabel lipit. Vezi ce intră înainte să se salveze ceva.</p><button class="b p" data-a="mergi" data-p="import">Deschide importul</button></div>
  <div class="foaie" style="margin-top:0"><h2>Sau începe cu un client</h2><p style="margin:8px 0 16px">Aplicația îi caută singură dosarele pe portal.</p><button class="b" data-a="clientNou">Adaugă un client</button></div></div>`;
}
function clientScurt(d) { var c = clientiiD(d)[0]; return c ? c.nume + (d.clienti.length > 1 ? ' +' + (d.clienti.length - 1) : '') : (partiD(d)[0] || {}).nume || d.numar; }
function randNoutate(m, cuDosar) {
  var d = dosarul(m.dosarId), sol = m.fel === 'solutie';
  return h`<div class="rind" style="align-items:start"><div>${cuDosar && d ? h`<button class="leg" data-a="dosar" data-id="${d.id}">${clientScurt(d)}</button> <span class="sec mic">${d.numar}, ${scurteazaInst(m.inst)}</span>` : h`<span class="sec mic">${laMoment(m.la)}${m.inst ? ', ' + instN(m.inst) : ''}</span>`}
    <div class="vn"><span>${m.titlu}</span>${m.vechi ? h`<del>${m.vechi}</del>` : ''}${m.nou ? h`<ins class="${sol ? 'sol' : ''}">${m.nou}</ins>` : ''}</div></div>
    ${m.vazut ? '' : h`<button class="b s" data-a="vazut" data-id="${m.id}">Am văzut</button>`}</div>`;
}
function randLimita(t) {
  var trecut = t.data < S.azi, n = zileIntre(S.azi, t.data);
  return h`<div class="rind"><div><div class="tare">${t.titlu}</div><div class="sec mic">${t.d ? h`<button class="leg" data-a="dosar" data-id="${t.d.id}">${clientScurt(t.d)}</button>, ${t.d.numar}` : t.c ? t.c.nume : ''}</div>
    <div class="${n <= 3 ? 'rosu tare' : ''}">${dataLunga(t.data)}, ${trecut ? 'depășit ' + candva(t.data) : candva(t.data)}</div></div><div class="sir"><button class="b s" data-a="limita" data-id="${t.t.id}">Deschide</button></div></div>`;
}
function randSarcina(s) {
  var d = dosarul(s.dosarId), c = clientul(s.clientId), t = !s.gata && s.limita && s.limita < S.azi;
  return h`<div class="rind"><label class="bif"><input type="checkbox" data-a="bifeaza" data-id="${s.id}" ${brut(s.gata ? 'checked' : '')}><span><span class="tare">${s.text}</span><br><span class="mic ${t ? 'rosu tare' : 'sec'}">${[s.limita && mare(candva(s.limita)) + ', ' + ziScurt(s.limita), d ? clientScurt(d) + ', ' + d.numar : c && c.nume].filter(Boolean).join(' · ')}</span></span></label>
    <button class="b l s" data-a="sarcina" data-id="${s.id}">Schimbă</button></div>`;
}

/* ---------- De confirmat ---------- */
function pagConfirmat() {
  var f = filtre.conf || (filtre.conf = { c: '', an: '' }), toate = deConfirmat(), pro = clientiPropusi();
  var l = toate.filter(function (k) { return (!f.c || k.clientId === f.c) && (!f.an || (k.numar.match(/\/(\d{4})/) || [])[1] < f.an); }).sort(function (a, b) { return (b.urmator || '') < (a.urmator || '') ? -1 : (b.urmator || '') > (a.urmator || '') ? 1 : (b.data || '') < (a.data || '') ? -1 : 1; });
  var cl = {}; toate.forEach(function (k) { cl[k.clientId] = (cl[k.clientId] || 0) + 1; });
  var ales = l.filter(function (k) { return alese[k.id]; }).length, resp = S.candidati.filter(function (k) { return k.stare === 'respins'; });
  return h`<div class="pag"><div class="cap"><h1>De confirmat</h1></div>
  ${pro.length ? h`<section class="sectiune"><div class="titlu"><h2>Client propus la import (${pro.length})</h2><button class="b s" data-a="propusiDa">Toate propunerile sunt corecte</button></div><div class="foaie">${pro.map(function (d) {
    return h`<div class="rind"><div><button class="leg" data-a="dosar" data-id="${d.id}">${d.numar}</button> <span class="sec mic">${instN(instD(d))}</span><div class="sec">${titluParti(d)}</div><div>Clientul este <b>${clientul(d.propus).nume}</b>?</div></div>
    <div class="sir"><button class="b s p" data-a="propusDa" data-id="${d.id}">Da</button><button class="b s" data-a="propusNu" data-id="${d.id}">Nu</button></div></div>`; })}</div></section>` : ''}
  <section class="sectiune"><div class="titlu"><h2>Dosare noi găsite pe portal (${toate.length})</h2></div>
  ${toate.length ? h`<p class="sec" style="margin-bottom:14px;max-width:70ch">Portalul nu arată CNP sau CUI, deci numai tu poți spune dacă este clientul tău sau alt om cu același nume.</p>
  <div class="filtre"><select id="fc" data-f="conf.c" aria-label="Client"><option value="">Toți clienții</option>${Object.keys(cl).map(function (id) { return h`<option value="${id}" ${brut(f.c === id ? 'selected' : '')}>${(clientul(id) || {}).nume} (${cl[id]})</option>`; })}</select>
    <select id="fa" data-f="conf.an" aria-label="Vechime"><option value="">Orice an</option>${[2, 5, 10].map(function (n) { var a = +S.azi.slice(0, 4) - n; return h`<option value="${a}" ${brut(String(a) === f.an ? 'selected' : '')}>Înregistrate înainte de ${a}</option>`; })}</select>
    <button class="b" data-a="alegeTot" data-ids="${l.map(function (k) { return k.id; }).join(' ')}">${ales === l.length && l.length ? 'Nu mai alege niciunul' : 'Alege tot ce se vede (' + l.length + ')'}</button>
    ${ales ? h`<button class="b p" data-a="candDaMulti">Ale clientului (${ales})</button><button class="b r" data-a="candNuMulti">Alți oameni (${ales})</button>` : ''}</div>
  <div class="foaie">${l.slice(0, 150).map(function (k) {
    var c = clientul(k.clientId) || {}, acelasi = (k.parti || []).filter(function (p) { return numeSePotriveste(k.cautat || c.nume || '', p.nume); });
    return h`<div class="rind" style="align-items:start"><div style="display:flex;gap:14px"><input class="bx" style="margin-top:3px" type="checkbox" aria-label="Alege ${k.numar}" data-a="alege" data-id="${k.id}" ${brut(alese[k.id] ? 'checked' : '')}><div><span class="nr">${k.numar}</span> <span class="sec">${instN(k.inst)}${k.stadiu ? ', ' + k.stadiu : ''}</span>
      <div>Găsit după <b>${c.nume}</b>${acelasi.length ? h`, apare ca <b>${acelasi[0].nume}</b>${acelasi[0].calitate ? ' (' + acelasi[0].calitate.toLowerCase() + ')' : ''}` : ''}</div>
      ${k.redus ? h`<div class="sec mic">Detaliile s-au șters după 30 de zile. Dosarul se poate vedea pe portal.</div>` : h`<div class="sec mic">${mare(k.obiect || 'fără obiect')}. ${(k.parti || []).filter(function (p) { return acelasi.indexOf(p) < 0; }).slice(0, 4).map(function (p) { return p.nume; }).join('; ')}${k.nrParti > 5 ? ' și alții' : ''}</div>`}
      ${k.urmator ? h`<span class="et alb">Termen ${dataScurta(k.urmator)}</span>` : ''} ${S.netrecute.indexOf(k.inst) < 0 ? h`<span class="et gal">Instanță neverificată automat</span>` : ''}</div></div>
      <div class="sir"><button class="b s p" data-a="candDa" data-id="${k.id}">Este al clientului</button><button class="b s" data-a="candNu" data-id="${k.id}">Alt om</button></div></div>`; })}
    ${l.length > 150 ? h`<p class="sec" style="padding-top:14px">Se văd primele 150 din ${l.length}. Restrânge lista cu filtrele.</p>` : ''}</div>`
  : h`<div class="foaie"><div class="gol"><b>Nimic de confirmat</b><span>Când apare pe portal un dosar pe numele unui client, îl vezi aici și primești un e-mail.</span></div></div>`}</section>
  ${resp.length ? h`<details style="margin-top:22px"><summary class="tare" style="cursor:pointer;min-height:44px">Respinse (${resp.length})</summary><div class="foaie">${resp.slice(0, 100).map(function (k) { return h`<div class="rind"><span>${k.numar} <span class="sec">${instN(k.inst)}, ${(clientul(k.clientId) || {}).nume}</span></span><button class="b l s" data-a="candInapoi" data-id="${k.id}">Pune înapoi</button></div>`; })}</div></details>` : ''}</div>`;
}

/* ---------- Clienți ---------- */
function pagClienti() {
  var f = filtre.cl || (filtre.cl = { q: '', s: 'activ' }), q = normText(f.q);
  var l = S.clienti.filter(function (c) { return (f.s === 'toti' || !!c.activ === (f.s === 'activ')) && (!q || normText([c.nume].concat(c.variante || []).join(' ')).indexOf(q) >= 0); })
    .map(function (c) { var d = S.dosare.filter(function (x) { return activ(x) && x.clienti.indexOf(c.id) >= 0; }), u = d.map(urmatorul).filter(Boolean).sort(function (a, b) { return a.data < b.data ? -1 : 1; })[0]; return { c: c, n: d.length, u: u }; })
    .sort(function (a, b) { return a.c.nume.localeCompare(b.c.nume, 'ro'); });
  return h`<div class="pag"><div class="cap"><h1>Clienți</h1><button class="b" data-a="clientNou">${ic('plus')}Client nou</button></div>
  <div class="filtre"><input id="cq" type="search" data-f="cl.q" value="${f.q}" placeholder="Caută după nume" aria-label="Caută client"><div class="seg">${[['activ', 'Activi'], ['incheiat', 'Încheiați'], ['toti', 'Toți']].map(function (x) { return h`<button data-a="filtru" data-f="cl.s" data-v="${x[0]}" aria-pressed="${String(f.s === x[0])}">${x[1]}</button>`; })}</div></div>
  ${l.length ? h`<div class="tabel"><table><thead><tr><th>Client</th><th style="width:24%">Dosare în curs</th><th style="width:30%">Termen următor</th></tr></thead><tbody>${l.map(function (x) {
    return h`<tr data-a="client" data-id="${x.c.id}" tabindex="0"><td class="tare">${x.c.nume}</td><td>${plural(x.n, 'dosar', 'dosare')}</td><td>${x.u ? h`${ziScurt(x.u.data)}${x.u.ora ? ', ' + x.u.ora : ''}` : h`<span class="sec">fără termen</span>`}</td></tr>`; })}</tbody></table></div>`
  : h`<div class="foaie"><div class="gol"><b>${S.clienti.length ? 'Niciun client pentru acest filtru' : 'Încă nu ai clienți'}</b></div></div>`}</div>`;
}
function pagClient() {
  var c = clientul(ruta.id);
  if (!c) return lipsa();
  var ale = S.dosare.filter(function (d) { return d.clienti.indexOf(c.id) >= 0; }), ids = {}; ale.forEach(function (d) { ids[d.id] = 1; });
  var note = S.note.filter(function (n) { return n.clientId === c.id || ids[n.dosarId]; }), sar = S.sarcini.filter(function (s) { return s.clientId === c.id || ids[s.dosarId]; });
  var conf = deConfirmat().filter(function (k) { return k.clientId === c.id; }).length, on = { RON: [0, 0], EUR: [0, 0] };
  ale.forEach(function (d) { if (d.onorariu) { on[d.onorariu.moneda][0] += d.onorariu.suma; d.onorariu.plati.forEach(function (p) { on[d.onorariu.moneda][1] += p.suma; }); } });
  var rest = Object.keys(on).filter(function (m) { return on[m][0] || on[m][1]; });
  return h`<div class="pag">${inapoi('clienti', 'Clienți')}<div class="cap"><div><h1>${c.nume}</h1><p class="sec" style="margin-top:6px">${[c.tip === 'pj' ? 'Persoană juridică' : 'Persoană fizică', !c.activ && 'colaborare încheiată'].filter(Boolean).join(', ')}</p></div>
    <div class="sir"><button class="b" data-a="notaNoua" data-c="${c.id}">Notă</button><button class="b" data-a="clientCauta" data-id="${c.id}">Caută dosare pe portal</button><button class="b" data-a="clientEdit" data-id="${c.id}">Modifică</button></div></div>
  ${conf ? h`<div class="avert"><div><b>${plural(conf, 'dosar găsit', 'dosare găsite')}</b> pe acest nume așteaptă confirmarea ta.</div><button class="b g" data-a="confClient" data-id="${c.id}">Vezi</button></div>` : ''}
  <div class="doi" style="padding-top:0"><div><div class="titlu"><h2>Dosare (${ale.length})</h2><button class="b l" data-a="dosarNou" data-c="${c.id}">Adaugă dosar</button></div><div class="foaie">${ale.length ? ale.sort(function (a, b) { return (activ(b) - activ(a)) || (((urmatorul(a) || {}).data || '9') < ((urmatorul(b) || {}).data || '9') ? -1 : 1); }).map(randDosar) : h`<div class="gol"><b>Niciun dosar</b></div>`}</div>
    <div class="titlu" style="margin-top:24px"><h2>Note (${note.length})</h2></div>${listaNote(note, true)}</div>
  <div><div class="titlu"><h2>Date</h2></div><div class="foaie"><dl class="date">${[['Telefon', c.tel ? h`<a href="tel:${c.tel.replace(/[^\d+]/g, '')}">${c.tel}</a>` : ''], ['E-mail', c.email ? h`<a href="mailto:${c.email}">${c.email}</a>` : ''], ['Nume căutate', h`${numeDeCautat(c).join('; ')}${numeNesigur(c) ? h`<br><span class="et gal">pare că sunt mai mulți oameni; scrie-i pe rânduri la „Alte nume”</span>` : ''}${c.cauta === false ? h`<br><span class="et gal">căutarea este oprită</span>` : ''}`], ['Observații', c.obs]].map(function (x) { return h`<dt>${x[0]}</dt><dd>${pune(x[1]) ? x[1] : h`<span class="sec">necompletat</span>`}</dd>`; })}</dl></div>
    ${rest.length ? h`<div class="foaie"><h3>Onorarii</h3>${rest.map(function (m) { return h`<p class="suma" style="margin-top:6px">${bani(on[m][0] - on[m][1], m)}</p><p class="sec">de încasat din ${bani(on[m][0], m)} conveniți</p>`; })}</div>` : ''}
    <div class="titlu" style="margin-top:24px"><h2>Sarcini</h2><button class="b l" data-a="sarcinaNoua" data-c="${c.id}">Adaugă</button></div><div class="foaie">${sar.length ? sar.sort(function (a, b) { return (a.gata - b.gata) || ((a.limita || '9') < (b.limita || '9') ? -1 : 1); }).map(randSarcina) : h`<p class="sec">Nicio sarcină.</p>`}</div></div></div></div>`;
}
function inapoi(p, t) { return h`<button class="b l" style="margin-left:-10px" data-a="mergi" data-p="${p}">${ic('inapoi')}${t}</button>`; }
function lipsa() { return h`<div class="pag"><div class="foaie"><div class="gol"><b>Nu mai există</b><button class="b" data-a="mergi" data-p="azi">Înapoi la Azi</button></div></div></div>`; }
function randDosar(d) {
  var u = urmatorul(d);
  return h`<button class="rind" data-a="dosar" data-id="${d.id}"><span><span class="tare">${d.numar}</span> <span class="sec">${scurteazaInst(instD(d))}</span><br><span class="sec mic">${mare(obiectD(d) || titluParti(d) || 'fără obiect')}</span> ${etichete(d)}</span><span>${!activ(d) ? '' : u ? h`<b>${ziScurt(u.data)}</b>` : h`<span class="sec">fără termen</span>`}</span></button>`;
}
function etichete(d) {
  return h`${!activ(d) ? h`<span class="et">Mandat încheiat</span>` : h`${nevD(d) ? h`<span class="et gal">Neverificat automat</span>` : ''} ${d.urmarit === false ? h`<span class="et">Urmărire oprită</span>` : ''} ${statD(d) ? h`<span class="et ros">Fără mișcare</span>` : ''} ${(S.citiri[d.id] || {}).gol && !d.etape.length && !nevD(d) ? h`<span class="et ros">Negăsit pe portal</span>` : ''}`}`;
}
function listaNote(l, cuDosar) {
  if (!l.length) return h`<div class="foaie"><p class="sec">Nicio notă încă.</p></div>`;
  return h`<div class="foaie">${l.slice().sort(function (a, b) { return a.creat < b.creat ? 1 : -1; }).map(function (n) { return nota(n, cuDosar); })}</div>`;
}
function sedintaDin(id) { var r = null; S.dosare.some(function (d) { return (d.etape || []).some(function (e) { return e.sedinte.some(function (s) { if (s.id === id) r = s; return r; }); }); }); return r; }
function nota(n, cuDosar) {
  var d = dosarul(n.dosarId), s = n.sedintaId && cuDosar !== 'termen' ? sedintaDin(n.sedintaId) || gaseste('termene', n.sedintaId) : null;
  return h`<div class="nota">${n.text}<footer><span>${laMoment(n.creat)}${n.modificat ? ', modificată' : ''}${s ? ', la termenul din ' + dataScurta(s.data) : ''}</span>${cuDosar === true && d ? h`<button data-a="dosar" data-id="${d.id}">${d.numar}</button>` : ''}<button data-a="nota" data-id="${n.id}">Modifică</button></footer></div>`;
}

/* ---------- Dosare ---------- */
function pagDosare() {
  var f = filtre.ds || (filtre.ds = { q: '', c: '', i: '', st: '', s: 'activ' }), q = normText(f.q), inst = {}, stad = {};
  S.dosare.forEach(function (d) { if (instD(d)) inst[instD(d)] = 1; if (stadiuD(d)) stad[stadiuD(d)] = 1; });
  var l = S.dosare.filter(function (d) {
    if (f.s === 'incheiat' ? activ(d) : f.s !== 'toate' && !activ(d)) return false;
    if ((f.s === 'fara' && d.clienti.length) || (f.s === 'nev' && !nevD(d)) || (f.s === 'stat' && !statD(d))) return false;
    if ((f.c && d.clienti.indexOf(f.c) < 0) || (f.i && instD(d) !== f.i) || (f.st && stadiuD(d) !== f.st)) return false;
    return !q || normText([d.numar, numeC(d), obiectD(d)].concat(partiD(d).map(function (p) { return p.nume; })).join(' ')).indexOf(q) >= 0;
  }).map(function (d) { return { d: d, u: urmatorul(d) }; }).sort(function (a, b) { var x = (a.u || {}).data || '9', y = (b.u || {}).data || '9'; return x === y ? (a.d.numar < b.d.numar ? -1 : 1) : x < y ? -1 : 1; });
  var ales = l.filter(function (x) { return alese[x.d.id]; });
  function opt(o, v, nume, gol) { return h`<option value="">${gol}</option>${Object.keys(o).sort(function (a, b) { return nume(a).localeCompare(nume(b), 'ro'); }).map(function (k) { return h`<option value="${k}" ${brut(v === k ? 'selected' : '')}>${nume(k)}</option>`; })}`; }
  var cl = {}; S.dosare.forEach(function (d) { d.clienti.forEach(function (c) { cl[c] = 1; }); });
  var lim = filtre.dsLim || 100;
  return h`<div class="pag"><div class="cap"><h1>Dosare</h1><button class="b" data-a="dosarNou">${ic('plus')}Dosar nou</button></div>
  <div class="filtre"><input id="dq" type="search" data-f="ds.q" value="${f.q}" placeholder="Număr, parte, obiect" aria-label="Caută dosar">
    <select id="ds" data-f="ds.s" aria-label="Stare">${[['activ', 'În curs'], ['fara', 'Fără client'], ['nev', 'Neverificate automat'], ['stat', 'Fără mișcare'], ['incheiat', 'Mandat încheiat'], ['toate', 'Toate']].map(function (x) { return h`<option value="${x[0]}" ${brut(f.s === x[0] ? 'selected' : '')}>${x[1]}</option>`; })}</select>
    <select id="dc" data-f="ds.c" aria-label="Client">${opt(cl, f.c, function (k) { return (clientul(k) || {}).nume || ''; }, 'Orice client')}</select>
    <select id="di" data-f="ds.i" aria-label="Instanță">${opt(inst, f.i, instN, 'Orice instanță')}</select>
    <select id="dst" data-f="ds.st" aria-label="Stadiu">${opt(stad, f.st, String, 'Orice stadiu')}</select></div>
  <div class="titlu"><span class="sec">${plural(l.length, 'dosar', 'dosare')}</span>${ales.length ? h`<div class="sir"><b>${ales.length} alese</b><button class="b s" data-a="grupClient">Alege clientul</button><button class="b s" data-a="grupStare" data-v="${f.s === 'incheiat' ? 'activ' : 'incheiat'}">${f.s === 'incheiat' ? 'Redeschide' : 'Mandat încheiat'}</button></div>` : ''}</div>
  ${l.length ? h`<div class="tabel"><table><thead><tr><th class="ing"><input class="bx" type="checkbox" aria-label="Alege toate" data-a="alegeTot" data-ids="${l.map(function (x) { return x.d.id; }).join(' ')}" ${brut(ales.length === l.length ? 'checked' : '')}></th><th style="width:30%">Dosar</th><th>Client și obiect</th><th style="width:20%">Termen următor</th></tr></thead><tbody>${l.slice(0, lim).map(function (x) {
    var d = x.d, c = numeC(d);
    return h`<tr data-a="dosar" data-id="${d.id}" tabindex="0"><td class="ing"><input class="bx" type="checkbox" aria-label="Alege ${d.numar}" data-a="alege" data-id="${d.id}" ${brut(alese[d.id] ? 'checked' : '')}></td><td><span class="nr">${d.numar}</span><br><span class="sec mic">${instN(instD(d)) || 'instanță necunoscută'}${stadiuD(d) ? ', ' + stadiuD(d) : ''}</span></td>
      <td><span class="${c ? 'tare' : 'sec'}">${c || 'Fără client'}</span><br><span class="sec mic">${mare(obiectD(d) || titluParti(d))}</span> ${etichete(d)}</td><td>${x.u ? h`<b>${ziScurt(x.u.data)}</b><br><span class="sec mic">${[x.u.ora, candva(x.u.data)].filter(Boolean).join(', ')}</span>` : h`<span class="sec">fără termen</span>`}</td></tr>`; })}</tbody></table></div>
    ${l.length > lim ? h`<p style="text-align:center;margin-top:16px"><button class="b" data-a="maiMulte">Arată încă ${Math.min(100, l.length - lim)}</button></p>` : ''}`
  : h`<div class="foaie"><div class="gol"><b>${S.dosare.length ? 'Niciun dosar pentru aceste filtre' : 'Încă nu ai dosare'}</b>${S.dosare.length ? h`<button class="b" data-a="stergeFiltre">Șterge filtrele</button>` : ''}</div></div>`}</div>`;
}

var FILE = [['rezumat', 'Rezumat'], ['termene', 'Termene'], ['limite', 'Termene limită'], ['note', 'Note'], ['sarcini', 'Sarcini'], ['istoric', 'Istoric'], ['onorariu', 'Onorariu']];
function pagDosar() {
  var d = dosarul(ruta.id);
  if (!d) return lipsa();
  var fila = ruta.f || 'termene', e = etapaD(d), u = urmatorul(d), cit = S.citiri[d.id] || {}, mele = S.termene.filter(function (t) { return t.dosarId === d.id; });
  var nr = { note: S.note.filter(function (n) { return n.dosarId === d.id; }).length, sarcini: S.sarcini.filter(function (s) { return s.dosarId === d.id && !s.gata; }).length, limite: mele.filter(function (t) { return t.tip === 'limita' && (t.stare === 'activ' || t.stare === 'propus'); }).length, istoric: S.modificari.filter(function (m) { return m.dosarId === d.id; }).length };
  var prop = mele.filter(function (t) { return t.stare === 'propus'; });
  return h`<div class="pag">${inapoi('dosare', 'Dosare')}<div class="dcap"><div class="sir" style="justify-content:space-between"><h1>${d.numar}</h1><div class="sir"><button class="b" data-a="notaNoua" data-d="${d.id}">Notă</button>${u ? h`<button class="b" data-a="fisa" data-id="${d.id}">Fișa de ședință</button>` : ''}<button class="b" data-a="mesaj" data-id="${d.id}">Mesaj client</button><button class="b" data-a="dosarMeniu" data-id="${d.id}">Mai multe</button></div></div>
    <p class="parti">${titluParti(d)}</p><p>${clientiiD(d).length ? h`Client: ${clientiiD(d).map(function (c, i) { return h`${i ? ', ' : ''}<button class="leg" data-a="client" data-id="${c.id}">${c.nume}</button>`; })}` : h`<button class="b g s" data-a="dosarClient" data-id="${d.id}">Alege clientul</button>`} ${etichete(d)}</p>
    ${d.etape.length ? h`<ol class="drum">${d.etape.map(function (x) { var n = x.sedinte.filter(function (s) { return !s.disparut; }).length; return h`<li class="${x === e ? 'acum' : ''}"><b>${x.stadiu || 'Etapă'}</b><br>${instN(x.inst)}<br><span class="sec mic">din ${x.data ? dataScurta(x.data) : 'dată necunoscută'}, ${plural(n, 'termen', 'termene')}</span></li>`; })}</ol>` : ''}</div>
  ${nevD(d) && activ(d) ? h`<div class="avert"><div><b>Neverificat automat.</b> ${instN(instD(d))} ${instD(d) === 'ICCJ' ? 'nu apare pe portalul instanțelor.' : 'a trecut la portalul nou, iar cel vechi nu mai primește datele ei.'} Trece tu termenele și soluțiile.</div><button class="b" data-a="termenNou" data-d="${d.id}">Adaugă termen</button></div>` : ''}
  ${cit.eroare ? h`<div class="avert ros"><div>Ultima citire nu a reușit: ${cit.eroare} Se reia la următoarea verificare.</div></div>` : ''}
  ${prop.map(function (t) { return h`<div class="avert"><div><b>${t.titlu}: ${t.data ? 'propus pentru ' + dataScurta(t.data) : 'când ți s-a comunicat hotărârea?'}</b><br>${plural(t.durata, t.regula === 'luni' ? 'lună' : 'zi', t.regula === 'luni' ? 'luni' : 'zile')} de la ${t.dela === 'pronuntare' ? 'pronunțare' : 'comunicare'}, după textul soluției.</div><button class="b g" data-a="limita" data-id="${t.id}">Completează</button></div>`; })}
  <div class="file" role="tablist">${FILE.map(function (x) { return h`<button role="tab" aria-selected="${String(fila === x[0])}" data-a="fila" data-f="${x[0]}">${x[1]}${nr[x[0]] ? ' (' + nr[x[0]] + ')' : ''}</button>`; })}</div>
  ${{ rezumat: filaRezumat, termene: filaTermene, limite: filaLimite, note: function () { return h`<p style="margin-bottom:14px"><button class="b" data-a="notaNoua" data-d="${d.id}">Notă nouă</button></p>${listaNote(S.note.filter(function (n) { return n.dosarId === d.id; }))}`; }, sarcini: filaSarcini, istoric: filaIstoric, onorariu: filaOnorariu }[fila](d, e, mele, cit)}</div>`;
}
function filaRezumat(d, e, mele, cit) {
  var p = partiD(d), g = {}, ord = [];
  p.forEach(function (x) { var c = x.calitate || 'Parte'; if (!g[c]) { g[c] = []; ord.push(c); } g[c].push(x); });
  var leg = d.legate.map(dosarul).filter(Boolean);
  return h`<div class="doi" style="padding-top:0"><div class="foaie"><dl class="date">${[['Instanța', instN(instD(d))], ['Secția', e && e.sectie], ['Obiect', mare(obiectD(d))], ['Materie', e && e.categorie], ['Stadiu', stadiuD(d)], ['Număr vechi', e && e.numarVechi], ['Dosare legate', leg.length ? leg.map(function (x, i) { return h`${i ? ', ' : ''}<button class="leg" data-a="dosar" data-id="${x.id}">${x.numar}</button>`; }) : ''],
    ['Căi de atac', d.etape.some(function (x) { return x.cai.length; }) ? d.etape.map(function (x) { return x.cai.map(function (c) { return h`<div>${c.tip}, ${c.parte}${c.data ? ', ' + dataScurta(c.data) : ''}</div>`; }); }) : '']].filter(function (x) { return x[1]; }).map(function (x) { return h`<dt>${x[0]}</dt><dd>${x[1]}</dd>`; })}</dl>
    <p class="sec mic" style="margin-top:18px;border-top:1px solid var(--linie);padding-top:12px">${d.datePortalSterse ? 'Datele de pe portal au fost șterse la ' + dataScurta(d.datePortalSterse) + ', la termenul de păstrare.' : cit.la ? h`Sursa: portal.just.ro, citit ${laMoment(cit.la)}. Modificat pe portal: ${e && e.modificat ? dataScurta(e.modificat) : 'necunoscut'}.` : 'Date introduse de tine. Nu s-au citit încă de pe portal.'} Neconcordanțele se semnalează instanței.</p></div>
  <div class="foaie" style="margin-top:0"><h2 style="margin-bottom:10px">Părți (${p.length})</h2>${ord.length ? ord.map(function (c) { return h`<div style="margin-bottom:12px"><div class="sec mic">${c}</div>${g[c].slice(0, 30).map(function (n) { return h`<div>${n.nume}${n.ales ? h`<div class="sec mic">${n.ales.toLowerCase()}</div>` : ''}</div>`; })}${g[c].length > 30 ? h`<div class="sec">și încă ${g[c].length - 30}</div>` : ''}</div>`; }) : h`<p class="sec">Necunoscute încă.</p>`}</div></div>`;
}
function filaTermene(d, e, mele) {
  var l = [];
  d.etape.forEach(function (x) { x.sedinte.forEach(function (s) { l.push({ id: s.id, data: s.data, ora: s.ora, complet: s.complet, inst: x.inst, sol: solutia(s), doc: s.document ? numeDoc(s.document) + (s.nrDocument ? ' nr. ' + s.nrDocument : '') : '', disparut: s.disparut }); }); });
  mele.forEach(function (t) { if (t.tip === 'manual' && t.stare === 'activ') l.push({ id: t.id, data: t.data, ora: t.ora, complet: t.complet, inst: t.inst || t.loc, sol: '', titlu: t.titlu, manual: t }); });
  l.sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
  var multe = d.etape.length > 1;
  return h`<p style="margin-bottom:14px"><button class="b" data-a="termenNou" data-d="${d.id}">Adaugă un termen</button></p><div class="foaie">${l.length ? l.map(function (s) {
    var note = S.note.filter(function (n) { return n.sedintaId === s.id; });
    return h`<div class="ter ${s.data >= S.azi && !s.sol ? 'viitor' : ''}"><time datetime="${s.data}"><b>${dinISO(s.data).getUTCDate()} ${LUNI[dinISO(s.data).getUTCMonth()].slice(0, 3)}</b>${s.data.slice(0, 4)}${s.ora ? ', ' + s.ora : ''}${s.data >= S.azi ? h`<br><span class="sec mic">${candva(s.data)}</span>` : ''}</time>
      <div><span class="sec">${[s.titlu, multe || s.manual ? instN(s.inst) : '', s.complet && 'completul ' + s.complet].filter(Boolean).join(', ')}</span> ${s.disparut && s.data >= S.azi ? h`<span class="et ros">Nu mai apare pe portal, de verificat</span>` : ''}
      ${s.sol ? h`<p class="sol">${s.sol}</p>` : ''}${s.doc ? h`<p class="mic sec">${s.doc}</p>` : ''}${note.map(function (n) { return nota(n, 'termen'); })}
      <div class="sir" style="margin-top:6px;margin-left:-10px"><button class="b l s" data-a="notaNoua" data-d="${d.id}" data-s="${s.id}">Scrie ce s-a discutat</button>${s.manual ? h`<button class="b l s" data-a="termen" data-id="${s.id}">Modifică</button>` : ''}</div></div></div>`; })
  : h`<div class="gol"><b>Niciun termen</b><span>${d.citit ? 'Portalul nu arată termene la acest dosar.' : 'Dosarul nu a fost citit încă de pe portal.'}</span></div>`}</div>`;
}
var STARI = { propus: 'de completat', activ: 'activ', depus: 'depus', renuntat: 'nu declar' };
function filaLimite(d, e, mele) {
  var l = mele.filter(function (t) { return t.tip === 'limita'; }).sort(function (a, b) { return (a.data || '0') < (b.data || '0') ? 1 : -1; });
  return h`<p style="margin-bottom:14px"><button class="b" data-a="limitaNoua" data-d="${d.id}">Termen limită nou</button></p><div class="foaie">${l.length ? l.map(function (t) {
    return h`<div class="rind"><div><b>${t.titlu}</b> <span class="et ${t.stare === 'activ' ? 'ros' : t.stare === 'propus' ? 'gal' : ''}">${STARI[t.stare]}</span><div>${t.data ? dataLunga(t.data) : 'Lipsește data comunicării'}</div>${t.comunicat ? h`<div class="sec mic">Comunicat la ${dataScurta(t.comunicat)}</div>` : ''}</div><button class="b s" data-a="limita" data-id="${t.id}">Deschide</button></div>`; })
  : h`<div class="gol"><b>Niciun termen limită</b><span>Când apare o soluție cu apel sau recurs, aplicația îți propune termenul aici.</span></div>`}</div>`;
}
function filaSarcini(d) {
  var l = S.sarcini.filter(function (s) { return s.dosarId === d.id; }).sort(function (a, b) { return (a.gata - b.gata) || ((a.limita || '9') < (b.limita || '9') ? -1 : 1); });
  return h`<p class="sir" style="margin-bottom:14px"><button class="b" data-a="sarcinaNoua" data-d="${d.id}">Sarcină nouă</button><button class="b" data-a="pasi" data-d="${d.id}">Adaugă o listă de pași</button></p><div class="foaie">${l.length ? l.map(randSarcina) : h`<p class="sec">Nicio sarcină.</p>`}</div>`;
}
function filaIstoric(d) {
  var l = S.modificari.filter(function (m) { return m.dosarId === d.id; }).sort(function (a, b) { return a.la < b.la ? 1 : -1; });
  return h`<div class="foaie">${l.length ? l.map(function (m) { return randNoutate(m); }) : h`<div class="gol"><b>Nicio schimbare de când este urmărit</b><span>Adăugat ${laMoment(d.creat)}.</span></div>`}</div>`;
}
function filaOnorariu(d) {
  var o = d.onorariu || { suma: 0, moneda: 'RON', plati: [] }, pl = o.plati.reduce(function (a, x) { return a + x.suma; }, 0);
  return h`<div class="foaie" style="max-width:620px">${o.suma || pl ? h`<p class="suma">${bani(o.suma - pl, o.moneda)}</p><p class="sec" style="margin-bottom:12px">de încasat, din ${bani(o.suma, o.moneda)}</p><div class="bara"><i style="width:${o.suma ? Math.min(100, pl / o.suma * 100) : 100}%"></i></div>
    <div style="margin-top:14px">${o.plati.map(function (p) { return h`<div class="rind"><span>${dataScurta(p.data)}</span><b>${bani(p.suma, o.moneda)}</b></div>`; })}</div>` : h`<p class="sec">Niciun onorariu trecut.</p>`}
    <p class="sir" style="margin-top:16px"><button class="b" data-a="onorariu" data-id="${d.id}">${o.suma ? 'Modifică' : 'Trece onorariul'}</button>${o.suma ? h`<button class="b" data-a="plata" data-id="${d.id}">Adaugă o plată</button>` : ''}</p></div>`;
}

/* ---------- Termene ---------- */
function pagTermene() {
  var f = filtre.te || (filtre.te = { v: tinut('vedere', window.innerWidth > 860 ? 'luna' : 'lista'), l: S.azi.slice(0, 7), t: '', c: '', i: '' });
  function trece(t) { return (!f.t || t.fel === f.t) && (!f.i || t.inst === f.i) && (!f.c || (t.d ? t.d.clienti.indexOf(f.c) >= 0 : t.c && t.c.id === f.c)); }
  var inst = {}, cl = {}; termene(plusZile(S.azi, -60)).forEach(function (t) { if (t.inst) inst[t.inst] = 1; if (t.d) t.d.clienti.forEach(function (c) { cl[c] = 1; }); });
  return h`<div class="pag"><div class="cap"><h1>Termene</h1><div class="sir"><div class="seg">${[['luna', 'Lună'], ['lista', 'Listă']].map(function (x) { return h`<button data-a="vedere" data-v="${x[0]}" aria-pressed="${String(f.v === x[0])}">${x[1]}</button>`; })}</div><button class="b" data-a="termenNou">${ic('plus')}Termen</button></div></div>
  <div class="filtre"><select id="tt" data-f="te.t" aria-label="Tip">${[['', 'Toate felurile'], ['sedinta', 'Ședințe'], ['limita', 'Termene limită'], ['manual', 'Adăugate de tine']].map(function (x) { return h`<option value="${x[0]}" ${brut(f.t === x[0] ? 'selected' : '')}>${x[1]}</option>`; })}</select>
    <select id="tc" data-f="te.c" aria-label="Client"><option value="">Orice client</option>${Object.keys(cl).map(clientul).filter(Boolean).sort(function (a, b) { return a.nume.localeCompare(b.nume, 'ro'); }).map(function (c) { return h`<option value="${c.id}" ${brut(f.c === c.id ? 'selected' : '')}>${c.nume}</option>`; })}</select>
    <select id="ti" data-f="te.i" aria-label="Instanță"><option value="">Orice instanță</option>${Object.keys(inst).sort().map(function (k) { return h`<option value="${k}" ${brut(f.i === k ? 'selected' : '')}>${instN(k)}</option>`; })}</select></div>
  ${f.v === 'luna' ? luna(f, trece) : listaTermene(termene(S.azi, null, trece))}</div>`;
}
function luna(f, trece) {
  var p = f.l.split('-').map(Number), prima = f.l + '-01', dela = plusZile(prima, -((ziuaSapt(prima) + 6) % 7)), z = peZile(termene(dela, plusZile(dela, 41), trece)), zile = [];
  for (var i = 0; i < 42; i++) zile.push(plusZile(dela, i));
  if (zile[35].slice(0, 7) !== f.l) zile = zile.slice(0, 35);
  return h`<div class="titlu"><h2>${mare(LUNI[p[1] - 1])} ${p[0]}</h2><div class="sir"><button class="b s" data-a="luna" data-n="-1" aria-label="Luna trecută">Înapoi</button><button class="b s" data-a="luna" data-n="0">Azi</button><button class="b s" data-a="luna" data-n="1" aria-label="Luna viitoare">Înainte</button></div></div>
  <div class="luna">${['lun', 'mar', 'mie', 'joi', 'vin', 'sâm', 'dum'].map(function (x) { return h`<div class="h">${x}</div>`; })}${zile.map(function (d) {
    var l = z[d] || [], n = motivNelucrator(d);
    return h`<div class="d ${d.slice(0, 7) !== f.l ? 'alta' : ''} ${d === S.azi ? 'azi' : ''} ${n ? 'nel' : ''} ${eSuprapus(l) ? 'supra' : ''}" data-a="ziua" data-d="${d}" title="${n && ZILE.indexOf(n) < 0 ? n : ''}"><b>${+d.slice(8)}</b>${l.slice(0, 4).map(function (t) { return h`<button class="ev ${t.fel}" data-a="ziua" data-d="${d}">${t.fel === 'limita' ? 'Limită' : t.ora} ${t.d ? clientScurt(t.d) : t.titlu}</button>`; })}${l.length > 4 ? h`<span class="mic sec">și încă ${l.length - 4}</span>` : ''}</div>`; })}</div>`;
}
function randTermen(t) {
  var fara = t.d && !t.d.clienti.length;
  return h`<button class="rind" data-a="${t.d ? 'dosar' : 'termen'}" data-id="${t.d ? t.d.id : t.t.id}" data-f="${t.fel === 'limita' ? 'limite' : 'termene'}"><span><span class="tare">${t.fel === 'limita' ? t.titlu : t.ora || 'Fără oră'}</span>  ${t.d ? h`<span class="tare">${clientScurt(t.d)}</span>${fara ? h` <span class="sec mic">(fără client ales)</span>` : ''}` : t.fel !== 'limita' ? t.titlu : ''}<br><span class="sec">${[t.d && t.fel === 'manual' && t.titlu, t.d && t.d.numar, instN(t.inst) || (t.t && t.t.loc), t.complet && 'completul ' + t.complet, t.c && t.c.nume].filter(Boolean).join(', ')}</span></span>
    <span>${t.fel === 'limita' ? h`<span class="et ros">Limită</span>` : t.disparut ? h`<span class="et ros">De verificat</span>` : t.gata ? h`<span class="et">Soluționat</span>` : ''}</span></button>`;
}
function listaTermene(l) {
  if (!l.length) return h`<div class="foaie"><div class="gol"><b>Niciun termen</b></div></div>`;
  var z = peZile(l);
  return h`<div class="foaie">${Object.keys(z).sort().map(function (d) { var s = eSuprapus(z[d]); return h`<div class="ziL ${s ? 'supra' : ''}"><div><b>${mare(ziScurt(d))}</b><br><span class="sec mic">${d.slice(0, 4) !== S.azi.slice(0, 4) ? d.slice(0, 4) + ', ' : ''}${candva(d)}</span>${s ? h`<br><span class="et gal">Suprapunere</span>` : ''}</div><div>${z[d].map(randTermen)}</div></div>`; })}</div>`;
}

/* ---------- Sarcini ---------- */
function pagSarcini() {
  var l = sarciniD(), sf = plusZile(S.azi, 7 - (ziuaSapt(S.azi) || 7)), g = S.sarcini.filter(function (s) { return s.gata; }).sort(function (a, b) { return a.gataLa < b.gataLa ? 1 : -1; });
  var gr = [['Depășite', l.filter(function (s) { return s.limita && s.limita < S.azi; })], ['Săptămâna aceasta', l.filter(function (s) { return s.limita >= S.azi && s.limita <= sf; })], ['Mai târziu', l.filter(function (s) { return s.limita > sf; })], ['Fără dată', l.filter(function (s) { return !s.limita; })]];
  return h`<div class="pag"><div class="cap"><h1>Sarcini</h1><button class="b" data-a="sarcinaNoua">${ic('plus')}Sarcină nouă</button></div>${l.length ? gr.filter(function (x) { return x[1].length; }).map(function (x) { return h`<section class="sectiune"><div class="titlu"><h2 class="${x[0] === 'Depășite' ? 'rosu' : ''}">${x[0]} (${x[1].length})</h2></div><div class="foaie">${x[1].map(randSarcina)}</div></section>`; }) : h`<div class="foaie"><div class="gol"><b>Nicio sarcină deschisă</b><span>Poți face una și din nota scrisă la un termen.</span></div></div>`}
  ${g.length ? h`<details style="margin-top:22px"><summary class="tare" style="cursor:pointer;min-height:44px">Terminate (${g.length})</summary><div class="foaie">${g.slice(0, 100).map(randSarcina)}</div></details>` : ''}</div>`;
}

/* ---------- Import ---------- */
var importul = null;
function pagImport() {
  var p = importul, hist = S.importuri.slice().reverse();
  if (p && p.plan) return previzualizare(p);
  return h`<div class="pag"><div class="cap"><h1>Import</h1></div><div class="doi" style="padding-top:0"><div class="foaie"><div class="f" id="fimp"><label class="c">Linkuri Google Sheets<textarea id="ilink" data-tine="ilink" placeholder="https://docs.google.com/spreadsheets/d/…">${tinut('ilink', (DEMO && DEMO.linkuri) || '')}</textarea><small>Câte unul pe rând. Pune-le pe toate odată, ca aplicația să potrivească clienții între liste.</small></label>
    <label class="c">Sau lipește un tabel din Excel<textarea id="itext" placeholder="Număr dosar, Instanța, Client, Obiect, Termen, Ora"></textarea><small>Copiază tabelul cu tot cu capul lui. Merge și o simplă listă de numere.</small></label>
    <p><button class="b p" data-a="analizeaza">Arată ce ar intra</button></p><p class="sec mic">Acum nu se salvează nimic.</p></div></div>
  <div><h2 style="margin-bottom:10px">Cum lucrează</h2><ul class="foaie" style="display:grid;gap:12px"><li>Același număr complet devine un singur dosar. „/a1” sau asteriscul arată alt dosar și rămân.</li><li>Dosarele care există deja se completează, nu se dublează.</li><li>Clientul este ales doar unde ai scris „DA”. În rest îl propun, iar tu confirmi.</li><li>După import, aplicația citește dosarele de pe portal și îți trimite un singur rezumat.</li></ul>
    ${hist.length ? h`<h2 style="margin:24px 0 10px">Importuri făcute</h2><div class="foaie">${hist.map(function (i) { return h`<div class="rind"><span>${laMoment(i.la)}<br><span class="sec mic">${plural(i.dosare.length, 'dosar', 'dosare')}, ${plural(i.clienti.length, 'client', 'clienți')}</span></span>${i.anulat ? h`<span class="sec">anulat</span>` : h`<button class="b s" data-a="anuleazaImport" data-id="${i.id}">Anulează importul</button>`}</div>`; })}</div>` : ''}</div></div></div>`;
}
function previzualizare(p) {
  var a = p.plan, v = p.v || 'toate', l = a.dosare.filter(function (o) { return v === 'toate' || (v === 'propus' && o.propus) || (v === 'fara' && !o.clienti.length && !o.propus) || (v === 'exista' && o.exista); });
  var n = a.dosare.filter(function (o) { return !p.scoase[o.numar]; }).length;
  return h`<div class="pag"><button class="b l" style="margin-left:-10px" data-a="importInapoi">${ic('inapoi')}Alte liste</button><div class="cap"><div><h1>${plural(a.total, 'dosar distinct', 'dosare distincte')}</h1><p class="sec" style="margin-top:8px">${a.cuClient} cu client ales, ${a.propuse} cu client propus, ${a.faraClient} fără client${a.total - a.noi ? ', ' + (a.total - a.noi) + ' există deja' : ''}.</p></div><button class="b p" data-a="aplicaImport">Importă ${plural(n, 'dosar', 'dosare')}</button></div>
  ${a.probleme.length ? h`<div class="avert"><div><b>De știut</b>${a.probleme.slice(0, 12).map(function (x) { return h`<br>${x}`; })}</div></div>` : ''}${a.asemanatoare.length ? h`<div class="avert"><div><b>Nume foarte apropiate, poate același client</b>${a.asemanatoare.map(function (x) { return h`<br>${x[0]} și ${x[1]}`; })}</div></div>` : ''}
  <p class="sec" style="margin-bottom:12px">${a.surse.map(function (s) { return s.nume + ': ' + plural(s.randuri, 'rând', 'rânduri'); }).join(' · ')}</p>
  <div class="seg" style="margin-bottom:14px;flex-wrap:wrap">${[['toate', 'Toate'], ['propus', 'Client propus'], ['fara', 'Fără client'], ['exista', 'Există deja']].map(function (x) { return h`<button data-a="impV" data-v="${x[0]}" aria-pressed="${String(v === x[0])}">${x[1]}</button>`; })}</div>
  <div class="tabel"><table><thead><tr><th class="ing"></th><th style="width:32%">Dosar</th><th>Client</th><th style="width:34%">Părți</th></tr></thead><tbody>${l.slice(0, 400).map(function (o) {
    return h`<tr data-a="impScoate" data-n="${o.numar}"><td class="ing"><input class="bx" type="checkbox" aria-label="Importă ${o.numar}" ${brut(p.scoase[o.numar] ? '' : 'checked')}></td><td><span class="nr">${o.numar}</span><br><span class="sec mic">${o.instante.map(instN).join(', ')}</span>${o.exista ? h` <span class="et">există</span>` : ''}</td><td>${o.clienti.length ? h`<b>${o.clienti.join(', ')}</b>` : o.propus ? h`${o.propus} <span class="et gal">propus</span>` : h`<span class="sec">fără client</span>`}</td><td class="sec mic">${o.parti.slice(0, 3).map(function (x) { return x.nume; }).join('; ')}${o.parti.length > 3 ? ' și încă ' + (o.parti.length - 3) : ''}</td></tr>`; })}</tbody></table></div></div>`;
}

/* ---------- Setări ---------- */
function pagSetari() {
  var s = S.setari, j = S.jurnal, v = S.rulare && !S.rulare.gata, az = j.filter(function (x) { return x.la.slice(0, 10) === S.azi; }).reduce(function (a, x) { return a + x.cereri; }, 0);
  return h`<div class="pag"><div class="cap"><h1>Setări</h1></div><div class="doi" style="padding-top:0"><div>
  <div class="foaie"><h2 style="margin-bottom:14px">Verificare și anunțuri</h2><div class="f" id="fset">
    <label class="c">Orele verificărilor<input name="ore" value="${s.ore.join(', ')}" inputmode="numeric"><small>Între una și patru ore, de la 6 la 21. Google pornește în jurul orei, nu la minut.</small></label>
    <label class="c">Adresa pentru e-mailuri<input name="email" type="email" value="${s.email}"></label>
    <div class="doua"><label class="c">Mementouri în calendar<input name="mementouri" value="${s.mementouri.join(', ')}"><small>Cu câte zile înainte</small></label><label class="c">Suprapuneri<input name="suprapunereZile" type="number" min="1" max="30" value="${s.suprapunereZile}"><small>Anunț cu atâtea zile înainte</small></label></div>
    <div class="doua"><label class="c">Fără mișcare după<input name="luniFaraMiscare" type="number" min="1" max="60" value="${s.luniFaraMiscare}"><small>luni fără termen și fără schimbări</small></label><label class="c">Numele tău<input name="numeAvocat" value="${s.numeAvocat}"><small>Pentru semnătura mesajelor către clienți</small></label></div>
    <label class="bif"><input type="checkbox" name="calendar" ${brut(s.calendar ? 'checked' : '')}>Scrie termenele în Google Calendar, în „Termene dosare”</label>
    <p><button class="b p" data-a="salveazaSetari">Salvează</button></p></div></div>
  <div class="foaie"><h2 style="margin-bottom:8px">Instanțe verificate automat</h2><p class="sec" style="margin-bottom:12px">Portalul vechi mai primește date doar de la aceste ${S.netrecute.length} instanțe. Când una trece la portalul nou, scoate-o din listă, iar dosarele ei apar „neverificat automat”.</p><button class="b" data-a="instante">Vezi lista</button></div>
  <div class="foaie"><h2 style="margin-bottom:8px">Cât se păstrează datele</h2><dl class="date"><dt>Date de pe portal</dt><dd>cel mult 1095 de zile de la ultima citire</dd><dt>Dosarele altora</dt><dd>30 de zile, apoi rămâne doar numărul</dd><dt>Jurnalul</dt><dd>90 de zile</dd><dt>Copii de siguranță</dt><dd>${s.zileCopii} de zile</dd><dt>Notele tale</dt><dd>până le ștergi tu</dd></dl></div></div>
  <div><div class="foaie"><h2 style="margin-bottom:12px">Acțiuni</h2><div class="sir"><button class="b p" data-a="verificaAcum" ${brut(v ? 'disabled' : '')}>${v ? 'Se verifică acum' : 'Verifică acum'}</button><button class="b" data-a="raport">Vezi raportul de luni</button><button class="b" data-a="calendarAcum">Actualizează calendarul</button><button class="b" data-a="exporta">Export pentru Excel</button><button class="b" data-a="copii">Copii de siguranță</button></div></div>
  <div class="foaie"><div class="titlu"><h2>Jurnalul verificărilor</h2><span class="sec mic">${plural(az, 'cerere', 'cereri')} azi</span></div>${j.length ? j.slice(0, 20).map(function (x) { return h`<div class="rind"><span><b>${mare(laMoment(x.la))}</b><br><span class="sec mic">${plural(x.dosare, 'dosar citit', 'dosare citite')}, ${plural(x.nume, 'nume căutat', 'nume căutate')}, ${plural(x.modificari, 'schimbare', 'schimbări')}${x.noi ? ', ' + plural(x.noi, 'dosar nou', 'dosare noi') : ''}${x.negasite ? ', ' + plural(x.negasite, 'negăsit', 'negăsite') : ''}</span>${x.mesaj ? h`<br><span class="mic rosu">${x.mesaj}</span>` : ''}</span><span class="${x.ok ? 'verde' : 'rosu'} tare">${x.ok ? (x.erori ? plural(x.erori, 'eroare', 'erori') : 'reușită') : 'nereușită'}</span></div>`; }) : h`<p class="sec">Nicio verificare încă.</p>`}</div>
  ${S.mailuri.length ? h`<div class="foaie"><h2 style="margin-bottom:6px">E-mailuri trimise</h2>${S.mailuri.slice(0, 10).map(function (m, i) { return h`<${brut(DEMO ? 'button' : 'div')} class="rind" ${brut(DEMO ? 'data-a="vezMail" data-i="' + i + '"' : '')}><span><span class="tare">${m.subiect}</span><br><span class="sec mic">${laMoment(m.la)}</span></span></${brut(DEMO ? 'button' : 'div')}>`; })}</div>` : ''}</div></div></div>`;
}
