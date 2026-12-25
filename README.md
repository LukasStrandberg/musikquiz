# Musikquiz

En enkel sida där lag svarar på ett musikquiz från mobilen. Musiken spelas separat.

## Filer

| Fil | Vad den gör |
| --- | --- |
| `index.html` | Startsidan |
| `deltagare.html`, `js/deltagare.js` | Lagens sida |
| `spelledare.html`, `js/spelledare.js` | Skapa, öppna och rätta rundor |
| `js/config.js` | Lösenord och uppgifter från Firebase |
| `js/rundor.js` | Rundtyperna och vilka svar de har |
| `js/rattning.js` | Automatisk rättning |
| `js/databas.js` | Kontakt med Firebase, och hur datan är ordnad |
| `js/hjalp.js` | Hjälpfunktioner och felmeddelanden |
| `style.css` | Utseende |

## Prova på din egen dator

Sidan måste öppnas via en liten webbserver. Dubbelklick på filen fungerar inte.
Kör detta i mappen och öppna sedan http://localhost:8000:

    python3 -m http.server

Sidan använder samma databas som den riktiga sidan.

## Felsökning

1. Läs det röda meddelandet högst upp på sidan.
2. Tryck F12 i webbläsaren och välj Console för att se vilken fil och rad felet gäller.
3. Titta i Firebase under Realtime Database, där syns alla rundor och svar.

`permission_denied` betyder att reglerna i Firebase inte stämmer. De ska vara:

    {"rules": {"quiz": {".read": true, ".write": true}}}
