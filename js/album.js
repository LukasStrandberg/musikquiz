// Rundtypen "Rabbla album": artisternas album, rättning och poäng.
//
// Lägga till ett album: skriv en ny rad under artisten. Andra godkända
// skrivsätt skrivs efter semikolon. Det första namnet visas i facit.
// Lägga till en artist: kopiera ett helt block och ge det en egen nyckel.
//
// Listorna har studioalbum, samarbetsalbum, samlingar och kända mixtapes (dec 2026).
import { arRatt, forenkla } from "./rattning.js";

export const ARTISTER = {
  kanye: {
    namn: "Kanye West",
    album: [
      "The College Dropout",
      "Late Registration",
      "Graduation",
      "808s & Heartbreak",
      "My Beautiful Dark Twisted Fantasy; MBDTF",
      "Watch the Throne",
      "Cruel Summer",
      "Yeezus",
      "The Life of Pablo; TLOP",
      "Ye",
      "Kids See Ghosts",
      "Jesus Is King",
      "Donda",
      "Donda 2",
      "Vultures 1; Vultures",
      "Vultures 2",
      "Bully",
    ],
  },
  eminem: {
    namn: "Eminem",
    album: [
      "Infinite",
      "The Slim Shady LP",
      "The Marshall Mathers LP; MMLP",
      "The Eminem Show",
      "Encore",
      "Curtain Call: The Hits; Curtain Call",
      "Eminem Presents: The Re-Up; The Re-Up",
      "Relapse",
      "Recovery",
      "Hell: The Sequel; Bad Meets Evil",
      "The Marshall Mathers LP 2; MMLP2; Marshall Mathers 2",
      "Revival",
      "Kamikaze",
      "Music to Be Murdered By",
      "Curtain Call 2",
      "The Death of Slim Shady (Coup de Grâce)",
    ],
  },
  drake: {
    namn: "Drake",
    album: [
      "Room for Improvement",
      "Comeback Season",
      "So Far Gone",
      "Thank Me Later",
      "Take Care",
      "Nothing Was the Same; NWTS",
      "If You're Reading This It's Too Late; If You're Reading This; IYRTITL",
      "What a Time to Be Alive",
      "Views",
      "More Life",
      "Scorpion",
      "Care Package",
      "Dark Lane Demo Tapes",
      "Certified Lover Boy; CLB",
      "Honestly, Nevermind",
      "Her Loss",
      "For All the Dogs",
      "Some Sexy Songs 4 U; $ome $exy $ongs 4 U; Some Sexy Songs; Some Sexy Songs for You",
      "Iceman",
      "Maid of Honour",
      "Habibti",
    ],
  },
  kendrick: {
    namn: "Kendrick Lamar",
    album: [
      "Overly Dedicated",
      "Section.80",
      "Good Kid, M.A.A.D City; GKMC; Good Kid",
      "To Pimp a Butterfly; TPAB",
      "Untitled Unmastered",
      "Damn",
      "Black Panther: The Album; Black Panther",
      "Mr. Morale & the Big Steppers; Mr. Morale",
      "GNX",
    ],
  },
  postmalone: {
    namn: "Post Malone",
    album: [
      "August 26th; August 26",
      "Stoney",
      "Beerbongs & Bentleys",
      "Hollywood's Bleeding",
      "Twelve Carat Toothache; 12 Carat Toothache",
      "Austin",
      "F-1 Trillion",
    ],
  },
  travis: {
    namn: "Travis Scott",
    album: [
      "Owl Pharaoh",
      "Days Before Rodeo",
      "Rodeo",
      "Birds in the Trap Sing McKnight; Birds in the Trap",
      "Huncho Jack, Jack Huncho; Huncho Jack",
      "Astroworld",
      "JackBoys",
      "Utopia",
      "JackBoys 2",
    ],
  },
};

export const albumnamn = (rad) => rad.split(";")[0];

export const artistnamn = (runda) =>
  (runda.artister || []).map((nyckel) => ARTISTER[nyckel].namn).join(", ");

// Rättar ett lags gissningar (en per rad). Samma album ger bara rätt en gång.
// beslut är spelledarens egna ändringar.
// Ger t.ex. [{ text: "yeezus", nyckel: "yeezus", ratt: true, dubblett: false }].
// dubblett betyder att albumet redan är med, fast med en annan stavning.
export function rattaAlbum(runda, text = "", beslut = {}) {
  const allaAlbum = (runda.artister || []).flatMap((nyckel) => ARTISTER[nyckel].album);
  const tagna = new Set();
  const lista = new Map();
  for (const gissning of text.split("\n")) {
    const nyckel = forenkla(gissning);
    if (!nyckel || lista.has(nyckel)) continue;
    const album = allaAlbum.find((a) => arRatt(gissning, a));
    const dubblett = tagna.has(album);
    const auto = album !== undefined && !dubblett;
    if (auto) tagna.add(album);
    lista.set(nyckel, { text: gissning.trim(), nyckel, ratt: beslut[nyckel] ?? auto, dubblett });
  }
  return [...lista.values()];
}

// Delar ut totalt 10 poäng efter placering bland lagen som har minst ett rätt.
// Med tre lag väger platserna 3, 2 och 1, vilket ger 5, 3,3 och 1,7 poäng.
// Lag som ligger lika delar lika på sina platser.
// antal är t.ex. { lagId: 7 }.
export function fordelaPoang(antal) {
  const med = Object.keys(antal).filter((id) => antal[id] > 0);
  const summaVikter = (med.length * (med.length + 1)) / 2;
  return Object.fromEntries(Object.keys(antal).map((id) => {
    if (!antal[id]) return [id, 0];
    const fore = med.filter((x) => antal[x] > antal[id]).length;
    const lika = med.filter((x) => antal[x] === antal[id]).length;
    const vikt = med.length - fore - (lika - 1) / 2;
    return [id, Math.round((100 * vikt) / summaVikter) / 10];
  }));
}
