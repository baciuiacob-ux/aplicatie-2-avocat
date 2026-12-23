/* Înlocuitori pentru serviciile Google, cu aceleași reguli care contează (foi cu dimensiuni fixe,
   celule de cel mult 50.000 de caractere). Îi folosesc testele și demonstrația din browser. */

function falsGoogle(opt) {
  opt = opt || {};
  var G = { mailuri: [], proprietati: {}, foi: {}, declansatoare: [], calendare: {}, jurnal: [], cereri: [], portal: opt.portal || function () { return { cod: 503, text: '' }; } };
  var Data = opt.Date || Date, nr = 0;
  function id(p) { return p + (++nr) + '_' + 'x'.repeat(24); }

  function Fila(nume, carte) { this.nume = nume; this.carte = carte; this.g = []; this.maxR = 1000; this.maxC = 26; }
  Fila.prototype = {
    getName: function () { return this.nume; }, setName: function (n) { this.nume = n; return this; },
    getMaxRows: function () { return this.maxR; }, getMaxColumns: function () { return this.maxC; },
    getLastRow: function () { for (var i = this.g.length; i > 0; i--) if ((this.g[i - 1] || []).some(function (x) { return x !== '' && x !== undefined; })) return i; return 0; },
    getLastColumn: function () { var m = 0; this.g.forEach(function (r) { (r || []).forEach(function (x, i) { if (x !== '' && x !== undefined && i + 1 > m) m = i + 1; }); }); return m; },
    insertRowsAfter: function (r, n) { this.maxR += n; }, setFrozenRows: function () {},
    deleteRow: function (r) { if (r > this.maxR || r < 1) throw new Error('Rând inexistent'); this.g.splice(r - 1, 1); this.maxR--; },
    getDataRange: function () { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); },
    getRange: function (r, c, nrr, nrc) {
      var f = this; nrr = nrr || 1; nrc = nrc || 1;
      if (r < 1 || c < 1 || r + nrr - 1 > f.maxR || c + nrc - 1 > f.maxC) throw new Error('Coordonatele sunt în afara foii');
      var z = {
        setNumberFormat: function () { return z; }, setFontWeight: function () { return z; },
        getValues: function () { var v = []; for (var i = 0; i < nrr; i++) { var l = []; for (var k = 0; k < nrc; k++) { var x = (f.g[r - 1 + i] || [])[c - 1 + k]; l.push(x === undefined ? '' : x); } v.push(l); } return v; },
        setValues: function (v) {
          if (v.length !== nrr || v.some(function (l) { return l.length !== nrc; })) throw new Error('Datele nu se potrivesc cu zona');
          v.forEach(function (l, i) { var t = f.g[r - 1 + i] || (f.g[r - 1 + i] = []); l.forEach(function (x, k) { if (String(x).length > 50000) throw new Error('Celulă prea lungă'); t[c - 1 + k] = x; }); });
          for (var i = 0; i < f.g.length; i++) if (!f.g[i]) f.g[i] = [];
          return z;
        }
      };
      return z;
    }
  };
  function Carte(nume) { this.id = id('foaie'); this.nume = nume; this.file = [new Fila('Sheet1', this)]; G.foi[this.id] = this; }
  Carte.prototype = {
    getId: function () { return this.id; }, getName: function () { return this.nume; }, getUrl: function () { return 'https://docs.google.com/spreadsheets/d/' + this.id; },
    getSheets: function () { return this.file.slice(); },
    getSheetByName: function (n) { return this.file.filter(function (f) { return f.nume === n; })[0] || null; },
    insertSheet: function (n) { if (this.getSheetByName(n)) throw new Error('Fila există'); var f = new Fila(n, this); this.file.push(f); return f; },
    deleteSheet: function (f) { if (this.file.length < 2) throw new Error('Ultima filă nu se poate șterge'); this.file.splice(this.file.indexOf(f), 1); }
  };

  G.SpreadsheetApp = {
    create: function (n) { return new Carte(n); }, flush: function () {},
    openById: function (i) { if (!G.foi[i]) throw new Error('Foaia nu există'); return G.foi[i]; }
  };
  G.PropertiesService = { getScriptProperties: function () { return { getProperty: function (k) { return k in G.proprietati ? G.proprietati[k] : null; }, setProperty: function (k, v) { G.proprietati[k] = String(v); } }; } };
  G.LockService = { getScriptLock: function () { return { tryLock: function () { if (G.lacat || G.lacatStrain) return false; return (G.lacat = true); }, releaseLock: function () { G.lacat = false; } }; } };
  G.Session = { getEffectiveUser: function () { return { getEmail: function () { return opt.email || 'avocat@exemplu.ro'; } }; } };
  G.Logger = { log: function (s) { G.jurnal.push(s); } };
  function parti(d) {
    var o = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  G.Utilities = {
    getUuid: function () { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function () { return Math.floor(Math.random() * 16).toString(16); }); },
    sleep: function (ms) { G.dormit = (G.dormit || 0) + ms; if (opt.laSomn) opt.laSomn(ms); },
    formatDate: function (d, f, model) {
      var p = parti(d);
      return model.replace(/'T'/, 'T').replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second);
    },
    parseDate: function (s) {
      var m = s.match(/(\d+)-(\d+)-(\d+) (\d+):(\d+)/).map(Number), t = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]), p = parti(new Date(t));
      return new Data(t - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - t));
    }
  };
  G.UrlFetchApp = {
    fetch: function (url, o) {
      G.cereri.push(o.payload);
      var r = G.portal(o.payload, url);
      if (r.arunca) throw new Error('DNS error');
      return { getResponseCode: function () { return r.cod; }, getContentText: function () { return r.text; } };
    }
  };
  G.MailApp = { sendEmail: function (m) { if (G.mailStricat) throw new Error('Serviciul de e-mail nu merge'); G.mailuri.unshift(Object.assign({ la: new Data() }, m)); } };
  G.CalendarApp = {
    createCalendar: function (n) {
      var c = {
        id: id('cal'), nume: n, ev: {}, getId: function () { return c.id; },
        getEventById: function (i) { return c.ev[i] || null; },
        createEvent: function (t, s, f, o) { return c.pune({ titlu: t, start: s, final: f, opt: o }); },
        createAllDayEvent: function (t, s, o) { return c.pune({ titlu: t, start: s, zi: true, opt: o }); },
        pune: function (e) { e.id = id('ev'); e.mem = []; e.getId = function () { return e.id; }; e.deleteEvent = function () { delete c.ev[e.id]; }; e.removeAllReminders = function () { e.mem = []; }; e.addPopupReminder = function (m) { if (m < 5 || m > 40320) throw new Error('Memento greșit'); if (e.mem.length > 4) throw new Error('Prea multe'); e.mem.push(m); }; c.ev[e.id] = e; return e; }
      };
      return (G.calendare[c.id] = c);
    },
    getCalendarById: function (i) { return G.calendare[i] || null; }
  };
  G.ScriptApp = {
    getProjectTriggers: function () { return G.declansatoare.slice(); },
    deleteTrigger: function (t) { G.declansatoare.splice(G.declansatoare.indexOf(t), 1); },
    getService: function () { return { getUrl: function () { return opt.link === undefined ? 'https://script.google.com/macros/s/exemplu/exec' : opt.link; } }; },
    newTrigger: function (f) {
      var t = { f: f, getHandlerFunction: function () { return f; } }, b = {};
      ['timeBased', 'everyDays', 'nearMinute', 'inTimezone'].forEach(function (n) { b[n] = function () { return b; }; });
      b.atHour = function (h) { t.ora = h; return b; };
      b.after = function (ms) { t.dupa = ms; return b; };
      b.create = function () { if (G.declansatoare.length >= 20) throw new Error('Prea multe declanșatoare'); G.declansatoare.push(t); if (opt.laDeclansator) opt.laDeclansator(t); return t; };
      return b;
    }
  };
  G.HtmlService = { createHtmlOutputFromFile: function () { var o = { setTitle: function () { return o; }, addMetaTag: function () { return o; } }; return o; } };
  return G;
}

