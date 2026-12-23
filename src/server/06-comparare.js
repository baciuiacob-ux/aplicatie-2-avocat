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
