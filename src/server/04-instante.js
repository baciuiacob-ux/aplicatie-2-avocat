/* Instanțele din serviciul portalului: 246 de coduri, cu numele lor scrise corect.
   Codul se obține din nume: fără diacritice, spații și cratime, cu majuscule. */

var ORASE = {
  CurteadeApel: ['Curtea de Apel', 'Alba Iulia,Bacău,Brașov,București,Cluj,Constanța,Craiova,Galați,Iași,Oradea,Pitești,Ploiești,Suceava,Târgu Mureș,Timișoara'],
  Tribunalul: ['Tribunalul', 'Alba,Arad,Argeș,Bacău,Bihor,Bistrița-Năsăud,Botoșani,Brăila,Brașov,București,Buzău,Călărași,Caraș-Severin,Cluj,Constanța,Covasna,Dâmbovița,Dolj,Galați,Giurgiu,Gorj,Harghita,Hunedoara,Ialomița,Iași,Ilfov,Maramureș,Mehedinți,Mureș,Neamț,Olt,Prahova,Sălaj,Satu Mare,Sibiu,Suceava,Teleorman,Timiș,Tulcea,Vâlcea,Vaslui,Vrancea'],
  Judecatoria: ['Judecătoria', 'Adjud,Agnita,Aiud,Alba Iulia,Aleșd,Alexandria,Arad,Avrig,Babadag,Bacău,Baia de Aramă,Baia Mare,Băilești,Bălcești,Balș,Bârlad,Beclean,Beiuș,Bicaz,Bistrița,Blaj,Bolintin Vale,Botoșani,Bozovici,Brad,Brăila,Brașov,Brezoi,Buftea,Buhuși,Buzău,Calafat,Călărași,Câmpeni,Câmpina,Câmpulung,Câmpulung Moldovenesc,Caracal,Caransebeș,Carei,Chișineu-Criș,Cluj-Napoca,Constanța,Corabia,Cornetu,Costești,Craiova,Curtea de Argeș,Dej,Deta,Deva,Dorohoi,Drăgășani,Dragomirești,Drobeta-Turnu Severin,Făgăraș,Făget,Fălticeni,Făurei,Fetești,Filiași,Focșani,Găești,Galați,Gheorgheni,Gherla,Giurgiu,Gurahonț,Gura Humorului,Hârlău,Hârșova,Hațeg,Horezu,Huedin,Hunedoara,Huși,Iași,Ineu,Însurăței,Întorsura Buzăului,Jibou,Lehliu-Gară,Liești,Lipova,Luduș,Lugoj,Măcin,Mangalia,Marghita,Medgidia,Mediaș,Miercurea Ciuc,Mizil,Moinești,Moldova Nouă,Moreni,Motru,Murgeni,Năsăud,Negrești-Oaș,Novaci,Odorheiul Secuiesc,Oltenița,Onești,Oradea,Orăștie,Oravița,Orșova,Panciu,Pașcani,Pătârlagele,Petroșani,Piatra-Neamț,Pitești,Ploiești,Podu Turcului,Pogoanele,Pucioasa,Răcari,Rădăuți,Răducăneni,Râmnicu Sărat,Râmnicu Vâlcea,Reghin,Reșița,Roman,Roșiori de Vede,Rupea,Săliște,Salonta,Sânnicolau Mare,Satu Mare,Săveni,Sebeș,Sectorul 1 București,Sectorul 2 București,Sectorul 3 București,Sectorul 4 București,Sectorul 5 București,Sectorul 6 București,Segarcea,Sfântu Gheorghe,Sibiu,Sighetu Marmației,Sighișoara,Șimleu Silvaniei,Sinaia,Slatina,Slobozia,Șomcuta Mare,Strehaia,Suceava,Târgoviște,Târgu Bujor,Târgu Cărbunești,Târgu Jiu,Târgu Lăpuș,Târgu Mureș,Târgu Neamț,Târgu Secuiesc,Târnăveni,Tecuci,Timișoara,Toplița,Topoloveni,Tulcea,Turda,Turnu Măgurele,Urziceni,Vălenii de Munte,Vânju Mare,Vaslui,Vatra Dornei,Videle,Vișeu de Sus,Zalău,Zărnești,Zimnicea']
};
var INSTANTE = (function () {
  var o = {
    CurteaMilitaradeApelBUCURESTI: 'Curtea Militară de Apel București',
    TribunalulComercialARGES: 'Tribunalul Specializat Argeș',
    TribunalulComercialCLUJ: 'Tribunalul Specializat Cluj',
    TribunalulComercialMURES: 'Tribunalul Specializat Mureș',
    TribunalulMilitarBUCURESTI: 'Tribunalul Militar București',
    TribunalulMilitarCLUJNAPOCA: 'Tribunalul Militar Cluj-Napoca',
    TribunalulMilitarIASI: 'Tribunalul Militar Iași',
    TribunalulMilitarTIMISOARA: 'Tribunalul Militar Timișoara',
    TribunalulMilitarTeritorialBUCURESTI: 'Tribunalul Militar Teritorial București',
    TribunalulpentruminoriSifamilieBRASOV: 'Tribunalul pentru minori și familie Brașov',
    JudecatoriaDarabani: 'Judecătoria Darabani',
    ICCJ: 'Înalta Curte de Casație și Justiție'
  };
  Object.keys(ORASE).forEach(function (p) {
    ORASE[p][1].split(',').forEach(function (n) {
      o[p + faraDiacritice(n).toUpperCase().replace(/[^A-Z0-9]/g, '')] = ORASE[p][0] + ' ' + n;
    });
  });
  return o;
})();
function numeInstanta(cod) { return INSTANTE[cod] || cod || ''; }