/* Un portal de instanțe inventat: aceleași răspunsuri XML ca serviciul adevărat. */
function falsPortal(dosare) {
  function x(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function sedila(s) { return x(s).replace(/ș/g, 'ş').replace(/ț/g, 'ţ').replace(/Ș/g, 'Ş').replace(/Ț/g, 'Ţ'); }
  function dt(n, d) { return d ? '<' + n + '>' + d + 'T00:00:00</' + n + '>' : '<' + n + ' xsi:nil="true" />'; }
  function simplu(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); }
  var P = function (cerere) {
    if (P.cazut) return { cod: 503, text: 'Service Unavailable' };
    var n = (cerere.match(/<numarDosar>(.*?)<\/numarDosar>/) || [])[1] || '', p = (cerere.match(/<numeParte>(.*?)<\/numeParte>/) || [])[1] || '';
    var inst = (cerere.match(/<institutie>(.*?)<\/institutie>/) || [])[1] || '';
    p = p.replace(/&amp;/g, '&');
    if (p && !inst && (P.frecvente || []).indexOf(p) >= 0) return { cod: 500, text: '<soap:Envelope><soap:Body><soap:Fault><faultstring>Server was unable to process request. ---&gt; Eroare la cautarea dosarelor.</faultstring></soap:Fault></soap:Body></soap:Envelope>' };
    var g = P.dosare.filter(function (d) {
      if (n && d.numar.indexOf(n) !== 0) return false;
      if (inst && d.inst !== inst) return false;
      if (p && !d.parti.some(function (q) { return p.split(' ').every(function (c) { return simplu(q[0]).indexOf(simplu(c)) >= 0; }); })) return false;
      return n || p;
    });
    return { cod: 200, text: '<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><soap:Body><CautareDosareResponse xmlns="portalquery.just.ro">' +
      (g.length ? '<CautareDosareResult>' + g.map(function (d) {
        return '<Dosar><parti>' + d.parti.map(function (q) { return '<DosarParte><nume>' + sedila(q[0]) + '</nume><calitateParte>' + sedila(q[1]) + '</calitateParte></DosarParte>'; }).join('') + '</parti><sedinte>' +
          (d.sedinte || []).map(function (s) {
            return '<DosarSedinta><complet>' + x(s.complet) + '</complet>' + dt('data', s.data) + '<ora>' + x(s.ora) + '</ora><solutie>' + sedila(s.solutie) + '</solutie><solutieSumar>' + sedila(s.sumar) + '</solutieSumar>' + dt('dataPronuntare', s.pronuntat) +
              (s.document ? '<documentSedinta>_' + x(s.document) + '</documentSedinta>' : '<documentSedinta xsi:nil="true" />') + '<numarDocument>' + x(s.nrDocument) + '</numarDocument>' + dt('dataDocument', s.dataDocument) + '</DosarSedinta>';
          }).join('') + '</sedinte><caiAtac>' + (d.cai || []).map(function (c) { return '<DosarCaleAtac>' + dt('dataDeclarare', c[0]) + '<parteDeclaratoare>' + sedila(c[1]) + ',</parteDeclaratoare><tipCaleAtac>' + x(c[2]) + '</tipCaleAtac></DosarCaleAtac>'; }).join('') +
          '</caiAtac><numar>' + x(d.numar) + '</numar><numarVechi />' + dt('data', d.data) + '<institutie>' + x(d.inst) + '</institutie><departament>' + sedila(d.sectie) + '</departament><categorieCaz>Civil</categorieCaz><stadiuProcesual>' + x(d.stadiu) + '</stadiuProcesual><obiect>' + sedila(d.obiect) + '</obiect><dataModificare>' + (d.modificat || d.data) + 'T10:12:13.45</dataModificare><categorieCazNume>' + sedila(d.categorie || 'Civil') + '</categorieCazNume><stadiuProcesualNume>' + x(d.stadiu) + '</stadiuProcesualNume></Dosar>';
      }).join('') + '</CautareDosareResult>' : '') + '</CautareDosareResponse></soap:Body></soap:Envelope>' };
  };
  P.dosare = dosare || [];
  return P;
}
