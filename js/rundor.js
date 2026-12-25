// Rundtyperna och deras regler. En ny enkel rundtyp läggs till här.
//
// perLat: fälten som ska fyllas i för varje låt
// extra:  fält som bara finns en gång i rundan

import { artistnamn } from "./album.js";

export const RUNDTYPER = {
  kategori: {
    namn: "Kategori",
    perLat: [["titel", "Låtnamn"], ["artist", "Artist"]],
    extra: [["koppling", "Vad kopplar ihop låtarna?"]],
  },
  sample: {
    namn: "Sample",
    perLat: [
      ["titel", "Låtnamn"], ["artist", "Artist"],
      ["titel2", "Relaterad låt (samplad eller samplar)"], ["artist2", "Artist till relaterad låt"],
    ],
    extra: [],
  },
  fraga: {
    namn: "Fråga per låt",
    perLat: [["titel", "Låtnamn"], ["artist", "Artist"], ["svar", "Svar på frågan"]],
    extra: [],
  },
  // "karta" betyder att svaret är en pin i stället för text, se karta.js.
  plats: {
    namn: "Plats på karta",
    perLat: [["titel", "Låtnamn"], ["artist", "Artist"], ["plats", "Plats på kartan", "karta"]],
    extra: [],
  },
  // Har inga fasta fält. Reglerna finns i album.js.
  album: { namn: "Rabbla album", perLat: [], extra: [] },
};

// Rundtyper där spelledaren skriver en fråga till varje låt.
export const harFragor = (runda) => runda.typ === "fraga" || runda.typ === "plats";

// Delar upp rundan i grupper med fält: en grupp per låt och en för extrafält.
// Fältens nycklar blir t.ex. "lat1_titel" och är samma i svar, facit och rättning.
export function grupper(runda) {
  if (runda.typ === "album") return [];
  const typ = RUNDTYPER[runda.typ];
  const lista = [];
  for (let i = 1; i <= runda.antal; i++) {
    lista.push({
      rubrik: "Låt " + i,
      fraga: harFragor(runda) ? runda.fragor?.["lat" + i] || "" : "",
      falt: typ.perLat.map(([namn, etikett, sort]) =>
        ({ nyckel: `lat${i}_${namn}`, etikett, karta: sort === "karta" })),
    });
  }
  if (typ.extra.length) {
    lista.push({
      rubrik: "Hela rundan",
      fraga: "",
      falt: typ.extra.map(([nyckel, etikett]) => ({ nyckel, etikett })),
    });
  }
  return lista;
}

export const allaFalt = (runda) => grupper(runda).flatMap((g) => g.falt);

// Kort beskrivning för spelledaren.
export function beskrivning(runda) {
  if (runda.typ === "album") return `Rabbla album: ${artistnamn(runda)}, ${runda.tid} sekunder`;
  return `${RUNDTYPER[runda.typ].namn}, ${runda.antal} ${runda.antal === 1 ? "låt" : "låtar"}`;
}

// Rundorna som hör till ett quiz, i spelordning.
export const rundorI = (quizId, rundor) =>
  Object.entries(rundor).map(([id, r]) => ({ id, ...r }))
    .filter((r) => r.quiz === quizId)
    .sort((a, b) => a.ordning - b.ordning);
