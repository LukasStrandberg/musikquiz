// Deltagarsidan: gå med, svara på den öppna rundan och se resultatet.
import {
  el, rita, ritaTopp, placeringar, stallningslista, stallningsrad, glorpSager, visaPoang, nedrakning,
} from "./hjalp.js";
import { glorp, FARGER, SAKER } from "./glorp.js";
import { replik } from "./repliker.js";
import { konfetti } from "./konfetti.js";
import { lyssna, las, spara, nyttId, nu } from "./databas.js";
import { grupper, rundorI } from "./rundor.js";
import { ARTISTER, albumnamn, artistnamn, rattaAlbum } from "./album.js";
import { valjPlats, visaPlatser, avstandText } from "./karta.js";
import { ritYta, visaTeckning } from "./teckning.js";
import { forenkla } from "./rattning.js";

let aktivt, rundor, lag, visat, storskarm;       // fylls på från databasen
let lagId = localStorage.getItem("lagId");       // mobilen kommer ihåg sitt lag
let visarNu = "";                                // vad som är ritat just nu
let osparat = null;                              // { rundaId, svar } som väntar på att sparas
let timer;

lyssna("aktivt", (d) => { aktivt = d; uppdatera(); });
lyssna("storskarm", (d) => { storskarm = d; uppdatera(); });
lyssna("rundor", (d) => { rundor = d; uppdatera(); });
lyssna("lag", (d) => { lag = d; uppdatera(); });
lyssna("visat", (d) => { visat = d; uppdatera(); });

// Väljer vad som ska visas.
function uppdatera() {
  if (!aktivt || !rundor || !lag || !visat || !storskarm) return;   // allt har inte laddats än
  const alla = aktivt.status === "pagar" ? rundorI(aktivt.quiz, rundor) : [];
  const oppen = alla.find((r) => r.status === "oppen");

  // Rundan stängdes eller byttes: spara det sista som skrevs.
  if (osparat && osparat.rundaId !== oppen?.id) sparaSvar();

  ritaTopp(lag[lagId], lag[lagId]?.namn || "Glorpster",
    oppen ? `Runda ${alla.indexOf(oppen) + 1} av ${alla.length}` : "");

  if (!aktivt.status) return ritaOmNytt("ejstartat", ritaEjStartat);
  if (aktivt.status === "avslutat") {
    // Storskärmen har prisutdelningen, så avslöja inget på mobilen före den.
    const pagarDar = Object.keys(storskarm).length && !aktivt.prisutdelat;
    if (pagarDar && localStorage.getItem("prisutdelning") !== spelnyckel()) {
      return ritaOmNytt("titta", ritaTitta);
    }
    return ritaOmNytt("slut" + JSON.stringify([aktivt, lag, visat]), ritaSlut);
  }
  if (!lag[lagId]) return ritaOmNytt("gamed" + aktivt.quiz, ritaGaMed);
  if (oppen) {
    // Ritas bara om när rundan ändras, annars försvinner det man håller på att skriva.
    return ritaOmNytt("runda" + JSON.stringify(oppen), () => (oppen.typ === "album" ? ritaAlbumrunda(oppen) : ritaRunda(oppen)));
  }
  ritaOmNytt("vanta" + JSON.stringify([rundor, lag, visat]), ritaVanta);
}

function ritaOmNytt(nyckel, ritare) {
  if (visarNu === nyckel) return;
  visarNu = nyckel;
  ritare();
}

// Olika för varje gång ett quiz avslutas, så att prisutdelningen visas en gång.
const spelnyckel = () => `${aktivt.quiz} ${aktivt.avslutad}`;

function ritaTitta() {
  rita(
    el("h1", {}, "Titta på storskärmen!"),
    glorpSager("Trumvirvel, tack.", "misstanksam", lag[lagId]),
    el("p", {}, "Resultatet kommer hit när prisutdelningen är klar."));
}

function ritaEjStartat() {
  rita(
    el("h1", {}, "Quizet har inte startat"),
    glorpSager(replik("ejstartat", "")),
    el("p", {}, "Vänta här. Sidan ändras av sig själv när spelledaren startar."),
    el("p", {}, el("a", { href: "index.html" }, "Till startsidan")));
}

// ---------- Gå med ----------

const slumpa = (alternativ) => {
  const nycklar = Object.keys(alternativ);
  return nycklar[Math.floor(Math.random() * nycklar.length)];
};

