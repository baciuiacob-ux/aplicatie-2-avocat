/* Pornirea aplicației. Funcția „instaleaza” se rulează o singură dată, din editorul Google;
   se poate rula din nou oricând, fără să piardă ceva. */

function instaleaza() {
  cuLacat(function () {
    var s = sistem('stare', {});
    if (!s.instalat) { s.instalat = acumISO(); puneSistem('stare', s); }
    TABELE.forEach(function (t) { Depozit.toate(t); });
    var c = Depozit.carte(), goala = c.getSheets().filter(function (f) { return TABELE.indexOf(f.getName()) < 0; });
    goala.forEach(function (f) { if (c.getSheets().length > 1 && f.getLastRow() === 0) c.deleteSheet(f); });
  });
  puneProgramul();
  var p;
  try { p = API.probaPortal(); } catch (e) { p = { eroare: e.message }; }
  Logger.log(p.eroare
    ? 'Aplicația este instalată, dar portalul instanțelor NU răspunde de la Google: ' + p.eroare
    : 'Gata. Portalul instanțelor răspunde (' + p.ms + ' ms). Urmează: Implementați (Deploy) > Implementare nouă.');
  return p;
}

function doGet() {
  try {
    var u = ScriptApp.getService().getUrl();
    if (u && /\/exec$/.test(u)) PropertiesService.getScriptProperties().setProperty('LINK', u);
  } catch (e) { /* linkul din e-mailuri este doar o comoditate */ }
  return HtmlService.createHtmlOutputFromFile('index').setTitle('Dosare')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
