// Spelledarsidan. Den har fem vyer:
//   start     alla sparade quiz
//   quiz      förbered ett quiz: namn och rundor
//   redigera  en runda med frågor och facit
//   spela     quizet som pågår: öppna rundor, följa lag, avsluta
//   svar      lagens svar och rättning för en runda
import { el, rita, ritaTopp, sakerKnapp, stallningslista, visaPoang, nedrakning } from "./hjalp.js";
import { lyssna, spara, nyttId, nu, SERVERTID } from "./databas.js";
import { RUNDTYPER, grupper, allaFalt, rundorI, beskrivning, harFragor } from "./rundor.js";
import { rattaLag, summera } from "./rattning.js";
import { ARTISTER, albumnamn, rattaAlbum, fordelaPoang } from "./album.js";
import { valjPlats, visaPlatser, avstandText } from "./karta.js";
import { visaTeckning } from "./teckning.js";
import { LATAR, valdLat } from "./musik.js";
import { LOSENORD } from "./config.js";

const STATUS = { vantar: "Inte öppnad", oppen: "Öppen nu", stangd: "Stängd" };
const DELAR = ["quizar", "aktivt", "rundor", "facit", "lag", "svar", "klar", "rattning", "visat", "skarm", "storskarm", "ljud"];

ritaTopp({}, "Glorpster", "Spelledare");

const data = {};              // allt från databasen, t.ex. data.rundor
let vy = { namn: "start" };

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
  stangVidSluttid();
  if (vy.namn === "redigera") return;            // rita inte över formuläret man skriver i
  if (vy.namn === "svar" && data.rundor[vy.id]) ritaSvar(vy.id);
  else if (vy.namn === "spela" && data.aktivt.status) ritaSpela();
  else if (vy.namn === "quiz" && data.quizar[vy.id]) ritaQuiz(vy.id);
  else ritaStart();
}

// Stänger en rabbla-runda när tiden är ute. De extra sekunderna är till för
// att de sista svaren ska hinna fram.
let stangTimer;
function stangVidSluttid() {
  clearTimeout(stangTimer);
  const oppen = Object.entries(data.rundor)
    .find(([, r]) => r.status === "oppen" && r.typ === "album" && r.startad);
  if (!oppen) return;
  const [id, runda] = oppen;
  stangTimer = setTimeout(() => spara({ [`rundor/${id}/status`]: "stangd" }),
    Math.max(0, runda.startad + runda.tid * 1000 + 3000 - nu()));
}

// Exempel: byt({ namn: "quiz", id: quizId })
function byt(nyVy) {
  vy = nyVy;
  if (vy.namn === "redigera") ritaRedigera(vy);
  else uppdatera();
  window.scrollTo(0, 0);
}

const knapp = (text, onclick, klass = "") => el("button", { type: "button", class: klass, onclick }, text);
const antalText = (antal, ental, flertal) => `${antal} ${antal === 1 ? ental : flertal}`;

// ---------- Start: alla quiz ----------

function ritaStart() {
  const { aktivt } = data;
  const pagar = aktivt.status === "pagar";
  const quizar = Object.entries(data.quizar).sort(([, a], [, b]) => b.skapad - a.skapad);
  const nyttNamn = el("input", { name: "nyttquiz", required: true, maxLength: 60, autocomplete: "off" });

  async function skapa(e) {
    e.preventDefault();
    const namn = nyttNamn.value.trim();
    if (!namn) return;
    const id = nyttId();
    await spara({ [`quizar/${id}`]: { namn, skapad: Date.now() } });
    byt({ namn: "quiz", id });
  }

  rita(
    el("h1", {}, "Spelledare"),
    storskarmslank(),
    aktivt.status ? el("section", { class: "kort aktivt" },
      el("p", { class: "svag" }, pagar ? "Pågår nu" : "Senast spelat"),
      el("h3", {}, aktivt.namn),
      knapp(pagar ? "Fortsätt spelet" : "Visa resultat", () => byt({ namn: "spela" }))) : null,

    el("h2", {}, "Mina quiz"),
    quizar.length ? null : el("p", {}, "Inga quiz än. Skapa det första här nedanför."),
    quizar.map(([id, q]) => {
      const antal = rundorI(id, data.rundor).length;
      const spelasNu = pagar && aktivt.quiz === id;
      return el("section", { class: "kort" },
        el("h3", {}, q.namn),
        el("p", { class: "svag" }, antalText(antal, "runda", "rundor") +
          (antal ? "" : ". Lägg till en runda innan du startar.")),
        el("div", { class: "rad" },
          spelasNu || !antal ? null : startknapp(id),
          knapp("Redigera", () => byt({ namn: "quiz", id }), "ljus")));
    }),

    el("form", { class: "kort", onsubmit: skapa },
      el("label", {}, "Namn på nytt quiz", nyttNamn),
      el("button", {}, "Skapa quiz")));
}

