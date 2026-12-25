// Storskärmen: visas på en dator eller tv för hela rummet.
// Den styrs inte härifrån, utan följer det spelledaren gör på sin mobil.
import { el, rita, placeringar, stallningslista, stallningsrad, glorpSager, nedrakning, visaPoang, visaFel } from "./hjalp.js";
import { lyssna, las, spara, nu, anmalStorskarm } from "./databas.js";
import { RUNDTYPER, grupper, rundorI } from "./rundor.js";
import { artistnamn } from "./album.js";
import { visaTeckning } from "./teckning.js";
import { glorp } from "./glorp.js";
import { replik } from "./repliker.js";
import { konfetti } from "./konfetti.js";
import { slaPaLjud, spelaMusik, valdLat } from "./musik.js";
import qrkod from "../lib/qrkod/qrcode.js";

const DELAR = ["aktivt", "rundor", "lag", "klar", "visat", "rattning", "skarm", "ljud"];
const data = {};
let visarNu = "";
const kandaLag = new Set();                      // lag som redan har hoppat in i väntrummet

anmalStorskarm();
for (const del of DELAR) lyssna(del, (d) => { data[del] = d; uppdatera(); });

// Väljer vad som ska visas.
function uppdatera() {
  if (DELAR.some((del) => !data[del])) return;   // allt har inte laddats än
  const { aktivt, lag, klar, visat, rattning, skarm } = data;
  // Musik hela tiden utom under en runda, om spelledaren inte har stängt av den.
  const rundaPagar = aktivt.status === "pagar"
    && rundorI(aktivt.quiz, data.rundor).some((r) => r.status === "oppen");
  spelaMusik(rundaPagar || data.ljud.av ? "" : valdLat(data.ljud)).catch(musikfel);

  if (!aktivt.status) return ritaOmNytt("start", ritaStart);
  if (aktivt.status === "avslutat") {
    return ritaOmNytt("slut" + JSON.stringify([aktivt.quiz, aktivt.avslutad, lag, visat]), ritaSlut);
  }

  const rundor = rundorI(aktivt.quiz, data.rundor);
  const oppen = rundor.find((r) => r.status === "oppen");
  if (oppen) {
    return ritaOmNytt("runda" + JSON.stringify([oppen, lag, klar[oppen.id]]), () => ritaRunda(oppen, rundor));
  }
  if (skarm.runda && data.rundor[skarm.runda]) {
    return ritaOmNytt("teckning" + JSON.stringify([skarm, lag, rattning[skarm.runda]]), ritaTeckningar);
  }
  const spelade = rundor.filter((r) => r.status === "stangd");
  if (!spelade.length) return ritaOmNytt("vantrum" + JSON.stringify([aktivt.namn, lag]), ritaVantrum);
  ritaOmNytt("stallning" + JSON.stringify([rundor, lag, visat]), () => ritaStallning(rundor, spelade));
}

function ritaOmNytt(nyckel, ritare) {
  if (visarNu === nyckel) return;
  visarNu = nyckel;
  ritare();
}

// Ritar en vy och krymper den om den inte får plats, för på tv:n kan ingen rulla.
const app = document.getElementById("app");

function visaPaSkarm(...innehall) {
  rita(...innehall);
  passaIn();
}

function passaIn() {
  for (let storlek = 1; storlek > 0.4; storlek -= 0.04) {
    app.style.fontSize = `${storlek}em`;
    if (app.scrollHeight <= app.clientHeight) return;
  }
}
window.addEventListener("resize", passaIn);
document.fonts?.addEventListener("loadingdone", passaIn);   // typsnitten är bredare än reserven

// ---------- Före spelet ----------

