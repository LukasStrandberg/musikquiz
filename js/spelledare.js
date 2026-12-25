// Spelledarsidan: skapa rundor, öppna och stänga dem, rätta och visa resultat.
import { el, rita, sakerKnapp, stallningslista } from "./hjalp.js";
import { lyssna, spara, nyttId } from "./databas.js";
import { RUNDTYPER, grupper, allaFalt, sorterade } from "./rundor.js";
import { rattaLag, antalRatt } from "./rattning.js";
import { LOSENORD } from "./config.js";

const STATUS = { vantar: "Inte öppnad", oppen: "Öppen nu", stangd: "Stängd" };
const DELAR = ["rundor", "facit", "lag", "svar", "klar", "rattning", "visat"];

const data = {};              // allt från databasen, t.ex. data.rundor
let vy = { namn: "oversikt" };

if (sessionStorage.getItem("spelledare") === "ja") starta();
else ritaLosenord();

function ritaLosenord() {
  const falt = el("input", { type: "password", autocomplete: "current-password" });
  const fel = el("p", { class: "rod" });
  rita(
    el("h1", {}, "Spelledare"),
    el("form", {
      class: "kort",
      onsubmit: (e) => {
        e.preventDefault();
        if (falt.value !== LOSENORD) { fel.textContent = "Fel lösenord."; return; }
        sessionStorage.setItem("spelledare", "ja");
        starta();
      },
    },
      el("label", {}, "Lösenord", falt),
      el("button", { class: "stor" }, "Logga in"),
      fel),
    el("p", {}, el("a", { href: "index.html" }, "Till startsidan")));
}

function starta() {
  rita(el("p", {}, "Laddar …"));
  for (const del of DELAR) lyssna(del, (d) => { data[del] = d; uppdatera(); });
}

function uppdatera() {
  if (DELAR.some((del) => !data[del])) return;   // allt har inte laddats än
  if (vy.namn === "redigera") return;            // rita inte över formuläret man skriver i
  if (vy.namn === "svar" && data.rundor[vy.id]) ritaSvar(vy.id);
  else ritaOversikt();
}

function byt(nyVy) {
  vy = nyVy;
  if (vy.namn === "redigera") ritaRedigera(vy.id);
  else uppdatera();
  window.scrollTo(0, 0);
}

const knapp = (text, onclick, klass = "") => el("button", { type: "button", class: klass, onclick }, text);

// ---------- Översikt ----------

function ritaOversikt() {
  const rundor = sorterade(data.rundor);
  const antalLag = Object.keys(data.lag).length;
  const summa = {};
  for (const r of rundor.filter((r) => r.status !== "vantar")) {
    for (const [id, p] of Object.entries(resultat(r.id).poang)) summa[id] = (summa[id] || 0) + p;
  }

  rita(
    el("h1", {}, "Spelledare"),
    el("h2", {}, "Rundor"),
    rundor.length ? null : el("p", {}, "Inga rundor än. Skapa den första här nedanför."),
    rundor.map((r) => el("section", { class: "kort" },
      el("h3", {}, r.namn),
      el("p", { class: "svag" },
        `${RUNDTYPER[r.typ].namn}, ${r.antal} låtar. ${STATUS[r.status]}.` +
        (r.status === "vantar" ? "" : ` ${antalKlara(r.id)} av ${antalLag} lag har skickat in.`)),
      el("div", { class: "rad" },
        r.status === "oppen"
          ? knapp("Stäng rundan", () => spara({ [`rundor/${r.id}/status`]: "stangd" }))
          : knapp(r.status === "vantar" ? "Öppna" : "Öppna igen", () => oppna(r.id)),
        knapp("Svar", () => byt({ namn: "svar", id: r.id }), "ljus"),
        knapp("Redigera", () => byt({ namn: "redigera", id: r.id }), "ljus")))),
    knapp("Ny runda", () => byt({ namn: "redigera", id: null }), "stor"),

    el("h2", {}, `Lag (${antalLag})`),
    antalLag ? stallningslista(data.lag, summa) : el("p", {}, "Inga lag har gått med än."),
    antalLag ? el("p", { class: "svag" },
      "Här räknas alla rundor. Deltagarna ser bara poäng från rundor du har visat.") : null,

    el("h2", {}, "Börja om"),
    el("p", { class: "svag" }, "Tar bort alla lag, svar och poäng. Rundorna och facit finns kvar."),
    sakerKnapp("Nytt spel", nyttSpel));
}

