// Deltagarsidan: gå med, svara på den öppna rundan och se resultat.
import { el, rita, stallningslista } from "./hjalp.js";
import { lyssna, las, spara, nyttId } from "./databas.js";
import { grupper, sorterade } from "./rundor.js";

let rundor, lag, visat;                          // fylls på från databasen
let lagId = localStorage.getItem("lagId");       // mobilen kommer ihåg sitt lag
let visarNu = "";                                // vad som är ritat just nu
let osparat = null;                              // { rundaId, svar } som väntar på att sparas
let timer;

lyssna("rundor", (d) => { rundor = d; uppdatera(); });
lyssna("lag", (d) => { lag = d; uppdatera(); });
lyssna("visat", (d) => { visat = d; uppdatera(); });

// Väljer vad som ska visas.
function uppdatera() {
  if (!rundor || !lag || !visat) return;         // allt har inte laddats än
  const oppen = sorterade(rundor).find((r) => r.status === "oppen");

  // Rundan stängdes eller byttes: spara det sista som skrevs.
  if (osparat && osparat.rundaId !== oppen?.id) sparaSvar();

  if (!lag[lagId]) return ritaOmNytt("gamed", ritaGaMed);
  if (oppen) {
    // Ritas bara om när rundan ändras, annars försvinner det man håller på att skriva.
    return ritaOmNytt("runda" + JSON.stringify(oppen), () => ritaRunda(oppen));
  }
  ritaOmNytt("vanta" + JSON.stringify([rundor, lag, visat]), ritaVanta);
}

function ritaOmNytt(nyckel, ritare) {
  if (visarNu === nyckel) return;
  visarNu = nyckel;
  ritare();
}

// ---------- Gå med ----------

function ritaGaMed() {
  const falt = el("input", { id: "lagnamn", maxLength: 40, required: true, autocomplete: "off" });
  const svar = el("div");

  function gaMed(id, namn) {
    lagId = id;
    localStorage.setItem("lagId", id);
    return spara({ [`lag/${id}/namn`]: namn });
  }

  function skicka(e) {
    e.preventDefault();
    const namn = falt.value.trim();
    if (!namn) return;
    const finns = Object.entries(lag).find(([, l]) => l.namn.toLowerCase() === namn.toLowerCase());
    if (!finns) return gaMed(nyttId(), namn);
    svar.replaceChildren(
      el("p", {}, `${finns[1].namn} är redan med. Är det ni?`),
      el("button", { type: "button", class: "ljus", onclick: () => gaMed(finns[0], finns[1].namn) },
        "Ja, fortsätt som " + finns[1].namn),
      el("p", { class: "svag" }, "Annars väljer ni ett annat namn."));
  }

  rita(
    el("h1", {}, "Gå med i quizet"),
    el("form", { class: "kort", onsubmit: skicka },
      el("label", {}, "Lagets namn", falt),
      el("button", { class: "stor" }, "Gå med"),
      svar),
    el("p", {}, el("a", { href: "index.html" }, "Till startsidan")));
}

// ---------- Svara på en runda ----------

async function ritaRunda(runda) {
  const min = visarNu;
  rita(el("p", {}, "Laddar rundan …"));
  const [svar, klar] = await Promise.all([
    las(`svar/${runda.id}/${lagId}`), las(`klar/${runda.id}/${lagId}`)]);
  if (visarNu !== min) return;                   // något annat visas redan

  const status = el("p", { class: "svag", id: "status" },
    klar === true ? "Inskickat. Ni kan ändra tills rundan stängs." : "Svaren sparas medan ni skriver.");

  function andrat(nyckel, text) {
    svar[nyckel] = text;
    osparat = { rundaId: runda.id, svar };
    status.textContent = "Sparar …";
    clearTimeout(timer);
    timer = setTimeout(async () => {
      await sparaSvar();
      if (!osparat) status.textContent = "Sparat. Ni kan ändra tills rundan stängs.";
    }, 500);
  }

  async function skickaIn(e) {
    e.preventDefault();
    await sparaSvar();
    await spara({ [`klar/${runda.id}/${lagId}`]: true });
    status.textContent = "Inskickat. Ni kan ändra tills rundan stängs.";
  }

  rita(
    el("p", { class: "svag" }, lag[lagId].namn),
    el("h1", {}, runda.namn),
    el("form", { onsubmit: skickaIn },
      grupper(runda).map((g) => el("section", { class: "kort" },
        el("h3", {}, g.rubrik),
        g.fraga ? el("p", {}, g.fraga) : null,
        g.falt.map((f) => el("label", {}, f.etikett,
          el("input", {
            name: f.nyckel, value: svar[f.nyckel] || "", maxLength: 200,
            autocomplete: "off", spellcheck: false,
            oninput: (e) => andrat(f.nyckel, e.target.value),
          }))))),
      el("button", { class: "stor" }, "Skicka in"),
      status));
}

function sparaSvar() {
  clearTimeout(timer);
  if (!osparat) return Promise.resolve();
  const { rundaId, svar } = osparat;
  osparat = null;
  return spara({ [`svar/${rundaId}/${lagId}`]: { ...svar } });
}

// Spara direkt om man byter app eller låser mobilen.
document.addEventListener("visibilitychange", () => { if (document.hidden) sparaSvar(); });

// ---------- Vänta och se resultat ----------

async function ritaVanta() {
  const min = visarNu;
  const visade = sorterade(rundor).filter((r) => visat[r.id]);
  const summa = {};
  for (const r of visade) {
    for (const [id, p] of Object.entries(visat[r.id].poang || {})) summa[id] = (summa[id] || 0) + p;
  }
  // Lagets egna svar visas bredvid facit.
  const minaSvar = await Promise.all(visade.map((r) => las(`svar/${r.id}/${lagId}`)));
  if (visarNu !== min) return;

  rita(
    el("p", { class: "svag" }, lag[lagId].namn),
    el("h1", {}, "Vänta på nästa runda"),
    el("p", {}, "Rundan visas här när spelledaren öppnar den."),
    visade.length ? [el("h2", {}, "Ställning"), stallningslista(lag, summa)] : null,
    visade.map((r, i) => ritaFacit(r, visat[r.id], minaSvar[i])).reverse());
}

function ritaFacit(runda, resultat, svar) {
  const ratt = resultat.ratt?.[lagId] || {};
  return el("details", { class: "kort" },
    el("summary", {}, `Facit: ${runda.namn} (${resultat.poang?.[lagId] || 0} p)`),
    grupper(runda).map((g) => el("div", {},
      el("h2", {}, g.rubrik),
      g.fraga ? el("p", {}, g.fraga) : null,
      g.falt.map((f) => el("div", { class: "svar" },
        el("div", { class: "svag" }, f.etikett),
        el("div", {}, resultat.facit?.[f.nyckel] || "–"),
        el("div", { class: ratt[f.nyckel] ? "gron" : "rod" },
          `${ratt[f.nyckel] ? "✓" : "✗"} Ert svar: ${svar[f.nyckel] || "inget"}`))))));
}
