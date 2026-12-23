# Dosare

Aplicație pentru cabinetul unui avocat din România: clienți, dosare, termene, note, sarcini și verificarea automată a portalului instanțelor (portal.just.ro), de trei ori pe zi.

Rulează în contul Google al avocatului (Google Apps Script). Datele stau într-o foaie de calcul privată din același cont. **În acest depozit nu se pun nume de clienți, numere de dosar, adrese sau chei.**

## Ce este unde

| Folder | Conținut |
| --- | --- |
| `src/server` | codul care rulează la Google: portal, comparare, verificare, e-mailuri, calendar, import, copii de siguranță |
| `src/web` | pagina, pentru calculator și telefon |
| `src/demo` | înlocuitori pentru serviciile Google și un portal inventat, pentru teste și demonstrație |
| `dist/google` | fișierele gata de pus în Google Apps Script (generate, nu se modifică direct) |

## Comenzi

```
npm test         # testele serverului
npm run build    # face dist/google și dist/demo
```

Nu are nevoie de alte pachete, doar de Node 20 sau mai nou.

## Instalare la Google

1. La [script.google.com](https://script.google.com/create) se face un proiect nou, cu `Cod.gs`, `index.html` și `appsscript.json` din `dist/google`.
2. Se rulează o dată funcția `instaleaza` și se acceptă permisiunile.
3. Deploy, New deployment, Web app: „Execute as: Me”, „Who has access: Only myself”.

La o versiune nouă se înlocuiesc fișierele, apoi Deploy, Manage deployments, Edit, New version. Adresa rămâne aceeași.

## De știut

- Serviciul portalului merge doar prin HTTP; varianta HTTPS răspunde cu eroarea 525.
- Portalul vechi primește date doar de la instanțele din București, Ilfov, Giurgiu, Teleorman, Călărași și Ialomița (decembrie 2026). Celelalte apar „neverificat automat”. Lista se schimbă din Setări.
- Un răspuns gol sau incomplet nu șterge nimic din ce era salvat.
