// Rundtyperna och deras regler. En ny enkel rundtyp läggs till här.
//
// perLat: fälten som ska fyllas i för varje låt
// extra:  fält som bara finns en gång i rundan
// instruktion: visas på storskärmen
// Varje fält är [nyckel, etikett, sort]. Sorten "karta" är en pin (se karta.js)
// och "teckning" är en rityta (se teckning.js). Utan sort är svaret text.

import { artistnamn } from "./album.js";

export const RUNDTYPER = {
  enkel: {
    namn: "Låt och artist",
    instruktion: "Skriv låtnamn och artist.",
    perLat: [["titel", "Låtnamn"], ["artist", "Artist"]],
    extra: [],
  },
  kategori: {
    namn: "Kategori",
    instruktion: "Skriv låtnamn och artist. Vad kopplar ihop låtarna?",
    perLat: [["titel", "Låtnamn"], ["artist", "Artist"]],
    extra: [["koppling", "Vad kopplar ihop låtarna?"]],
  },
  sample: {
    namn: "Sample",
    instruktion: "Skriv låten ni hör och låten som den samplar eller samplas av.",
    perLat: [
      ["titel", "Låtnamn"], ["artist", "Artist"],
      ["titel2", "Relaterad låt (samplad eller samplar)"], ["artist2", "Artist till relaterad låt"],
    ],
    extra: [],
  },
  fraga: {
    namn: "Fråga per låt",
    instruktion: "Skriv låtnamn och artist, och svara på frågan.",
    perLat: [["titel", "Låtnamn"], ["artist", "Artist"], ["svar", "Svar på frågan"]],
    extra: [],
  },
  plats: {
    namn: "Plats på karta",
    instruktion: "Skriv låtnamn och artist, och sätt en pin på kartan.",
    perLat: [["titel", "Låtnamn"], ["artist", "Artist"], ["plats", "Plats på kartan", "karta"]],
    extra: [],
  },
  teckning: {
    namn: "Rita albumomslag",
    perLat: [],
    extra: [["teckning", "Er teckning", "teckning"]],
    // Förslag på uppgift. Spelledaren kan skriva en egen i varje runda.
    uppgift: "Rita ett eget albumomslag, så coolt ni kan.",
  },
  // Har inga fasta fält. Reglerna finns i album.js.
  album: { namn: "Rabbla album", instruktion: "Skriv så många album ni kan av:", perLat: [], extra: [] },
};

// Rundtyper där spelledaren skriver en fråga till varje låt.
export const harFragor = (runda) => runda.typ === "fraga" || runda.typ === "plats";

// Delar upp rundan i grupper med fält: en grupp per låt och en för extrafält.
// Fältens nycklar blir t.ex. "lat1_titel" och är samma i svar, facit och rättning.
export function grupper(runda) {
  const typ = RUNDTYPER[runda.typ];
  const lista = [];
  for (let i = 1; typ.perLat.length && i <= runda.antal; i++) {
    lista.push({
      rubrik: "Låt " + i,
      fraga: harFragor(runda) ? runda.fragor?.["lat" + i] || "" : "",
      falt: typ.perLat.map(([namn, etikett, sort]) =>
        ({ nyckel: `lat${i}_${namn}`, etikett, sort })),
    });
  }
  if (typ.extra.length) {
    lista.push({
      rubrik: "Hela rundan",
      fraga: runda.typ === "teckning" ? runda.uppgift || typ.uppgift : "",
      falt: typ.extra.map(([nyckel, etikett, sort]) => ({ nyckel, etikett, sort })),
    });
  }
  return lista;
}

export const allaFalt = (runda) => grupper(runda).flatMap((g) => g.falt);

// Kort beskrivning för spelledaren.
export function beskrivning(runda) {
  if (runda.typ === "album") return `Rabbla album: ${artistnamn(runda)}, ${runda.tid} sekunder`;
  if (runda.typ === "teckning") return RUNDTYPER.teckning.namn;
  return `${RUNDTYPER[runda.typ].namn}, ${runda.antal} ${runda.antal === 1 ? "låt" : "låtar"}`;
}

// Rundorna som hör till ett quiz, i spelordning.
export const rundorI = (quizId, rundor) =>
  Object.entries(rundor).map(([id, r]) => ({ id, ...r }))
    .filter((r) => r.quiz === quizId)
    .sort((a, b) => a.ordning - b.ordning);
