// Det Glorp säger. Lägg till, ändra eller ta bort rader som du vill,
// men behåll minst en rad i varje lista.
const REPLIKER = {
  ejstartat: [
    "Liften har inte öppnat än.",
    "Glorp vallar skidorna. Det tar den tid det tar.",
  ],
  vanta: [
    "Glorp värmer upp. Det borde ni också.",
    "Pisten är preparerad. Snart kör vi.",
    "Glorp sitter fast i liften. Strax tillbaka.",
    "Glorp har redan bestämt vem som vinner.",
    "Glorp ser er. Lägg undan Shazam.",
  ],
  nojd: [
    "Glorp är imponerad. Lite.",
    "Det satt som en nyvallad skida.",
    "Svart pist, inga fall.",
    "Glorp nickar långsamt.",
    "Glorp hade svarat likadant. Nästan.",
  ],
  besviken: [
    "Glorp har hört bättre gissningar.",
    "Ni föll redan i barnbacken.",
    "Någon glömde visst att valla.",
    "Glorp låtsas att han inte såg det där.",
    "Det är aldrig för tidigt för after ski.",
  ],
  vinst: [
    "Guld! Glorp trodde på er hela tiden. Säger han nu.",
    "Glorp bugar. Ni får åka först i liften i morgon.",
  ],
  forlust: [
    "Glorp bjuder på tröstchoklad med grädde.",
    "Ni vann inte, men ni kom hela vägen ner.",
  ],
};

// Väljer en replik. Samma nyckel ger alltid samma replik, så att den inte
// byts ut varje gång sidan ritas om.
export function replik(sort, nyckel) {
  let tal = 0;
  for (const tecken of nyckel) tal = (tal * 31 + tecken.charCodeAt(0)) >>> 0;
  return REPLIKER[sort][tal % REPLIKER[sort].length];
}
