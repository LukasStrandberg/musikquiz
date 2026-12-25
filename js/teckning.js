// Ritytan i rundtypen "Rita albumomslag".
//
// En teckning sparas som text med ett streck per del, skilda med semikolon.
// Varje streck är: färgnummer, pennstorlek, x, y, x, y ...
// Ytan är alltid 1000 x 1000, hur stor den än visas. Exempel: "0 1 100 100 250 300"
import { el, sakerKnapp } from "./hjalp.js";

const FARGER = [
  ["Svart", "#1d1d1f"], ["Vit", "#ffffff"], ["Röd", "#d62828"], ["Orange", "#f3862b"],
  ["Gul", "#ffd23f"], ["Grön", "#2f9e44"], ["Blå", "#1f6fd1"], ["Brun", "#8a5a3b"],
];
const STORLEKAR = [["Smal", 8], ["Mellan", 24], ["Bred", 70]];
const YTA = 1000;

const tillStreck = (text) => (text ? text.split(";").map((s) => s.split(" ").map(Number)) : []);
const tillText = (streck) => streck.map((s) => s.join(" ")).join(";");

function ritaStreck(ctx, [farg, storlek, ...p]) {
  ctx.strokeStyle = FARGER[farg][1];
  ctx.lineWidth = STORLEKAR[storlek][1];
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  // Mjuka kurvor: varje punkt drar i linjen mellan mittpunkterna.
  for (let i = 2; i < p.length - 2; i += 2) {
    ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  }
  ctx.lineTo(p[p.length - 2] + 0.1, p[p.length - 1]);   // 0.1 gör att även en prick syns
  ctx.stroke();
}

function ritaAllt(canvas, streck) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, YTA, YTA);
  for (const s of streck) ritaStreck(ctx, s);
}

// Visar en färdig teckning.
export function visaTeckning(text) {
  const canvas = el("canvas", { class: "teckning", width: YTA, height: YTA });
  ritaAllt(canvas, tillStreck(text));
  return canvas;
}

// Rityta med verktyg. andrat(text) körs efter varje streck.
export function ritYta(text, andrat) {
  const streck = tillStreck(text);
  const canvas = el("canvas", { class: "teckning ritbar", width: YTA, height: YTA });
  let farg = 0, storlek = 1, pagaende = null;

  const rita = () => ritaAllt(canvas, pagaende ? [...streck, pagaende] : streck);
  const klart = () => { rita(); andrat(tillText(streck)); };

  function punkt(e) {
    const ruta = canvas.getBoundingClientRect();
    const inom = (v) => Math.round(Math.min(1, Math.max(0, v)) * YTA);
    return [inom((e.clientX - ruta.left) / ruta.width), inom((e.clientY - ruta.top) / ruta.height)];
  }

  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button) return;
    canvas.setPointerCapture(e.pointerId);
    const p = punkt(e);
    pagaende = [farg, storlek, ...p, ...p];
    rita();
  };
  canvas.onpointermove = (e) => {
    if (!pagaende || !e.isPrimary) return;
    for (const h of e.getCoalescedEvents?.() || [e]) {
      const [x, y] = punkt(h);
      const [fx, fy] = pagaende.slice(-2);
      if (Math.hypot(x - fx, y - fy) >= 5) pagaende.push(x, y);   // hoppa över onödiga punkter
    }
    rita();
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (!pagaende || !e.isPrimary) return;
    streck.push(pagaende);
    pagaende = null;
    klart();
  };

  // En rad med knappar där en i taget är vald.
  function valrad(namn, alternativ, vald, valj) {
    const knappar = alternativ.map((knapp, i) => {
      knapp.type = "button";
      knapp.onclick = () => { valj(i); markera(i); };
      return knapp;
    });
    const markera = (i) => knappar.forEach((k, j) => k.setAttribute("aria-pressed", i === j));
    markera(vald);
    const rad = el("div", { class: "rad verktyg" }, knappar);
    rad.setAttribute("role", "group");
    rad.setAttribute("aria-label", namn);
    return rad;
  }

  function fargknapp([namn, kod]) {
    const knapp = el("button", { class: "farg", title: namn });
    knapp.style.background = kod;
    knapp.setAttribute("aria-label", namn);
    return knapp;
  }

  rita();
  return el("div", {},
    valrad("Färg", FARGER.map(fargknapp), farg, (i) => { farg = i; }),
    valrad("Pennstorlek", STORLEKAR.map(([namn]) => el("button", { class: "ljus storlek" }, namn)),
      storlek, (i) => { storlek = i; }),
    canvas,
    el("div", { class: "rad verktyg" },
      el("button", { type: "button", class: "ljus", onclick: () => { streck.pop(); klart(); } }, "Ångra"),
      sakerKnapp("Rensa", () => { streck.length = 0; klart(); })));
}