// Att starta tömmer förra spelets lag och svar, så då krävs två tryck.
function startknapp(id) {
  return data.aktivt.status
    ? sakerKnapp("Starta", () => startaQuiz(id), "Tömmer förra spelet. Tryck igen")
    : knapp("Starta", () => startaQuiz(id));
}

async function startaQuiz(id) {
  const andringar = {
    lag: null, svar: null, klar: null, rattning: null, visat: null, skarm: null,
    aktivt: { quiz: id, namn: data.quizar[id].namn, status: "pagar", startad: SERVERTID },
  };
  for (const rundaId of Object.keys(data.rundor)) andringar[`rundor/${rundaId}/status`] = "vantar";
  await spara(andringar);
  byt({ namn: "spela" });
}

// ---------- Förbered ett quiz ----------

function ritaQuiz(id) {
  const quiz = data.quizar[id];
  const rundor = rundorI(id, data.rundor);
  const aktivt = data.aktivt.quiz === id;
  const pagar = aktivt && data.aktivt.status === "pagar";

  function bytNamn(e) {
    const namn = e.target.value.trim();
    if (!namn) { e.target.value = quiz.namn; return; }
    const andringar = { [`quizar/${id}/namn`]: namn };
    if (aktivt) andringar["aktivt/namn"] = namn;
    spara(andringar);
  }

  const flyttaUpp = (i) => spara({
    [`rundor/${rundor[i].id}/ordning`]: rundor[i - 1].ordning,
    [`rundor/${rundor[i - 1].id}/ordning`]: rundor[i].ordning,
  });

  async function taBort() {
    const andringar = { [`quizar/${id}`]: null };
    for (const r of rundor) Object.assign(andringar, utanRunda(r.id));
    if (aktivt) Object.assign(andringar, { aktivt: null, lag: null });
    await spara(andringar);
    byt({ namn: "start" });
  }

  rita(
    knapp("Tillbaka", () => byt({ namn: "start" }), "ljus"),
    el("h1", {}, quiz.namn),
    el("label", {}, "Quizets namn", el("input", {
      name: "quiznamn", value: quiz.namn, maxLength: 60, autocomplete: "off", onchange: bytNamn,
    })),
    el("h2", {}, "Rundor"),
    rundor.length ? null : el("p", {}, "Inga rundor än."),
    rundor.map((r, i) => el("section", { class: "kort" },
      el("h3", {}, `${i + 1}. ${r.namn}`),
      el("p", { class: "svag" }, beskrivning(r)),
      el("div", { class: "rad" },
        knapp("Redigera", () => byt({ namn: "redigera", id: r.id, quizId: id, till: vy }), "ljus"),
        i ? knapp("Flytta upp", () => flyttaUpp(i), "ljus") : null))),
    knapp("Ny runda", () => byt({ namn: "redigera", id: null, quizId: id, till: vy }), "stor"),
    el("h2", {}, pagar ? "Quizet pågår" : "Klart?"),
    pagar
      ? knapp("Fortsätt spelet", () => byt({ namn: "spela" }))
      : el("div", { class: "rad" },
          rundor.length ? startknapp(id) : null,
          sakerKnapp("Ta bort quizet", taBort)));
}

