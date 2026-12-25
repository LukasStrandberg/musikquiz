// Kartan i rundtypen "Plats". Ritas med biblioteket Leaflet (lib/leaflet)
// och kartbilder från OpenStreetMap. Deltagarna får en blank karta med bara
// landgränser när de gissar. Den ritas från lib/varldskarta.json.
//
// En plats sparas som text med latitud och longitud, t.ex. "59.3293,18.0686".
import { el } from "./hjalp.js";
import { FARGER } from "./glorp.js";

// Närmare än så här många km ger så här många poäng.
const PLATSPOANG = [[50, 3], [250, 2], [1000, 1]];

const tolka = (plats) => plats.split(",").map(Number);

// Avståndet i km längs jordytan (haversine), eller null om någon plats saknas.
export function avstandKm(a, b) {
  if (!a || !b) return null;
  const rad = Math.PI / 180;
  const [lat1, lng1] = tolka(a);
  const [lat2, lng2] = tolka(b);
  const h = Math.sin((lat2 - lat1) * rad / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lng2 - lng1) * rad / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function platspoang(svar, facit) {
  const km = avstandKm(svar, facit);
  return km === null ? 0 : PLATSPOANG.find(([grans]) => km <= grans)?.[1] || 0;
}

export function avstandText(svar, facit) {
  const km = avstandKm(svar, facit);
  if (km === null) return svar ? "" : "ingen pin";
  return `${km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km).toLocaleString("sv-SE")} km ifrån`;
}

// Skapar en karta. Den startar först när rutan syns, för Leaflet behöver
// veta hur stor den är (facit ligger t.ex. dolt tills man öppnar det).
function skapaKarta(nar, blank = false) {
  const ruta = el("div", { class: "karta" });
  let karta, startar = false;
  new ResizeObserver(async () => {
    if (karta) return karta.invalidateSize();
    if (startar || !ruta.clientWidth) return;
    startar = true;
    const L = await import("../lib/leaflet/leaflet-src.esm.js");
    const varld = blank ? await hamtaVarld() : null;
    if (!ruta.isConnected) return;
    karta = L.map(ruta, { scrollWheelZoom: false, worldCopyJump: true, trackResize: false, minZoom: 1, preferCanvas: true })
      .setView([30, 10], 1);
    if (blank) {
      karta.setMaxZoom(8);
      L.geoJSON(varld, {
        interactive: false,
        style: { color: "#8a8f7c", weight: 1, fillColor: "#f4f1e4", fillOpacity: 1 },
        attribution: "Natural Earth",
      }).addTo(karta);
    } else L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(karta);
    nar(L, karta);
  }).observe(ruta);
  return ruta;
}

// Landgränserna hämtas en gång och delas av alla kartor på sidan.
let varldskarta;
const hamtaVarld = () => (varldskarta ??= fetch("lib/varldskarta.json").then((svar) => svar.json()));

// Karta där man trycker för att sätta ut eller flytta en pin.
// blank betyder att inga platsnamn visas.
export function valjPlats(plats, andrat, blank = false) {
  const text = el("p", { class: "svag" }, plats ? "Pinnen är utsatt. Tryck för att flytta den."
    : "Tryck på kartan för att sätta ut en pin. Zooma med + och −.");
  const ruta = skapaKarta((L, karta) => {
    let pin;
    function satt(punkt) {
      if (pin) return pin.setLatLng(punkt);
      pin = L.marker(punkt, { draggable: true, alt: "Pin" }).addTo(karta);
      pin.on("dragend", () => spara(pin.getLatLng()));
    }
    function spara(punkt) {
      const p = punkt.wrap();
      satt(punkt);
      text.textContent = "Pinnen är utsatt. Tryck för att flytta den.";
      andrat(`${p.lat.toFixed(4)},${p.lng.toFixed(4)}`);
    }
    if (plats) {
      satt(tolka(plats));
      karta.setView(tolka(plats), 5);
    }
    karta.on("click", (e) => spara(e.latlng));
  }, blank);
  return el("div", {}, ruta, text);
}

// Karta med rätt plats och lagens pinnar.
// pinnar är t.ex. [{ namn: "Lag 1", farg: "bla", plats: "59.3,18.1" }].
export function visaPlatser(facit, pinnar) {
  return skapaKarta((L, karta) => {
    const punkter = [];
    const etikett = (namn) => el("span", {}, namn);
    for (const { namn, farg, plats } of pinnar.filter((p) => p.plats)) {
      punkter.push(tolka(plats));
      L.circleMarker(tolka(plats), { radius: 9, color: "#43210f", weight: 2, fillColor: (FARGER[farg] || FARGER.gron)[1], fillOpacity: 1 })
        .bindTooltip(etikett(namn), { permanent: true, direction: "right", offset: [8, 0] })
        .addTo(karta);
    }
    if (facit) {
      punkter.push(tolka(facit));
      L.marker(tolka(facit), { alt: "Rätt plats" })
        .bindTooltip(etikett("Rätt plats"), { permanent: true, direction: "left", offset: [-14, -14], className: "facitpin" })
        .addTo(karta);
    }
    if (punkter.length) karta.fitBounds(punkter, { padding: [45, 45], maxZoom: 9 });
  });
}
