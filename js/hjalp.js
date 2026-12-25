// Små hjälpfunktioner som båda sidorna använder.
import { glorp } from "./glorp.js";

// Visar ett rött felmeddelande högst upp på sidan. Tom text döljer det.
export function visaFel(text) {
  const ruta = document.getElementById("fel");
  ruta.textContent = text;
  ruta.hidden = !text;
}

// Alla oväntade fel visas på sidan, så att de går att se även på mobilen.
window.addEventListener("error", (e) => visaFel("Något gick fel: " + e.message));
window.addEventListener("unhandledrejection", (e) =>
  visaFel("Något gick fel: " + (e.reason?.message || e.reason)));

// Skapar ett HTML-element. Exempel:
//   el("button", { class: "ljus", onclick: spara }, "Spara")
export function el(tagg, egenskaper = {}, ...innehall) {
  const element = document.createElement(tagg);
  for (const [namn, varde] of Object.entries(egenskaper)) {
    if (namn === "class") element.className = varde;
    else element[namn] = varde;
  }
  element.append(...innehall.flat(Infinity).filter((x) => x !== null && x !== undefined));
  return element;
}

// Byter ut allt innehåll på sidan.
export function rita(...innehall) {
  document.getElementById("app").replaceChildren(...innehall.flat(Infinity).filter(Boolean));
}

// En knapp som måste tryckas två gånger, för saker som inte går att ångra.
export function sakerKnapp(text, gor, fraga = "Säker? Tryck igen") {
  const knapp = el("button", { type: "button", class: "fara" }, text);
  let redo = false;
  knapp.onclick = () => {
    if (redo) return gor();
    redo = true;
    knapp.textContent = fraga;
    setTimeout(() => { redo = false; knapp.textContent = text; }, 4000);
  };
  return knapp;
}

// 3.3 blir "3,3".
export const visaPoang = (poang) => String(poang).replace(".", ",");

// Visar sekunderna som är kvar i ett element och kör klar() när tiden är ute.
// Slutar av sig själv när elementet inte längre finns på sidan.
export function nedrakning(ruta, slut, nu, klar = () => {}) {
  function visa() {
    const kvar = Math.max(0, Math.ceil((slut - nu()) / 1000));
    ruta.textContent = kvar ? `${kvar} sekunder kvar` : "Tiden är slut";
    return kvar;
  }
  visa();
  const timer = setInterval(() => {
    if (!ruta.isConnected) clearInterval(timer);
    else if (!visa()) { clearInterval(timer); klar(); }
  }, 200);
}

// Lagen med poäng och plats, högst poäng först. Lika poäng ger samma plats.
// poang är t.ex. { lagId: 5 }.
export function placeringar(lag, poang) {
  const lista = Object.entries(lag)
    .map(([id, l]) => ({ ...l, id, poang: Math.round((poang[id] || 0) * 10) / 10 }))
    .sort((a, b) => b.poang - a.poang);
  for (const l of lista) l.plats = 1 + lista.filter((x) => x.poang > l.poang).length;
  return lista;
}

// En rad i ställningen, med lagets egen Glorp.
export const stallningsrad = (l) => el("li", { value: l.plats },
  el("span", { class: "plats" }, String(l.plats)), glorp(l),
  el("span", { class: "lagnamn" }, l.namn), el("strong", {}, `${visaPoang(l.poang)} p`));

export const stallningslista = (lag, poang) =>
  el("ol", { class: "stallning" }, placeringar(lag, poang).map(stallningsrad));

// Glorp med en pratbubbla.
export const glorpSager = (text, min, lag) =>
  el("div", { class: "prat" }, glorp(lag, min), el("p", { class: "bubbla" }, text));

// Raden högst upp på sidan: en Glorp, en text och något till höger.
export function ritaTopp(lag, text, hoger = "") {
  document.getElementById("topp").replaceChildren(
    glorp(lag), el("strong", {}, text), el("span", {}, hoger));
}
