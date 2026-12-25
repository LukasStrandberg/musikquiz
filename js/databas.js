// All kontakt med Firebase går genom den här filen.
//
// Så här ligger datan i databasen (syns i Firebase under Realtime Database):
//   quiz/quizar/{quiz}           namn och skapad, för varje sparat quiz
//   quiz/aktivt                  quizet som spelas: quiz, namn, status (pagar/avslutat), startad,
//                                avslutad och prisutdelat (när storskärmen är klar)
//   quiz/rundor/{runda}          quiz, namn, typ, antal, fragor, status, ordning
//                                (Rabbla album har också artister, tid och startad,
//                                och Rita albumomslag har uppgift)
//   quiz/facit/{runda}           rätt svar per fält
//   quiz/lag/{lag}               namn, farg och sak (lagets Glorp)
//   quiz/svar/{runda}/{lag}      lagets svar per fält
//   quiz/klar/{runda}/{lag}      true när laget har skickat in
//   quiz/rattning/{runda}/{lag}  spelledarens egna beslut per fält
//   quiz/visat/{runda}           facit och poäng som deltagarna får se
//   quiz/skarm                   teckningarna på storskärmen: runda och steg
//   quiz/ljud                    musiken på storskärmen: lat, och av: true när den är avstängd
//   quiz/storskarm/{id}          finns så länge en storskärm är öppen
//
// lag, svar, klar, rattning och visat gäller quizet som spelas och töms när ett quiz startas.

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getDatabase, ref, onValue, get, update, push, serverTimestamp, onDisconnect, set }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";
import { firebaseConfig } from "./config.js";
import { visaFel } from "./hjalp.js";

if (!firebaseConfig.databaseURL) {
  throw new Error("databaseURL saknas i js/config.js");
}

const db = getDatabase(initializeApp(firebaseConfig));
const plats = (vag) => ref(db, "quiz/" + vag);

// Kör funktionen direkt och sedan varje gång datan ändras.
export function lyssna(vag, funktion) {
  onValue(plats(vag), (data) => funktion(data.val() || {}),
    (fel) => visaFel("Kunde inte läsa från databasen: " + fel.message));
}

// Läser en gång.
export async function las(vag) {
  return (await get(plats(vag))).val() || {};
}

// Sparar en eller flera saker samtidigt. null tar bort.
//   spara({ "lag/abc/namn": "Laget", "svar/r1": null })
export function spara(andringar) {
  return update(ref(db, "quiz"), andringar);
}

// Databasens klocka, så att tidtagningen blir lika på alla mobiler.
// SERVERTID sparas som tiden just då. nu() är samma klocka på den här mobilen.
export const SERVERTID = serverTimestamp();
let skillnad = 0;
onValue(ref(db, ".info/serverTimeOffset"), (data) => { skillnad = data.val() || 0; });
export const nu = () => Date.now() + skillnad;

// Talar om för mobilerna att en storskärm är öppen. Databasen tar själv bort
// anmälan när sidan stängs eller tappar kontakten.
export function anmalStorskarm() {
  const anmalan = push(plats("storskarm"));
  onValue(ref(db, ".info/connected"), async (data) => {
    if (!data.val()) return;
    await onDisconnect(anmalan).remove();
    set(anmalan, true);
  });
}

// Ett nytt unikt id.
export const nyttId = () => push(plats("lag")).key;

// Säger till om anslutningen bryts en längre stund.
let timer;
onValue(ref(db, ".info/connected"), (data) => {
  clearTimeout(timer);
  if (data.val()) visaFel("");
  else timer = setTimeout(() => visaFel("Ingen kontakt med databasen. Kontrollera internet."), 5000);
});
