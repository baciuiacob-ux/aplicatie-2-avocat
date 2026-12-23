/* Google Calendar: un calendar separat, „Termene dosare”. Aplicația scrie în el, nu citește din el. */

var CALENDAR_NUME = 'Termene dosare';
var CALENDAR_PE_RULARE = 120;

function calendarulNostru() {
  var id = sistem('calendarId', ''), c = id ? CalendarApp.getCalendarById(id) : null;
  if (!c) {
    c = CalendarApp.createCalendar(CALENDAR_NUME, { timeZone: FUS, summary: 'Termenele din aplicația Dosare. Modificările se fac în aplicație.' });
    puneSistem('calendarId', c.getId());
    puneSistem('calendarEv', {});
  }
  return c;
}
function evenimentDorit(t) {
  var client = t.dosar ? numeClienti(t.dosar) : t.clientId && Depozit.ia('clienti', t.clientId) ? Depozit.ia('clienti', t.clientId).nume : '';
  var ce = t.fel === 'sedinta' ? '' : t.titlu + ': ';
  return {
    titlu: (t.disparut ? 'DE VERIFICAT: ' : '') + ce + ([client, t.dosar && t.dosar.numar].filter(Boolean).join(', ') || (t.fel === 'sedinta' ? 'Ședință' : '')).trim(),
    data: t.data, ora: t.ora || '', loc: numeInstanta(t.inst) || t.loc || '',
    text: [t.dosar && 'Dosar ' + t.dosar.numar, client && 'Client: ' + client, t.inst && 'Instanța: ' + numeInstanta(t.inst), t.complet && 'Completul: ' + t.complet,
      t.disparut && 'Termenul nu mai apare pe portal. Verifică la instanță.', 'Scris de aplicația Dosare; modificările făcute aici se pierd.'].filter(Boolean).join('\n')
  };
}
function sincronizeazaCalendar() {
  if (!setari().calendar) return;
  cuLacat(function () {
    var azi = aziISO(), cal = calendarulNostru(), ev = sistem('calendarEv', {}), dorite = {}, n = 0, mem = setari().mementouri;
    toateTermenele(azi).forEach(function (t) { dorite[t.cheie] = evenimentDorit(t); });
    var ramase = false;
    try {
      Object.keys(ev).forEach(function (k) {
        if (dorite[k]) return;
        /* Evenimentele trecute rămân în calendar, ca istoric; cele viitoare fără termen se șterg. */
        if (ev[k].data >= azi) { var e = cal.getEventById(ev[k].id); if (e) try { e.deleteEvent(); } catch (x) { if (!/not exist|deleted|nu există/i.test(x.message)) throw x; } }
        delete ev[k];
      });
      Object.keys(dorite).forEach(function (k) {
        var d = dorite[k], semn = JSON.stringify([d, mem]);
        if (ev[k] && ev[k].semn === semn) return;
        if (n >= CALENDAR_PE_RULARE) { ramase = true; return; }
        n++;
        if (ev[k]) { var v = cal.getEventById(ev[k].id); if (v) try { v.deleteEvent(); } catch (x) { if (!/not exist|deleted|nu există/i.test(x.message)) throw x; } delete ev[k]; }
        var e, opt = { description: d.text, location: d.loc };
        if (d.ora) {
          var s = momentRo(d.data, d.ora);
          e = cal.createEvent(d.titlu, s, new Date(s.getTime() + 3600 * 1000), opt);
        } else e = cal.createAllDayEvent(d.titlu, momentRo(d.data, '00:00'), opt);
          /* La evenimentele fără oră mementoul se numără de la miezul nopții; minus 9 ore înseamnă ora 9 dimineața. */
        e.removeAllReminders();
        mem.forEach(function (z) { if (z > 0 && z <= 28) e.addPopupReminder(z * 1440 - (d.ora ? 0 : 540)); });
        ev[k] = { id: e.getId(), semn: semn, data: d.data };
        if (n % 10 === 0) Utilities.sleep(500);
      });
    } finally {
      /* Ce s-a creat se ține minte și dacă o operație următoare dă eroare, ca să nu apară dubluri. */
      puneSistem('calendarEv', ev);
      var id = sistem('calendarId', '');
      Depozit.scrie();
      puneSistem('calendarRamase', ramase);
      if (!id) puneSistem('calendarId', cal.getId());
    }
    if (ramase) {
      stergeDeclansatoare('sincronizeazaCalendar');
      ScriptApp.newTrigger('sincronizeazaCalendar').timeBased().after(60 * 1000).create();
    }
  });
}
/* Momentul exact pentru o dată și oră din România, oricare ar fi fusul scriptului. */
function momentRo(data, ora) { return Utilities.parseDate(data + ' ' + ora, FUS, 'yyyy-MM-dd HH:mm'); }
