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

// Lagen med poäng och plats, högst poäng först. Lika poäng ger samma plats.
// poang är t.ex. { lagId: 5 }.
export function placeringar(lag, poang) {
  const lista = Object.entries(lag)
    .map(([id, l]) => ({ id, namn: l.namn, poang: poang[id] || 0 }))
    .sort((a, b) => b.poang - a.poang);
  for (const l of lista) l.plats = 1 + lista.filter((x) => x.poang > l.poang).length;
  return lista;
}

export function stallningslista(lag, poang) {
  return el("ol", { class: "stallning" },
    placeringar(lag, poang).map((l) => el("li", { value: l.plats }, `${l.namn}: ${l.poang} p`)));
}
