import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const rad = new URL('..', import.meta.url).pathname;
export const codServer = readdirSync(rad + 'src/server').filter((f) => f.endsWith('.js')).sort()
  .map((f) => readFileSync(rad + 'src/server/' + f, 'utf8')).join('\n');
const codFals = readFileSync(rad + 'src/demo/fals-google.js', 'utf8');

/* O aplicație nouă, goală, cu ceasul oprit la momentul dat (ora României). */
export function aplicatie({ acum = '2026-12-23T07:05:00+02:00', dosare = [], opt = {} } = {}) {
  let t = new Date(acum).getTime();
  class Ceas extends Date {
    constructor(...a) { if (a.length) super(...a); else super(t); }
    static now() { return t; }
  }
  const c = vm.createContext({ Date: Ceas, console, Intl });
  vm.runInContext(codFals, c);
  c.opt = { Date: Ceas, laSomn: (ms) => { t += ms; }, ...opt };
  c.D = dosare;
  vm.runInContext('var PORTAL = falsPortal(D); opt.portal = PORTAL; var G = falsGoogle(opt); var nume = ["SpreadsheetApp","PropertiesService","LockService","Session","Logger","Utilities","UrlFetchApp","MailApp","CalendarApp","ScriptApp","HtmlService"]; nume.forEach(function (n) { globalThis[n] = G[n]; });', c);
  vm.runInContext(codServer, c);
  const a = {
    c, G: c.G, portal: c.PORTAL,
    la: (x) => { t = new Date(x).getTime(); },
    inainte: (ms) => { t += ms; },
    api(m, p) { const r = JSON.parse(c.api(m, JSON.stringify(p || {}))); if (!r.ok) throw new Error(r.eroare); return r.r; },
    stare() { return a.api('stare'); },
    /* Rulează verificarea până la capăt, inclusiv continuările programate. */
    verifica() {
      c.ruleazaProgramat();
      for (let i = 0; i < 50; i++) {
        const d = c.G.declansatoare.find((x) => x.f === 'continuaVerificarea' || x.f === 'sincronizeazaCalendar');
        if (!d) return i;
        t += 60000;
        if (d.f === 'sincronizeazaCalendar') c.G.declansatoare.splice(c.G.declansatoare.indexOf(d), 1);
        c[d.f]();
      }
      throw new Error('Verificarea nu se termină.');
    }
  };
  return a;
}
