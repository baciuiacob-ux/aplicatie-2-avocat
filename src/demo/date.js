/* Date inventate pentru demonstrație: persoane, firme și dosare care nu există. Datele calendaristice se socotesc
   față de ziua în care se deschide pagina. */

var FALS = falsGoogle({ email: 'cabinet@exemplu.ro' });
['SpreadsheetApp', 'PropertiesService', 'LockService', 'Session', 'Logger', 'Utilities', 'UrlFetchApp', 'MailApp', 'CalendarApp', 'ScriptApp', 'HtmlService'].forEach(function (n) { window['__' + n] = FALS[n]; });
var SpreadsheetApp = FALS.SpreadsheetApp, PropertiesService = FALS.PropertiesService, LockService = FALS.LockService, Session = FALS.Session, Logger = FALS.Logger,
  Utilities = FALS.Utilities, UrlFetchApp = FALS.UrlFetchApp, MailApp = FALS.MailApp, CalendarApp = FALS.CalendarApp, ScriptApp = FALS.ScriptApp, HtmlService = FALS.HtmlService;

function dosareInventate(z) {
  /* z(n): ziua lucrătoare aflată la cel puțin n zile de azi (înainte sau înapoi) */
  function s(n, ora, complet, solutie, sumar, doc) { return { data: z(n), ora: ora, complet: complet, solutie: solutie, sumar: sumar, pronuntat: solutie ? z(n) : '', document: doc, nrDocument: doc ? (100 - n) + '/' + z(n).slice(0, 4) : '', dataDocument: doc ? z(n) : '' }; }
  var A = 'TribunalulBUCURESTI', B = 'JudecatoriaCORNETU', C = 'CurteadeApelBUCURESTI', S4 = 'JudecatoriaSECTORUL4BUCURESTI', IF = 'TribunalulILFOV', BF = 'JudecatoriaBUFTEA';
  return [
    { numar: '9101/999/2026', inst: A, data: z(-300), sectie: 'Secția a VI-a Civilă', stadiu: 'Fond', obiect: 'pretenții', parti: [['MORARU EXEMPLU VALERIA', 'Reclamant'], ['NORDIC FICTIV CONSTRUCT SRL', 'Pârât']],
      sedinte: [s(-200, '09:00', 'C 12', 'Amână cauza', 'Pentru a se comunica întâmpinarea.'), s(-90, '09:00', 'C 12', 'Încuviințează probe', 'Încuviințează proba cu expertiza în construcții.', 'Incheiere'), s(6, '09:00', 'C 12')] },
    { numar: '4417/999/2026', inst: B, data: z(-220), sectie: 'Civil', stadiu: 'Fond', obiect: 'partaj judiciar', parti: [['DOBRE INVENTAT RADU', 'Reclamant'], ['DOBRE INVENTAT ELENA', 'Pârât']],
      sedinte: [s(-60, '08:30', 'C 3', 'Amână cauza', 'Pentru lipsă de procedură cu pârâta.'), s(6, '09:30', 'C 3')] },
    { numar: '2208/999/2026', inst: S4, data: z(-400), sectie: 'Civil', stadiu: 'Fond', obiect: 'plângere contravențională', parti: [['TRANS IMAGINAR LOGISTIC SRL', 'Petent'], ['COMPANIA DE DRUMURI DEMONSTRATIV', 'Intimat']],
      sedinte: [s(-80, '10:00', 'C 21', 'Amână pronunțarea', ''), s(-2, '10:00', 'C 21', 'Admite plângerea', 'Admite plângerea. Anulează procesul-verbal contestat. Cu drept de apel în termen de 30 de zile de la comunicare.', 'Hotarare')] },
    { numar: '7730/999/2025', inst: A, data: z(-700), sectie: 'Secția a VIII-a Conflicte de muncă', stadiu: 'Fond', obiect: 'contestație decizie de concediere', categorie: 'Litigii de muncă', parti: [['PĂUN FICTIV ANDREI', 'Reclamant'], ['ALIMENTARA PLĂSMUIRE SA', 'Pârât']],
      sedinte: [s(-420, '11:00', 'C 7', 'Admite cererea', 'Admite contestația. Anulează decizia de concediere. Cu apel în 10 zile de la comunicare.', 'Hotarare')] },
    { numar: '7730/999/2025', inst: C, data: z(-260), sectie: 'Secția a VII-a', stadiu: 'Apel', obiect: 'contestație decizie de concediere', categorie: 'Litigii de muncă', parti: [['ALIMENTARA PLĂSMUIRE SA', 'Apelant'], ['PĂUN FICTIV ANDREI', 'Intimat']], cai: [[z(-390), 'ALIMENTARA PLĂSMUIRE SA', 'Apel']],
      sedinte: [s(-70, '10:30', 'S7 C 31', 'Amână cauza', 'Pentru ca apelanta să depună înscrisuri.'), s(1, '10:30', 'S7 C 31')] },
    { numar: '3051/999/2026', inst: IF, data: z(-150), sectie: 'Civil', stadiu: 'Fond', obiect: 'anulare act', parti: [['ASOCIAȚIA VECINII DEMONSTRATIVI', 'Reclamant'], ['PRIMĂRIA LOCALITĂȚII INVENTATE', 'Pârât'], ['CONSILIUL LOCAL INVENTAT', 'Pârât']],
      sedinte: [s(-30, '12:00', 'C 2', 'Amână cauza', 'Pentru studiul întâmpinării.'), s(12, '12:00', 'C 2')] },
    { numar: '5120/999/2026', inst: BF, data: z(-90), sectie: 'Civil', stadiu: 'Fond', obiect: 'ordonanță de plată', parti: [['NORDIC FICTIV CONSTRUCT SRL', 'Debitor'], ['TRANS IMAGINAR LOGISTIC SRL', 'Creditor']], sedinte: [s(3, '09:00', 'C 5')] },
    { numar: '1188/999/2024', inst: A, data: z(-900), sectie: 'Secția a IV-a Civilă', stadiu: 'Fond', obiect: 'revendicare imobiliară', parti: [['MORARU EXEMPLU VALERIA', 'Reclamant'], ['STATUL PRIN MINISTERUL ÎNCHIPUIT', 'Pârât']],
      sedinte: [s(-330, '09:00', 'C 4', 'Suspendă judecata', 'Suspendă judecata cauzei până la soluționarea definitivă a altui dosar.')] },
    { numar: '640/999/2026', inst: 'JudecatoriaCONSTANTA', data: z(-120), sectie: 'Civil', stadiu: 'Fond', obiect: 'pretenții', parti: [['TRANS IMAGINAR LOGISTIC SRL', 'Reclamant'], ['DEPOZITUL PLĂSMUIT SRL', 'Pârât']], sedinte: [] },
    { numar: '8821/999/2026', inst: S4, data: z(-15), sectie: 'Civil', stadiu: 'Fond', obiect: 'evacuare', parti: [['MORARU EXEMPLU VALERIA', 'Pârât'], ['CHIRII NĂSCOCITE SRL', 'Reclamant']], sedinte: [s(26, '08:30', 'C 9')] },
    { numar: '302/999/2023', inst: B, data: z(-1100), sectie: 'Penal', stadiu: 'Fond', obiect: 'plângere împotriva soluției', categorie: 'Penal', parti: [['DOBRE INVENTAT RADU CRISTIAN', 'Petent']], sedinte: [s(-1000, '09:00', 'P 1', 'Respinge plângerea', 'Definitivă.')] }
  ];
}