// Ändringarna som tar bort en runda och allt som hör till den.
const utanRunda = (id) => Object.fromEntries(
  ["rundor", "facit", "svar", "klar", "rattning", "visat"].map((del) => [`${del}/${id}`, null]));

// ---------- Spela ----------

function ritaSpela() {
  const { aktivt } = data;
  const pagar = aktivt.status === "pagar";
  const rundor = rundorI(aktivt.quiz, data.rundor);
  const spelade = rundor.filter((r) => r.status !== "vantar");
  const antalLag = Object.keys(data.lag).length;
  const summa = {};
  for (const r of spelade) {
    for (const [id, p] of Object.entries(resultat(r.id).poang)) summa[id] = (summa[id] || 0) + p;
  }

  // Alla spelade rundor visas för deltagarna, så att slutresultatet stämmer.
  function avsluta() {
    const andringar = { "aktivt/status": "avslutat", "aktivt/avslutad": SERVERTID, skarm: null };
    for (const r of spelade) andringar[`visat/${r.id}`] = attVisa(r.id);
    return spara(andringar);
  }

  rita(
    knapp("Tillbaka", () => byt({ namn: "start" }), "ljus"),
    el("h1", {}, aktivt.namn),
    pagar ? null : ritaSlutlage(),
    storskarmslank(),

    el("h2", {}, pagar ? `Ställning (${antalText(antalLag, "lag", "lag")})` : "Resultat"),
    antalLag ? stallningslista(data.lag, summa) : el("p", {}, "Inga lag har gått med än."),
    antalLag && pagar ? el("p", { class: "svag" },
      "Här räknas alla rundor. Deltagarna ser bara poäng från rundor du har visat.") : null,

    el("h2", {}, "Rundor"),
    rundor.map((r, i) => el("section", { class: "kort" },
      el("h3", {}, `${i + 1}. ${r.namn}`),
      el("p", { class: "svag" },
        `${beskrivning(r)}. ${STATUS[r.status]}.` +
        (r.status === "vantar" ? "" : ` ${antalKlara(r.id)} av ${antalLag} lag har skickat in.`) +
        (pagar && data.visat[r.id] ? " Facit visas." : "")),
      r.typ === "album" && r.status === "oppen" ? ritaKlocka(r) : null,
      el("div", { class: "rad" },
        !pagar ? null : r.status === "oppen"
          ? knapp("Stäng rundan", () => spara({ [`rundor/${r.id}/status`]: "stangd" }))
          : knapp(r.status === "vantar" ? "Öppna" : "Öppna igen", () => oppna(r.id)),
        knapp("Svar", () => byt({ namn: "svar", id: r.id }), "ljus"),
        knapp("Redigera", () => byt({ namn: "redigera", id: r.id, quizId: aktivt.quiz, till: vy }), "ljus")))),

    el("h2", {}, pagar ? "Avsluta" : "Avslutade du för tidigt?"),
    !pagar
      ? knapp("Återuppta quizet", () => spara({ "aktivt/status": "pagar", "aktivt/prisutdelat": null }), "ljus")
      : rundor.some((r) => r.status === "oppen")
        ? el("p", { class: "svag" }, "Stäng den öppna rundan först, så att alla svar kommer med.")
        : [el("p", { class: "svag" },
            "Visar slutresultatet och facit för alla deltagare. Kontrollera rättningen först."),
          sakerKnapp("Avsluta quizet", avsluta)]);
}

function ritaKlocka(runda) {
  const klocka = el("p", { class: "klocka" });
  nedrakning(klocka, runda.startad + runda.tid * 1000, nu);
  return klocka;
}

const antalKlara = (id) =>
  Object.keys(data.klar[id] || {}).filter((lagId) => data.lag[lagId]).length;

const finnsStorskarm = () => Object.keys(data.storskarm).length > 0;

const storskarmslank = () => el("p", { class: "svag" },
  finnsStorskarm() ? "Storskärmen är öppen. " : "",
  el("a", { href: "storskarm.html", target: "_blank" }, finnsStorskarm() ? "Öppna en till" : "Öppna storskärm"),
  finnsStorskarm() ? ritaMusikval() : null);

