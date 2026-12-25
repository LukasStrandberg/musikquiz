// Automatisk rättning. Spelledaren kan alltid ändra resultatet.
import { allaFalt } from "./rundor.js";
import { platspoang } from "./karta.js";

// Gör texter jämförbara: små bokstäver, inga accenter eller skiljetecken,
// "&" räknas som "and"/"och" och "The" i början spelar ingen roll.
export function forenkla(text) {
  return text.toLowerCase()
    .normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/&/g, " and ")
    .replace(/['’`´]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\boch\b/g, "and")
    .trim()
    .replace(/^the /, "");
}

// Hur många bokstäver som skiljer två texter (Levenshtein-avstånd).
function avstand(a, b) {
  let rad = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const ny = [i];
    for (let j = 1; j <= b.length; j++) {
      ny[j] = Math.min(rad[j] + 1, ny[j - 1] + 1, rad[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    rad = ny;
  }
  return rad[b.length];
}

function liknar(svar, facit) {
  const a = forenkla(svar);
  const b = forenkla(facit);
  if (!a || !b) return svar.trim() !== "" && svar.trim() === facit.trim();
  // Siffror måste stämma helt, så att 1998 inte godkänns för 1999.
  const siffror = (t) => (t.match(/\p{N}+/gu) || []).join(" ");
  if (siffror(a) !== siffror(b)) return false;
  const tillatna = b.length < 4 ? 0 : b.length < 8 ? 1 : 2;
  return avstand(a.replaceAll(" ", ""), b.replaceAll(" ", "")) <= tillatna;
}

// true = rätt. Flera godkända svar i facit skrivs med semikolon emellan.
// Text inom parentes i facit får utelämnas.
export function arRatt(svar = "", facit = "") {
  return facit.split(";").some((f) =>
    liknar(svar, f) || liknar(svar, f.replace(/\([^)]*\)/g, " ")));
}

// Rättar ett lags runda. beslut är spelledarens egna ändringar.
// Ger poäng per fält, t.ex. { lat1_titel: 1, lat1_artist: 0, lat1_plats: 3 }.
export function rattaLag(runda, facit = {}, svar = {}, beslut = {}) {
  return Object.fromEntries(allaFalt(runda).map(({ nyckel, sort }) => {
    const auto = sort === "teckning" ? 0         // bara spelledaren ger poäng
      : sort === "karta" ? platspoang(svar[nyckel], facit[nyckel])
        : arRatt(svar[nyckel], facit[nyckel]);
    return [nyckel, Number(beslut[nyckel] ?? auto)];
  }));
}

export const summera = (rattat) => Object.values(rattat).reduce((summa, p) => summa + p, 0);