var _dupaNume = null;
/* Din „TRIBUNALUL ILFOV”, „Jud. Cornetu” sau „Judecătoria Sectorului 4 București” în codul portalului. */
function codInstanta(nume) {
  if (!nume) return '';
  if (INSTANTE[nume]) return nume;
  if (!_dupaNume) {
    _dupaNume = {};
    Object.keys(INSTANTE).forEach(function (c) { _dupaNume[normText(INSTANTE[c])] = c; });
    _dupaNume['INALTA CURTE'] = _dupaNume['ICCJ'] = 'ICCJ';
  }
  var n = normText(nume).replace(/^JUD /, 'JUDECATORIA ').replace(/^TRIB /, 'TRIBUNALUL ').replace(/^(CA|C A) /, 'CURTEA DE APEL ')
    .replace(/^TRIBUNAL /, 'TRIBUNALUL ').replace(/^(INALTA CURTE).*/, '$1')
    .replace(/SECTOR(ULUI|UL)? (\d)( BUCURESTI)?$/, 'SECTORUL $2 BUCURESTI')
    .replace(/BUCURESTI SECTORUL (\d) BUCURESTI$/, 'SECTORUL $1 BUCURESTI');
  return _dupaNume[n] || '';
}

/* Instanțele care încă publică pe portalul vechi (harta oficială, 23 decembrie 2026).
   Celelalte au trecut la ECRIS V, iar pe portalul vechi datele lor nu se mai actualizează. */
var NETRECUTE = ['CurteadeApelBUCURESTI', 'CurteaMilitaradeApelBUCURESTI', 'TribunalulMilitarBUCURESTI', 'TribunalulMilitarTeritorialBUCURESTI',
  'TribunalulBUCURESTI', 'TribunalulILFOV', 'TribunalulGIURGIU', 'TribunalulTELEORMAN', 'TribunalulCALARASI', 'TribunalulIALOMITA',
  'JudecatoriaSECTORUL1BUCURESTI', 'JudecatoriaSECTORUL2BUCURESTI', 'JudecatoriaSECTORUL3BUCURESTI', 'JudecatoriaSECTORUL4BUCURESTI',
  'JudecatoriaSECTORUL5BUCURESTI', 'JudecatoriaSECTORUL6BUCURESTI', 'JudecatoriaBUFTEA', 'JudecatoriaCORNETU',
  'JudecatoriaGIURGIU', 'JudecatoriaBOLINTINVALE', 'JudecatoriaALEXANDRIA', 'JudecatoriaROSIORIDEVEDE', 'JudecatoriaTURNUMAGURELE',
  'JudecatoriaVIDELE', 'JudecatoriaZIMNICEA', 'JudecatoriaCALARASI', 'JudecatoriaLEHLIUGARA', 'JudecatoriaOLTENITA',
  'JudecatoriaSLOBOZIA', 'JudecatoriaFETESTI', 'JudecatoriaURZICENI'];

function listaNetrecute() { return setari().instanteNetrecute || NETRECUTE; }
function pePortalulVechi(cod, lista) { return (lista || listaNetrecute()).indexOf(cod) >= 0; }

/* Al doilea număr din dosar arată instanța la care s-a înregistrat prima dată. Folosit doar până la prima
   citire de pe portal, când instanța nu este cunoscută din altă parte. */
var COD_INREGISTRARE = {
  2: 'CurteadeApelBUCURESTI', 3: 'TribunalulBUCURESTI', 4: 'JudecatoriaSECTORUL4BUCURESTI', 36: 'CurteadeApelCONSTANTA',
  87: 'TribunalulTELEORMAN', 93: 'TribunalulILFOV', 94: 'JudecatoriaBUFTEA', 99: 'TribunalulIASI', 105: 'TribunalulPRAHOVA',
  118: 'TribunalulCONSTANTA', 120: 'TribunalulDAMBOVITA', 192: 'JudecatoriaBOLINTINVALE', 212: 'JudecatoriaCONSTANTA',
  292: 'JudecatoriaROSIORIDEVEDE', 299: 'JudecatoriaSECTORUL1BUCURESTI', 300: 'JudecatoriaSECTORUL2BUCURESTI',
  301: 'JudecatoriaSECTORUL3BUCURESTI', 302: 'JudecatoriaSECTORUL5BUCURESTI', 303: 'JudecatoriaSECTORUL6BUCURESTI', 1748: 'JudecatoriaCORNETU'
};
function instDinNumar(numar) { return COD_INREGISTRARE[String(numar).split('/')[1]] || ''; }