function ritaMusikval() {
  if (data.ljud.av) {
    return el("span", { class: "rad" }, knapp("Sätt på musiken", () => spara({ "ljud/av": null }), "ljus"));
  }
  const vald = valdLat(data.ljud);
  const andra = Object.keys(LATAR).find((lat) => lat !== vald);
  return el("span", { class: "rad" },
    knapp("Stäng av musiken", () => spara({ "ljud/av": true }), "ljus"),
    knapp(`Byt låt till ${LATAR[andra].namn}`, () => spara({ "ljud/lat": andra }), "ljus"));
}

// Om storskärmen hänger sig går det att släppa resultatet till mobilerna ändå.
function ritaSlutlage() {
  if (data.aktivt.prisutdelat || !finnsStorskarm()) {
    return el("p", {}, "Quizet är avslutat och deltagarna ser resultatet.");
  }
  return el("section", { class: "kort" },
    el("p", {}, "Prisutdelningen visas på storskärmen. Mobilerna får resultatet när den är klar."),
    knapp("Visa resultatet på mobilerna nu", () => spara({ "aktivt/prisutdelat": true }), "ljus"));
}

// Bläddrar bland teckningarna på storskärmen. Sista steget visar alla.
function ritaSkarmstyrning(id) {
  const lag = Object.values(data.lag);
  const pa = data.skarm.runda === id;
  const steg = data.skarm.steg;
  const ga = (nytt) => () => spara({ skarm: { runda: id, steg: nytt } });
  return el("section", { class: "kort" },
    el("h3", {}, "Storskärmen"),
    pa ? el("p", {}, steg < lag.length ? `Visar ${lag[steg].namn} (${steg + 1} av ${lag.length})` : "Visar alla teckningar")
      : el("p", { class: "svag" }, "Visa teckningarna en i taget för hela rummet."),
    el("div", { class: "rad" },
      pa ? [
        steg > 0 ? knapp("Tillbaka en", ga(steg - 1), "ljus") : null,
        steg < lag.length ? knapp(steg === lag.length - 1 ? "Visa alla" : "Nästa", ga(steg + 1)) : null,
        knapp("Sluta visa", () => spara({ skarm: null }), "ljus"),
      ] : knapp("Visa teckningarna", ga(0))));
}

// Bara en runda är öppen åt gången. Facit göms om rundan öppnas igen.
function oppna(id) {
  const andringar = { [`visat/${id}`]: null, skarm: null };
  for (const annan of Object.keys(data.rundor)) {
    if (data.rundor[annan].status === "oppen") andringar[`rundor/${annan}/status`] = "stangd";
  }
  andringar[`rundor/${id}/status`] = "oppen";
  andringar[`rundor/${id}/startad`] = SERVERTID;  // används av Rabbla album
  return spara(andringar);
}

// ---------- Skapa och redigera runda ----------

