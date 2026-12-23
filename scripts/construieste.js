/* Construiește aplicația Google (dist/google) și demonstrația (dist/demo) din aceleași surse. */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const rad = new URL('..', import.meta.url).pathname;
const cit = (f) => readFileSync(rad + f, 'utf8');
const toate = (d) => readdirSync(rad + d).filter((f) => f.endsWith('.js')).sort().map((f) => cit(`${d}/${f}`)).join('\n');
const sigur = (s) => s.replace(/<\/(script)/gi, '<\\/$1');

const server = toate('src/server');
const comun = cit('src/server/01-util.js') + cit('src/server/02-zile.js');
const web = toate('src/web');
const pagina = (cod, meta = '') => cit('src/web/pagina.html').replace('<!--META-->', () => meta).replace('/*STIL*/', () => cit('src/web/stil.css')).replace('/*COD*/', () => sigur(cod));

mkdirSync(rad + 'dist/google', { recursive: true });
mkdirSync(rad + 'dist/demo', { recursive: true });
writeFileSync(rad + 'dist/google/Cod.gs', server);
writeFileSync(rad + 'dist/google/index.html', pagina(comun + web));
writeFileSync(rad + 'dist/google/appsscript.json', cit('src/server/appsscript.json'));

const meta = '<meta name="claude:search" content="Aplicație pentru cabinetul unui avocat: clienți, dosare de instanță, termene, note, sarcini și verificarea portalului instanțelor. Demonstrație cu date inventate, în alb și negru, cu vișiniu la ce este urgent, și cu o condică a ședințelor pe 14 zile.">';
const demo = `window.DEMO_DOSARE = (function () {\n${cit('src/demo/fals-google.js')}\n${cit('src/demo/date.js')}\n${server}\n${cit('src/demo/porneste.js')}\nreturn DEMO;\n})();\n`;
writeFileSync(rad + 'dist/demo/index.html', pagina(demo + comun + web, meta));
console.log('gata');
