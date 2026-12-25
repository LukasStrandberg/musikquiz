# Glorpster

En sida där lag svarar på ett musikquiz från mobilen. Musiken spelas separat.

## Filer

| Fil | Vad den gör |
| --- | --- |
| `index.html` | Startsidan |
| `deltagare.html`, `js/deltagare.js` | Lagens sida |
| `spelledare.html`, `js/spelledare.js` | Skapa quiz, starta dem, rätta och avsluta |
| `storskarm.html`, `js/storskarm.js`, `storskarm.css` | Storskärmen för tv eller dator |
| `js/musik.js`, `musik/` | Musiken på storskärmen. Varje `.mp3` görs av `.py`-filen med samma namn |
| `js/config.js` | Lösenord och uppgifter från Firebase |
| `js/rundor.js` | Rundtyperna och vilka svar de har |
| `js/album.js` | Artister och album till Rabbla album, och hur den ger poäng |
| `js/karta.js` | Kartan i Plats-rundan, och poängen för avstånd |
| `js/teckning.js` | Ritytan för albumomslag |
| `lib/varldskarta.json` | Landgränser till den blanka kartan (Natural Earth, fri att använda) |
| `lib/leaflet` | Färdigt kartbibliotek, ändra inget här |
| `js/glorp.js` | Maskoten: färger, tillbehör och miner |
| `js/repliker.js` | Allt som Glorp säger |
| `js/konfetti.js` | Konfettin när vinnaren visas |
| `js/rattning.js` | Automatisk rättning |
| `js/databas.js` | Kontakt med Firebase, och hur datan är ordnad |
| `js/hjalp.js` | Hjälpfunktioner och felmeddelanden |
| `style.css` | Utseende. Färgerna ändras högst upp |
| `lib/qrkod` | Färdigt bibliotek för QR-koder, ändra inget här |
| `lib/typsnitt` | Typsnitten Shrikhand och Figtree |

## Prova på din egen dator

Sidan måste öppnas via en liten webbserver. Dubbelklick på filen fungerar inte.
Kör detta i mappen och öppna sedan http://localhost:8000:

    python3 -m http.server

Sidan använder samma databas som den riktiga sidan.

## Så spelar du

1. Skapa ett quiz och lägg till rundor. Det sparas tills du tar bort det.
2. Tryck Starta. Då töms förra spelets lag och svar, och deltagarna kan gå med.
3. Öppna en runda i taget, stäng den, kontrollera rättningen och visa facit.
4. Tryck Avsluta quizet. Då ser alla deltagare slutresultatet.

## Felsökning

0. Har sidan nyss ändrats kan mobilen ha kvar den gamla. Vänta tio minuter och ladda om.
1. Läs det röda meddelandet högst upp på sidan.
2. Tryck F12 i webbläsaren och välj Console för att se vilken fil och rad felet gäller.
3. Titta i Firebase under Realtime Database, där syns alla rundor och svar.

`permission_denied` betyder att reglerna i Firebase inte stämmer. De ska vara:

    {"rules": {"quiz": {".read": true, ".write": true}}}