// till är vyn man kommer tillbaka till efteråt.
function ritaRedigera({ id, quizId, till }) {
  const gammal = id ? data.rundor[id] : null;
  const runda = gammal
    ? { artister: [], tid: 60, ...gammal, fragor: { ...gammal.fragor } }
    : { artister: [], tid: 60, quiz: quizId, namn: "", typ: "enkel", antal: 5, fragor: {}, status: "vantar", ordning: Date.now() };
  const facit = { ...(id ? data.facit[id] : null) };
  const faltDel = el("div");

  // Ritas om när typ eller antal ändras. Det som redan är ifyllt följer med.
  function ritaFalt() {
    antalDel.hidden = !RUNDTYPER[runda.typ].perLat.length;
    if (runda.typ === "album") return faltDel.replaceChildren(...ritaAlbumval());
    if (runda.typ === "teckning") return faltDel.replaceChildren(ritaTeckningsval());
    faltDel.replaceChildren(...grupper(runda).map((g, i) => el("section", { class: "kort" },
      el("h3", {}, g.rubrik),
      harFragor(runda)
        ? el("label", {}, runda.typ === "plats" ? "Fråga till kartan (syns för deltagarna)" : "Fråga som deltagarna ser", el("input", {
            name: `fraga${i + 1}`, value: g.fraga,
            oninput: (e) => { runda.fragor["lat" + (i + 1)] = e.target.value; },
          }))
        : null,
      g.falt.map((f) => f.sort === "karta" ? [
        el("p", {}, "Facit: " + f.etikett),
        valjPlats(facit[f.nyckel], (plats) => { facit[f.nyckel] = plats; }),
      ] : el("label", {}, "Facit: " + f.etikett, el("input", {
        name: f.nyckel, value: facit[f.nyckel] || "", autocomplete: "off",
        oninput: (e) => { facit[f.nyckel] = e.target.value; },
      }))))));
  }

  function ritaTeckningsval() {
    runda.uppgift ??= RUNDTYPER.teckning.uppgift;
    return el("section", { class: "kort" },
      el("label", {}, "Uppgift (syns för deltagarna)", el("textarea", {
        name: "uppgift", rows: 3, maxLength: 300, required: true, value: runda.uppgift,
        oninput: (e) => { runda.uppgift = e.target.value; },
      })),
      el("p", { class: "svag" }, "Du ger 0–5 poäng per teckning."),
      el("label", {}, "Rätt album och artist (valfritt, visas i facit)", el("input", {
        name: "teckning", value: facit.teckning || "", autocomplete: "off",
        oninput: (e) => { facit.teckning = e.target.value; },
      })));
  }

  // Val av artister och tid för Rabbla album.
  function ritaAlbumval() {
    return [
      el("fieldset", { class: "kort" },
        el("legend", {}, "Artister"),
        Object.entries(ARTISTER).map(([nyckel, a]) => el("label", { class: "kryss" },
          el("input", {
            type: "checkbox", name: nyckel, checked: runda.artister.includes(nyckel),
            onchange: (e) => {
              fel.textContent = "";
              runda.artister = Object.keys(ARTISTER).filter((n) =>
                n === nyckel ? e.target.checked : runda.artister.includes(n));
            },
          }),
          `${a.namn} (${a.album.length} album)`))),
      el("label", {}, "Tid i sekunder", el("input", {
        name: "tid", type: "number", min: 5, max: 600, required: true, value: runda.tid,
        oninput: (e) => { runda.tid = Number(e.target.value); },
      })),
      el("p", { class: "svag" },
        "Tiden startar när du öppnar rundan. Lagen delar på 10 poäng efter placering."),
    ];
  }

  const fel = el("p", { class: "rod" });

  async function sparaRunda(e) {
    e.preventDefault();
    if (runda.typ === "album" && !runda.artister.length) {
      fel.textContent = "Välj minst en artist.";
      return;
    }
    const rundaId = id || nyttId();
    const nycklar = allaFalt(runda).map((f) => f.nyckel);
    const sparatFacit = Object.fromEntries(nycklar.map((n) => [n, (facit[n] || "").trim()]));
    // Rundan kan ha öppnats eller stängts under tiden, så senaste status gäller.
    const { status, startad } = data.rundor[rundaId] || runda;
    const andringar = {
      [`rundor/${rundaId}`]: { ...runda, namn: runda.namn.trim(), status, startad: startad ?? null },
      [`facit/${rundaId}`]: sparatFacit,
    };
    await spara(andringar);
    if (data.visat[rundaId]) await visa(rundaId);
    byt(till);
  }

  const typval = el("select", {
    name: "typ",
    onchange: (e) => { runda.typ = e.target.value; ritaFalt(); },
  }, Object.entries(RUNDTYPER).map(([varde, t]) => el("option", { value: varde }, t.namn)));
  typval.value = runda.typ;

  const antalDel = el("div", {},
    el("label", {}, "Antal låtar", el("input", {
      name: "antal", type: "number", min: 1, max: 30, required: true, value: runda.antal,
      oninput: (e) => {
        const antal = Number(e.target.value);
        if (Number.isInteger(antal) && antal >= 1 && antal <= 30) { runda.antal = antal; ritaFalt(); }
      },
    })),
    el("p", { class: "svag" },
      "Finns det flera godkända svar skriver du semikolon emellan, t.ex. Prince; The Artist."));

  ritaFalt();
  rita(
    el("h1", {}, id ? "Redigera runda" : "Ny runda"),
    el("form", { onsubmit: sparaRunda },
      el("label", {}, "Rundans namn (syns för deltagarna)", el("input", {
        name: "namn", required: true, maxLength: 60, value: runda.namn,
        oninput: (e) => { runda.namn = e.target.value; },
      })),
      el("label", {}, "Typ", typval),
      antalDel,
      faltDel,
      fel,
      el("div", { class: "rad" },
        el("button", {}, "Spara"),
        knapp("Avbryt", () => byt(till), "ljus"),
        id ? sakerKnapp("Ta bort", async () => {
          await spara(utanRunda(id));
          byt(till);
        }) : null)));
}