const antalKlara = (id) =>
  Object.keys(data.klar[id] || {}).filter((lagId) => data.lag[lagId]).length;

// Bara en runda är öppen åt gången. Facit göms om rundan öppnas igen.
function oppna(id) {
  const andringar = { [`visat/${id}`]: null };
  for (const annan of Object.keys(data.rundor)) {
    if (data.rundor[annan].status === "oppen") andringar[`rundor/${annan}/status`] = "stangd";
  }
  andringar[`rundor/${id}/status`] = "oppen";
  return spara(andringar);
}

function nyttSpel() {
  const andringar = { lag: null, svar: null, klar: null, rattning: null, visat: null };
  for (const id of Object.keys(data.rundor)) andringar[`rundor/${id}/status`] = "vantar";
  return spara(andringar);
}

// ---------- Skapa och redigera runda ----------

function ritaRedigera(id) {
  const gammal = id ? data.rundor[id] : null;
  const runda = gammal
    ? { ...gammal, fragor: { ...gammal.fragor } }
    : { namn: "", typ: "kategori", antal: 5, fragor: {}, status: "vantar", ordning: Date.now() };
  const facit = { ...(id ? data.facit[id] : null) };
  const faltDel = el("div");

  // Ritas om när typ eller antal ändras. Det som redan är ifyllt följer med.
  function ritaFalt() {
    faltDel.replaceChildren(...grupper(runda).map((g, i) => el("section", { class: "kort" },
      el("h3", {}, g.rubrik),
      runda.typ === "fraga"
        ? el("label", {}, "Fråga som deltagarna ser", el("input", {
            name: `fraga${i + 1}`, value: g.fraga,
            oninput: (e) => { runda.fragor["lat" + (i + 1)] = e.target.value; },
          }))
        : null,
      g.falt.map((f) => el("label", {}, "Facit: " + f.etikett, el("input", {
        name: f.nyckel, value: facit[f.nyckel] || "", autocomplete: "off",
        oninput: (e) => { facit[f.nyckel] = e.target.value; },
      }))))));
  }

  async function sparaRunda(e) {
    e.preventDefault();
    const rundaId = id || nyttId();
    const nycklar = allaFalt(runda).map((f) => f.nyckel);
    const sparatFacit = Object.fromEntries(nycklar.map((n) => [n, (facit[n] || "").trim()]));
    // Rundan kan ha öppnats eller stängts under tiden, så senaste status gäller.
    const status = data.rundor[rundaId]?.status || runda.status;
    const andringar = {
      [`rundor/${rundaId}`]: { ...runda, namn: runda.namn.trim(), status },
      [`facit/${rundaId}`]: sparatFacit,
    };
    await spara(andringar);
    if (data.visat[rundaId]) await visa(rundaId);
    byt({ namn: "oversikt" });
  }

  const typval = el("select", {
    name: "typ",
    onchange: (e) => { runda.typ = e.target.value; ritaFalt(); },
  }, Object.entries(RUNDTYPER).map(([varde, t]) => el("option", { value: varde }, t.namn)));
  typval.value = runda.typ;

  ritaFalt();
  rita(
    el("h1", {}, id ? "Redigera runda" : "Ny runda"),
    el("form", { onsubmit: sparaRunda },
      el("label", {}, "Rundans namn (syns för deltagarna)", el("input", {
        name: "namn", required: true, maxLength: 60, value: runda.namn,
        oninput: (e) => { runda.namn = e.target.value; },
      })),
      el("label", {}, "Typ", typval),
      el("label", {}, "Antal låtar", el("input", {
        name: "antal", type: "number", min: 1, max: 30, required: true, value: runda.antal,
        oninput: (e) => {
          const antal = Number(e.target.value);
          if (Number.isInteger(antal) && antal >= 1 && antal <= 30) { runda.antal = antal; ritaFalt(); }
        },
      })),
      el("p", { class: "svag" },
        "Finns det flera godkända svar skriver du semikolon emellan, t.ex. Prince; The Artist."),
      faltDel,
      el("div", { class: "rad" },
        el("button", {}, "Spara"),
        knapp("Avbryt", () => byt({ namn: "oversikt" }), "ljus"),
        id ? sakerKnapp("Ta bort", async () => {
          await spara(Object.fromEntries(
            ["rundor", "facit", "svar", "klar", "rattning", "visat"].map((del) => [`${del}/${id}`, null])));
          byt({ namn: "oversikt" });
        }) : null)));
}

