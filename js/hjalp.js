// Små hjälpfunktioner som båda sidorna använder.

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
  element.append(...innehall.flat().filter((x) => x !== null && x !== undefined));
  return element;
}

// Byter ut allt innehåll på sidan.
export function rita(...innehall) {
  document.getElementById("app").replaceChildren(...innehall.flat().filter(Boolean));
}

// En knapp som måste tryckas två gånger, för saker som inte går att ångra.
export function sakerKnapp(text, gor) {
  const knapp = el("button", { type: "button", class: "fara" }, text);
  let redo = false;
  knapp.onclick = () => {
    if (redo) return gor();
    redo = true;
    knapp.textContent = "Säker? Tryck igen";
    setTimeout(() => { redo = false; knapp.textContent = text; }, 4000);
  };
  return knapp;
}

// Ställningen som lista, högst poäng först. poang är t.ex. { lagId: 5 }.
export function stallningslista(lag, poang) {
  const rader = Object.entries(lag)
    .map(([id, l]) => ({ namn: l.namn, poang: poang[id] || 0 }))
    .sort((a, b) => b.poang - a.poang);
  return el("ol", { class: "stallning" },
    rader.map((r) => el("li", {}, `${r.namn}: ${r.poang} p`)));
}