// ---------- Svar och rättning ----------

// Räknar ut resultatet för en runda, för alla lag.
function resultat(id) {
  if (data.rundor[id].typ === "album") return albumresultat(id);
  const ratt = {}, poang = {};
  for (const lagId of Object.keys(data.lag)) {
    ratt[lagId] = rattaLag(data.rundor[id], data.facit[id],
      data.svar[id]?.[lagId], data.rattning[id]?.[lagId]);
    poang[lagId] = summera(ratt[lagId]);
  }
  return { ratt, poang };
}

function albumresultat(id) {
  const ratt = {}, antal = {};
  for (const lagId of Object.keys(data.lag)) {
    const rattade = albumsvar(id, lagId).filter((g) => g.ratt);
    ratt[lagId] = Object.fromEntries(rattade.map((g) => [g.nyckel, true]));
    antal[lagId] = rattade.length;
  }
  return { ratt, antal, poang: fordelaPoang(antal) };
}

const albumsvar = (id, lagId) =>
  rattaAlbum(data.rundor[id], data.svar[id]?.[lagId]?.album, data.rattning[id]?.[lagId]);

// Lägger ut facit och poäng så att deltagarna ser dem.
const attVisa = (id) => ({ ...resultat(id), facit: data.facit[id] || null, delade: delade(id) });

// Lagens pinnar och teckningar, som alla lag får se i facit.
function delade(id) {
  const falt = allaFalt(data.rundor[id]).filter((f) => f.sort);
  return Object.fromEntries(Object.keys(data.lag).map((lagId) => [lagId,
    Object.fromEntries(falt.map((f) => [f.nyckel, data.svar[id]?.[lagId]?.[f.nyckel] || null]))]));
}
const visa = (id) => spara({ [`visat/${id}`]: attVisa(id) });

async function andraBeslut(id, lagId, nyckel, varde) {
  await spara({ [`rattning/${id}/${lagId}/${nyckel}`]: varde });
  if (data.visat[id]) await visa(id);            // uppdatera det som redan visas
}

function ritaSvar(id) {
  const runda = data.rundor[id];
  const { ratt, poang, antal } = resultat(id);
  const lag = Object.entries(data.lag);

  rita(
    knapp("Tillbaka", () => byt({ namn: "spela" }), "ljus"),
    el("h1", {}, runda.namn),
    el("p", { class: "svag" },
      `${STATUS[runda.status]}. Tryck på Rätt, Fel eller poängen för att ändra.`),
    lag.length ? null : el("p", {}, "Inga lag har gått med än."),
    runda.typ === "teckning" && runda.status === "stangd" && data.aktivt.status === "pagar" && lag.length
      ? ritaSkarmstyrning(id) : null,
    runda.typ === "album" ? ritaAlbumsvar(id, lag, antal, poang) : null,
    grupper(runda).map((g) => el("section", { class: "kort" },
      el("h3", {}, g.rubrik),
      g.fraga ? el("p", {}, g.fraga) : null,
      g.falt.map((f) => f.sort === "karta" ? ritaPlatssvar(id, f, lag, ratt)
        : f.sort === "teckning" ? ritaTeckningssvar(id, lag, ratt) : el("div", {},
        el("p", {}, el("span", { class: "svag" }, f.etikett.replace("?", "") + ": "),
          el("strong", {}, data.facit[id]?.[f.nyckel] || "facit saknas")),
        lag.map(([lagId, l]) => {
          const ok = ratt[lagId][f.nyckel] > 0;
          return el("div", { class: "svar rad isar" },
            el("div", {}, el("div", { class: "svag" }, l.namn),
              data.svar[id]?.[lagId]?.[f.nyckel] || "–"),
            knapp(ok ? "✓ Rätt" : "✗ Fel", () => andraBeslut(id, lagId, f.nyckel, !ok),
              "bedom " + (ok ? "ratt" : "felsvar")));
        }))))),
    lag.length ? [el("h2", {}, "Poäng i rundan"), stallningslista(data.lag, poang)] : null,
    data.aktivt.status === "avslutat" ? null : runda.status === "stangd"
      ? (data.visat[id]
          ? knapp("Dölj facit och ställning", () => spara({ [`visat/${id}`]: null }), "stor ljus")
          : knapp("Visa facit och ställning för deltagarna",
            async () => { await visa(id); spara({ skarm: null }); }, "stor"))
      : el("p", { class: "svag" }, "När rundan är stängd kan du visa facit och ställning för deltagarna."));
}