// ---------- Svar och rättning ----------

// Räknar ut resultatet för en runda, för alla lag.
function resultat(id) {
  const ratt = {}, poang = {};
  for (const lagId of Object.keys(data.lag)) {
    ratt[lagId] = rattaLag(data.rundor[id], data.facit[id],
      data.svar[id]?.[lagId], data.rattning[id]?.[lagId]);
    poang[lagId] = antalRatt(ratt[lagId]);
  }
  return { ratt, poang };
}

// Lägger ut facit och poäng så att deltagarna ser dem.
const visa = (id) => spara({ [`visat/${id}`]: { ...resultat(id), facit: data.facit[id] || null } });

async function andraBeslut(id, lagId, nyckel, varde) {
  await spara({ [`rattning/${id}/${lagId}/${nyckel}`]: varde });
  if (data.visat[id]) await visa(id);            // uppdatera det som redan visas
}

function ritaSvar(id) {
  const runda = data.rundor[id];
  const { ratt, poang } = resultat(id);
  const lag = Object.entries(data.lag);

  rita(
    knapp("Tillbaka", () => byt({ namn: "oversikt" }), "ljus"),
    el("h1", {}, runda.namn),
    el("p", { class: "svag" },
      `${STATUS[runda.status]}. Tryck på Rätt eller Fel för att ändra rättningen.`),
    lag.length ? null : el("p", {}, "Inga lag har gått med än."),
    grupper(runda).map((g) => el("section", { class: "kort" },
      el("h3", {}, g.rubrik),
      g.fraga ? el("p", {}, g.fraga) : null,
      g.falt.map((f) => el("div", {},
        el("p", {}, el("span", { class: "svag" }, f.etikett.replace("?", "") + ": "),
          el("strong", {}, data.facit[id]?.[f.nyckel] || "facit saknas")),
        lag.map(([lagId, l]) => {
          const ok = ratt[lagId][f.nyckel];
          return el("div", { class: "svar rad isar" },
            el("div", {}, el("div", { class: "svag" }, l.namn),
              data.svar[id]?.[lagId]?.[f.nyckel] || "–"),
            knapp(ok ? "✓ Rätt" : "✗ Fel", () => andraBeslut(id, lagId, f.nyckel, !ok),
              "bedom " + (ok ? "ratt" : "felsvar")));
        }))))),
    lag.length ? [el("h2", {}, "Poäng i rundan"), stallningslista(data.lag, poang)] : null,
    runda.status === "stangd"
      ? (data.visat[id]
          ? knapp("Dölj facit och ställning", () => spara({ [`visat/${id}`]: null }), "stor ljus")
          : knapp("Visa facit och ställning för deltagarna", () => visa(id), "stor"))
      : el("p", { class: "svag" }, "När rundan är stängd kan du visa facit och ställning för deltagarna."));
}