function ritaGaMed() {
  const falt = el("input", { id: "lagnamn", maxLength: 40, required: true, autocomplete: "off" });
  const svar = el("div");
  const utseende = { farg: slumpa(FARGER), sak: slumpa(SAKER) };
  const bild = el("div", { class: "forhandsbild" });
  const visaBild = () => bild.replaceChildren(glorp(utseende));

  // Runda knappar där en i taget är vald.
  const val = (rubrik, namn, alternativ, innehall) => el("fieldset", { class: "val val-" + namn },
    el("legend", {}, rubrik),
    el("div", { class: "rad" }, Object.keys(alternativ).map((nyckel) => {
      const etikett = el("label", { title: innehall(nyckel).namn },
        el("input", {
          type: "radio", name: namn, value: nyckel, checked: utseende[namn] === nyckel,
          onchange: () => { utseende[namn] = nyckel; visaBild(); },
        }), innehall(nyckel).bild, namn === "sak" ? innehall(nyckel).namn : null);
      etikett.firstChild.setAttribute("aria-label", innehall(nyckel).namn);
      return etikett;
    })));
  const fargprov = (nyckel) => {
    const bild = el("span", { class: "fargprov" });
    bild.style.background = FARGER[nyckel][1];
    return { namn: FARGER[nyckel][0], bild };
  };
  const sakprov = (nyckel) => ({ namn: SAKER[nyckel].namn, bild: glorp({ sak: nyckel }) });
  visaBild();

  function gaMed(id, lagdata) {
    lagId = id;
    localStorage.setItem("lagId", id);
    return spara({ [`lag/${id}`]: lagdata });
  }

  function skicka(e) {
    e.preventDefault();
    const namn = falt.value.trim();
    if (!namn) return;
    const finns = Object.entries(lag).find(([, l]) => l.namn.toLowerCase() === namn.toLowerCase());
    if (!finns) return gaMed(nyttId(), { namn, ...utseende });
    svar.replaceChildren(
      el("p", {}, `${finns[1].namn} är redan med. Är det ni?`),
      el("button", { type: "button", class: "ljus", onclick: () => gaMed(finns[0], finns[1]) },
        "Ja, fortsätt som " + finns[1].namn),
      el("p", { class: "svag" }, "Annars väljer ni ett annat namn."));
  }

  rita(
    el("h1", {}, "Gå med i " + aktivt.namn),
    el("form", { class: "kort", onsubmit: skicka },
      el("label", {}, "Lagets namn", falt),
      el("h2", {}, "Er Glorp"),
      bild,
      val("Färg", "farg", FARGER, fargprov),
      val("Utrustning", "sak", SAKER, sakprov),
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
    el("h1", {}, runda.namn),
    el("form", { onsubmit: skickaIn },
      grupper(runda).map((g) => el("section", { class: "kort" },
        el("h3", {}, g.rubrik),
        g.fraga ? el("p", {}, g.fraga) : null,
        g.falt.map((f) => f.sort === "karta" ? [
          el("p", {}, f.etikett),
          valjPlats(svar[f.nyckel], (plats) => andrat(f.nyckel, plats), true),
        ] : f.sort === "teckning" ? ritYta(svar[f.nyckel], (text) => andrat(f.nyckel, text)) : el("label", {}, f.etikett,
          el("input", {
            name: f.nyckel, value: svar[f.nyckel] || "", maxLength: 200,
            autocomplete: "off", spellcheck: false,
            oninput: (e) => andrat(f.nyckel, e.target.value),
          }))))),
      el("button", { class: "stor" }, "Skicka in"),
      status));
}

// ---------- Rabbla album ----------

async function ritaAlbumrunda(runda) {
  const min = visarNu;
  rita(el("p", {}, "Laddar rundan …"));
  const svar = await las(`svar/${runda.id}/${lagId}`);
  if (visarNu !== min) return;

  const gissningar = svar.album ? svar.album.split("\n") : [];
  const falt = el("input", {
    name: "gissning", maxLength: 100, autocomplete: "off", spellcheck: false, enterKeyHint: "send",
    oninput: noteraSvar,
  });
  const lista = el("ul", { class: "gissningar" });
  const klocka = el("p", { class: "klocka" });
  const formular = el("form", { class: "kort", onsubmit: laggTill },
    el("label", {}, "Skriv ett album i taget", falt),
    el("button", { class: "stor" }, "Lägg till"));
  const slut = runda.startad + runda.tid * 1000;

  // Det som står i fältet räknas med, även om man inte hann trycka på Lägg till.
  function noteraSvar() {
    const alla = [...gissningar, falt.value.trim()].filter(Boolean);
    osparat = { rundaId: runda.id, svar: { album: alla.join("\n") } };
  }

  function laggTill(e) {
    e?.preventDefault();
    const text = falt.value.trim();
    const finns = gissningar.some((g) => forenkla(g) === forenkla(text));
    if (text && !finns) gissningar.push(text);
    falt.value = "";
    noteraSvar();
    sparaSvar();
    ritaLista();
    falt.focus();                                // tangentbordet ska vara kvar
  }

  // Svaren rättas direkt i listan, med det senaste överst.
  function ritaLista() {
    lista.replaceChildren(...rattaAlbum(runda, gissningar.join("\n")).map((g) =>
      el("li", { class: g.ratt ? "gron" : g.dubblett ? "svag" : "rod" },
        `${g.ratt ? "✓" : g.dubblett ? "–" : "✗"} ${g.text}${g.dubblett ? " (har ni redan)" : ""}`)).reverse());
  }

  function tidenUte() {
    if (falt.value.trim()) laggTill();
    formular.hidden = true;
    spara({ [`klar/${runda.id}/${lagId}`]: true });
  }

  ritaLista();
  rita(
    el("h1", {}, runda.namn),
    el("p", {}, "Skriv så många album ni kan av:"),
    el("p", { class: "artister" }, artistnamn(runda)),
    klocka,
    formular,
    lista);
  nedrakning(klocka, slut, nu, tidenUte);
  if (nu() >= slut) formular.hidden = true;
  else falt.focus();
}

function sparaSvar() {
  clearTimeout(timer);
  if (!osparat) return Promise.resolve();
  const { rundaId, svar } = osparat;
  osparat = null;
  if (!lag[lagId]) return Promise.resolve();     // ett nytt quiz har startat
  return spara({ [`svar/${rundaId}/${lagId}`]: { ...svar } });
}

// Spara direkt om man byter app eller låser mobilen.
document.addEventListener("visibilitychange", () => { if (document.hidden) sparaSvar(); });

// ---------- Vänta och se resultat ----------

async function ritaVanta() {
  const min = visarNu;
  const { summa, facit } = await hamtaResultat();
  if (visarNu !== min) return;

  // Glorp är nöjd om laget klarade senaste rundan minst lika bra som snittet.
  const senaste = rundorI(aktivt.quiz, rundor).filter((r) => visat[r.id]).at(-1);
  const poang = Object.values(visat[senaste?.id]?.poang || {});
  const mina = visat[senaste?.id]?.poang?.[lagId] || 0;
  const humor = mina > 0 && mina >= poang.reduce((a, b) => a + b, 0) / poang.length ? "nojd" : "besviken";

  rita(
    el("h1", {}, facit.length ? "Vänta på nästa runda" : "Ni är med!"),
    facit.length
      ? glorpSager(replik(humor, lagId + senaste.id), humor, lag[lagId])
      : glorpSager(replik("vanta", lagId), "misstanksam", lag[lagId]),
    el("p", {}, "Rundan visas här när spelledaren öppnar den."),
    facit.length
      ? [el("h2", {}, "Ställning"), stallningslista(lag, summa)]
      : [el("h2", {}, "Lag som är med"),
        el("ul", { class: "lagrutor" }, Object.values(lag).map((l) =>
          el("li", {}, glorp(l), el("span", {}, l.namn))))],
    facit.reverse());
}

// Slutresultatet när spelledaren har avslutat quizet.
async function ritaSlut() {
  const min = visarNu;
  const { summa, facit } = await hamtaResultat();
  if (visarNu !== min) return;
  const lista = placeringar(lag, summa);

  // Prisutdelningen visas en gång per spel.
  const spel = spelnyckel();
  const forstaGangen = localStorage.getItem("prisutdelning") !== spel;
  const lugnt = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (forstaGangen && !aktivt.prisutdelat && !lugnt && lista.length > 1) {
    await prisutdelning(lista, min);
    if (visarNu !== min) return;
  }
  localStorage.setItem("prisutdelning", spel);

  const vinnare = lista.filter((l) => l.plats === 1);
  const vi = lista.find((l) => l.id === lagId);
  const viVann = vi?.plats === 1;

  rita(
    el("h1", {}, "Quizet är slut"),
    vinnare.length ? el("section", { class: "vinnare" },
      el("div", { class: "scen" }, vinnare.map((l) => glorp(l, "nojd"))),
      el("p", {}, vinnare.length > 1 ? "Delad seger" : "Vinnare"),
      el("p", { class: "vinnarnamn" }, vinnare.map((l) => l.namn).join(" och "))) : null,
    vi ? el("p", { class: "mitten" },
      `Ni kom på plats ${vi.plats} av ${lista.length} med ${visaPoang(vi.poang)} poäng.`) : null,
    vi ? glorpSager(replik(viVann ? "vinst" : "forlust", lagId), viVann ? "nojd" : "misstanksam") : null,
    el("h2", {}, "Resultat"),
    stallningslista(lag, summa),
    facit);
  if (forstaGangen && lista.length) konfetti();
}

// Avslöjar lagen ett i taget, från sista plats till andra.
async function prisutdelning(lista, min) {
  let hoppa;
  const hoppat = new Promise((klar) => { hoppa = klar; });
  const vila = (ms) => Promise.race([hoppat, new Promise((klar) => setTimeout(klar, ms))]);
  const rader = el("ol", { class: "stallning avslojas" });
  const text = el("p", { class: "mitten stor-text" }, "Glorp räknar poängen …");
  rita(
    el("h1", {}, "Prisutdelning"),
    glorpSager("Trumvirvel, tack."),
    text,
    rader,
    el("button", { type: "button", class: "ljus", onclick: () => hoppa("hoppa") }, "Hoppa över"));

  await vila(1800);
  for (const l of lista.filter((x) => x.plats > 1).reverse()) {
    if (visarNu !== min) return;
    text.textContent = `På plats ${l.plats} …`;
    if (await vila(900) === "hoppa") return;
    rader.prepend(stallningsrad(l));
    if (await vila(1300) === "hoppa") return;
  }
  text.textContent = "Och vinnaren är …";
  await vila(2200);
}

// Poängsumman och facit för alla rundor som spelledaren har visat.
async function hamtaResultat() {
  const resultat = visat;                        // visat kan bytas ut medan svaren hämtas
  const visade = rundorI(aktivt.quiz, rundor).filter((r) => resultat[r.id]);
  const summa = {};
  for (const r of visade) {
    for (const [id, p] of Object.entries(resultat[r.id].poang || {})) summa[id] = (summa[id] || 0) + p;
  }
  // Lagets egna svar visas bredvid facit.
  const minaSvar = await Promise.all(visade.map((r) => las(`svar/${r.id}/${lagId}`)));
  return { summa, facit: visade.map((r, i) => ritaFacit(r, resultat[r.id], minaSvar[i])) };
}

function ritaFacit(runda, resultat, svar) {
  if (runda.typ === "teckning") return ritaTeckningsfacit(runda, resultat);
  const ratt = resultat.ratt?.[lagId] || {};
  return el("details", { class: "kort" },
    el("summary", {}, `Facit: ${runda.namn}` + (lag[lagId] ? ` (${visaPoang(resultat.poang?.[lagId] || 0)} p)` : "")),
    runda.typ === "album" ? ritaAlbumfacit(runda, resultat, svar) : null,
    grupper(runda).map((g) => el("div", {},
      el("h2", {}, g.rubrik),
      g.fraga ? el("p", {}, g.fraga) : null,
      g.falt.map((f) => el("div", { class: "svar" },
        el("div", { class: "svag" }, f.etikett),
        f.sort === "karta" ? visaPlatser(resultat.facit?.[f.nyckel], Object.entries(lag).map(([id, l]) =>
          ({ ...l, plats: resultat.delade?.[id]?.[f.nyckel] })))
          : el("div", {}, resultat.facit?.[f.nyckel] || "–"),
        lag[lagId] ? el("div", { class: ratt[f.nyckel] ? "gron" : "rod" },
          f.sort === "karta"
            ? `${ratt[f.nyckel] ? "✓" : "✗"} ${ratt[f.nyckel] || 0} p, ${avstandText(svar[f.nyckel], resultat.facit?.[f.nyckel])}`
            : `${ratt[f.nyckel] ? "✓" : "✗"} Ert svar: ${svar[f.nyckel] || "inget"}`) : null)))));
}

// Alla lags teckningar, bäst poäng först.
function ritaTeckningsfacit(runda, resultat) {
  return el("section", { class: "kort" },
    el("h3", {}, runda.namn),
    resultat.facit?.teckning ? el("p", {}, "Albumet: " + resultat.facit.teckning) : null,
    placeringar(lag, resultat.poang || {}).map((l) => el("div", { class: "svar" },
      el("p", { class: "medglorp" }, glorp(l), `${l.namn}: ${l.poang} p`),
      resultat.delade?.[l.id]?.teckning
        ? visaTeckning(resultat.delade[l.id].teckning) : el("p", { class: "svag" }, "Ingen teckning"))));
}

function ritaAlbumfacit(runda, resultat, svar) {
  const ratt = resultat.ratt?.[lagId] || {};
  const antal = Object.entries(lag).map(([id, l]) => ({ namn: l.namn, antal: resultat.antal?.[id] || 0 }))
    .sort((a, b) => b.antal - a.antal);
  return [
    el("h2", {}, "Antal rätta album"),
    antal.map((l) => el("div", {}, `${l.namn}: ${l.antal}`)),
    lag[lagId] ? [
      el("h2", {}, "Era svar"),
      (svar.album || "").split("\n").filter(Boolean).map((g) => {
        const ok = ratt[forenkla(g)];
        return el("div", { class: ok ? "gron" : "rod" }, `${ok ? "✓" : "✗"} ${g}`);
      }),
    ] : null,
    (runda.artister || []).map((nyckel) => [
      el("h2", {}, ARTISTER[nyckel].namn),
      ARTISTER[nyckel].album.map((a) => el("div", {}, albumnamn(a))),
    ]),
  ];
}