function ritaAlbumsvar(id, lag, antal, poang) {
  return [
    lag.map(([lagId, l]) => el("section", { class: "kort" },
      el("h3", {}, `${l.namn}: ${antal[lagId]} rätt, ${visaPoang(poang[lagId])} p`),
      albumsvar(id, lagId).map((g) => el("div", { class: "svar rad isar" },
        el("div", {}, g.text),
        knapp(g.ratt ? "✓ Rätt" : "✗ Fel", () => andraBeslut(id, lagId, g.nyckel, !g.ratt),
          "bedom " + (g.ratt ? "ratt" : "felsvar")))))),
    el("details", { class: "kort" },
      el("summary", {}, "Alla album i facit"),
      (data.rundor[id].artister || []).map((nyckel) => [
        el("h2", {}, ARTISTER[nyckel].namn),
        ARTISTER[nyckel].album.map((a) => el("div", {}, albumnamn(a))),
      ])),
  ];
}

// Kartan med alla lags pinnar. Ett tryck på poängen byter mellan 0, 1, 2 och 3.
function ritaPlatssvar(id, falt, lag, ratt) {
  const facit = data.facit[id]?.[falt.nyckel];
  const svar = (lagId) => data.svar[id]?.[lagId]?.[falt.nyckel];
  return el("div", {},
    el("p", { class: "svag" }, falt.etikett + (facit ? "" : ": facit saknas")),
    visaPlatser(facit, lag.map(([lagId, l]) => ({ ...l, plats: svar(lagId) }))),
    lag.map(([lagId, l]) => {
      const poang = ratt[lagId][falt.nyckel];
      return el("div", { class: "svar rad isar" },
        el("div", {}, el("div", { class: "svag" }, l.namn), avstandText(svar(lagId), facit)),
        knapp(`${poang} p`, () => andraBeslut(id, lagId, falt.nyckel, (poang + 1) % 4),
          "bedom " + (poang ? "ratt" : "felsvar")));
    }));
}

// Lagens teckningar med knappar för 0 till 5 poäng.
function ritaTeckningssvar(id, lag, ratt) {
  return el("div", {},
    data.facit[id]?.teckning ? el("p", {}, el("span", { class: "svag" }, "Albumet: "),
      el("strong", {}, data.facit[id].teckning)) : null,
    lag.map(([lagId, l]) => {
      const teckning = data.svar[id]?.[lagId]?.teckning;
      const bedomd = data.rattning[id]?.[lagId]?.teckning !== undefined;
      return el("div", { class: "svar" },
        el("p", {}, l.namn + (bedomd ? "" : " (inte bedömd än)")),
        teckning ? visaTeckning(teckning) : el("p", { class: "svag" }, "Ingen teckning"),
        el("div", { class: "rad verktyg" }, [0, 1, 2, 3, 4, 5].map((p) =>
          knapp(String(p), () => andraBeslut(id, lagId, "teckning", p),
            "poang" + (bedomd && ratt[lagId].teckning === p ? "" : " ljus")))));
    }));
}