// Adressen som lagen går till, som QR-kod och text.
const adress = new URL("deltagare.html", location.href).href;
const kortAdress = new URL(".", location.href).href.replace(/^https?:\/\//, "").replace(/\/$/, "");

function ritaQr() {
  const kod = qrkod(0, "M");
  kod.addData(adress);
  kod.make();
  const ruta = el("div", { class: "qr" });
  ruta.innerHTML = kod.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  return el("div", { class: "qrkort" },
    ruta, el("p", {}, el("strong", {}, "Skanna för att gå med")), el("p", {}, kortAdress));
}

function ritaStart() {
  kandaLag.clear();
  visaPaSkarm(el("div", { class: "delad" },
    el("div", { class: "scen" }, glorp({ sak: "horlurar" })),
    el("div", {},
      el("h1", { class: "logga" }, "Glorpster"),
      el("p", { class: "ingress" }, "Strax börjar det. Spelledaren startar quizet."))));
}

function ritaVantrum() {
  const lag = Object.entries(data.lag);
  visaPaSkarm(el("div", { class: "delad vantrum" },
    ritaQr(),
    el("div", {},
      el("h1", {}, data.aktivt.namn),
      lag.length ? null : glorpSager(replik("vanta", data.aktivt.quiz)),
      el("ul", { class: "lagrutor" }, lag.map(([id, l]) =>
        el("li", { class: kandaLag.has(id) ? "" : "ny" }, glorp(l), el("span", {}, l.namn)))))));
  for (const [id] of lag) kandaLag.add(id);
}

// ---------- Under en runda ----------

function ritaRunda(runda, rundor) {
  const klara = data.klar[runda.id] || {};
  const fragor = grupper(runda).filter((g) => g.fraga);
  const klocka = runda.typ === "album" ? el("p", { class: "klocka" }) : null;

  visaPaSkarm(
    el("p", { class: "rundnummer" }, `Runda ${rundor.indexOf(runda) + 1} av ${rundor.length}`),
    el("h1", {}, runda.namn),
    runda.typ === "teckning" ? null : el("p", { class: "ingress" }, RUNDTYPER[runda.typ].instruktion),
    runda.typ === "album" ? el("p", { class: "artister" }, artistnamn(runda)) : null,
    klocka,
    runda.typ === "teckning"
      ? el("p", { class: "uppgift" }, fragor[0].fraga)
      : fragor.length ? el("ul", { class: "fragor" + (fragor.length > 5 ? " manga" : "") },
          fragor.map((g) => el("li", {}, el("strong", {}, g.rubrik), g.fraga))) : null,
    el("ul", { class: "lagrutor status" }, Object.entries(data.lag).map(([id, l]) =>
      el("li", { class: klara[id] ? "klar" : "" }, glorp(l, klara[id] ? "nojd" : "misstanksam"),
        el("span", {}, l.namn), el("span", { class: "lage" }, klara[id] ? "✓ Inskickat" : "Funderar …")))));
  if (klocka) nedrakning(klocka, runda.startad + runda.tid * 1000, nu);
}

// ---------- Mellan rundor ----------

// Poängen räknas från rundorna som spelledaren har visat.
function summera(rundor) {
  const summa = {};
  for (const r of rundor.filter((r) => data.visat[r.id])) {
    for (const [id, p] of Object.entries(data.visat[r.id].poang || {})) summa[id] = (summa[id] || 0) + p;
  }
  return summa;
}

function ritaStallning(rundor, spelade) {
  const antalVisade = rundor.filter((r) => data.visat[r.id]).length;
  const rattas = spelade.some((r) => !data.visat[r.id]);
  const summa = summera(rundor);
  const ledare = placeringar(data.lag, summa).filter((l) => l.plats === 1);
  const sort = rattas ? "rattar" : ledare.length === 1 ? "ledare" : "lika";
  const text = replik(sort, String(antalVisade) + data.aktivt.quiz).replace("LAGET", ledare[0]?.namn);

  visaPaSkarm(el("div", { class: "delad stallningsvy" },
    glorpSager(text, rattas ? "misstanksam" : "nojd"),
    el("div", {},
      el("h1", {}, rattas ? "Glorp rättar" : "Ställning"),
      el("p", { class: "ingress" }, `${antalVisade} av ${rundor.length} rundor räknade`),
      stallningslista(data.lag, summa))));
}

// ---------- Teckningar ----------

// En teckning i taget, och till sist alla bredvid varandra med poäng.
async function ritaTeckningar() {
  const min = visarNu;
  const { runda, steg } = data.skarm;
  const svar = await las(`svar/${runda}`);
  if (visarNu !== min) return;
  const lag = Object.entries(data.lag);
  const bild = (id) => (svar[id]?.teckning
    ? visaTeckning(svar[id].teckning) : el("p", { class: "ingen" }, "Ingen teckning"));

  if (steg < lag.length) {
    const [id, l] = lag[steg];
    return visaPaSkarm(el("div", { class: "delad entavla" },
      bild(id),
      el("div", {},
        el("p", { class: "rundnummer" }, `${steg + 1} av ${lag.length}`),
        el("div", { class: "storglorp" }, glorp(l)),
        el("h1", {}, l.namn))));
  }
  visaPaSkarm(
    el("h1", {}, data.rundor[runda].namn),
    el("ul", { class: "galleri" + (lag.length > 5 ? " manga" : "") }, lag.map(([id, l]) => {
      const poang = data.rattning[runda]?.[id]?.teckning;
      return el("li", {}, bild(id),
        el("p", {}, el("span", {}, l.namn), el("strong", {}, poang === undefined ? "" : `${poang} p`)));
    })));
}

// ---------- Prisutdelning ----------

const vanta = (ms) => new Promise((klar) => setTimeout(klar, ms));

async function ritaSlut() {
  const min = visarNu;
  const lista = placeringar(data.lag, summera(rundorI(data.aktivt.quiz, data.rundor)));
  const resten = lista.filter((l) => l.plats > 3);
  const text = el("h1", { class: "mittrubrik" }, "Prisutdelning");
  const under = el("ol", { class: "stallning resten" });

  // Tvåan står till vänster, ettan i mitten och trean till höger.
  // Lag med samma plats delar på ett trappsteg.
  const trappsteg = {};
  const pall = el("div", { class: "pall" }, [2, 1, 3].map((plats) => {
    const uppe = el("div", { class: "uppe" });
    const block = el("div", { class: "block" }, el("p", { class: "siffra" }, String(plats)));
    trappsteg[plats] = { uppe, block };
    return el("div", { class: `trappsteg plats${plats}` }, uppe, block);
  }));
  function stall(l, hoppa) {
    const { uppe, block } = trappsteg[l.plats];
    uppe.append(el("div", { class: "pristagare" + (hoppa ? " hoppar" : "") },
      el("div", { class: "hopp" }, glorp(l, l.plats === 1 ? "nojd" : "misstanksam"))));
    block.append(el("p", { class: hoppa ? "tonas" : "" }, `${l.namn}, ${visaPoang(l.poang)} p`));
  }

  // Rita slutläget först, så att storleken blir rätt från början.
  for (const l of lista) if (l.plats <= 3) stall(l, false);
  under.append(...resten.map(stallningsrad));
  text.textContent = vinnartext(lista);
  visaPaSkarm(text, pall, under);
  // Redan visad, till exempel om sidan laddas om: då är det klart här.
  if (data.aktivt.prisutdelat || !lista.length) return;

  // Töm pallen och låt lagen komma ett i taget.
  text.textContent = "Prisutdelning";
  under.replaceChildren();
  for (const { uppe, block } of Object.values(trappsteg)) {
    uppe.replaceChildren();
    block.replaceChildren(block.firstChild);     // siffran får stå kvar
  }

  await vanta(2500);
  for (const l of resten.reverse()) {
    if (visarNu !== min) return;
    under.prepend(stallningsrad(l));
    await vanta(1300);
  }
  for (const plats of [3, 2, 1]) {
    const har = lista.filter((l) => l.plats === plats);
    if (!har.length) continue;
    if (visarNu !== min) return;
    text.textContent = plats === 1 ? "Och vinnaren är …" : `På plats ${plats} …`;
    await vanta(plats === 1 ? 2600 : 1500);
    for (const l of har) {
      if (visarNu !== min) return;
      stall(l, true);
      await vanta(2400);                         // så lång tid tar hoppen
    }
  }
  if (visarNu !== min) return;
  text.textContent = vinnartext(lista);
  passaIn();                                     // om fönstret ändrades under tiden
  konfetti();
  spara({ "aktivt/prisutdelat": true });         // nu får mobilerna visa resultatet
}

function vinnartext(lista) {
  const namn = lista.filter((l) => l.plats === 1).map((l) => l.namn);
  if (!namn.length) return "Quizet är slut";
  if (namn.length === 1) return `${namn[0]} vinner!`;
  return namn.length === 2 ? `Delad seger: ${namn.join(" och ")}` : `Delad seger för ${namn.length} lag!`;
}

// ---------- Skärmen ----------

const helskarm = document.getElementById("helskarm");
helskarm.hidden = !document.fullscreenEnabled;
helskarm.onclick = () => document.documentElement.requestFullscreen();
document.addEventListener("fullscreenchange", () => { helskarm.hidden = Boolean(document.fullscreenElement); });

function musikfel() {
  visaFel("Musiken kunde inte spelas. Ladda om sidan och försök igen.");
}

// Första klicket eller tangenten, var som helst på sidan, sätter i gång ljudet.
const musikknapp = document.getElementById("musik");
for (const handelse of ["click", "keydown"]) {
  document.addEventListener(handelse, () => {
    musikknapp.hidden = true;
    slaPaLjud().catch(musikfel);
  }, { once: true });
}

// Hindrar datorn från att släcka skärmen. Alla webbläsare kan inte det.
async function hallVaken() {
  try {
    if (!document.hidden) await navigator.wakeLock?.request("screen");
  } catch { /* gör inget, skärmen kan bara släckas som vanligt */ }
}
document.addEventListener("visibilitychange", hallVaken);
hallVaken();
