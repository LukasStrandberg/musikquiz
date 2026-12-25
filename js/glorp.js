// Maskoten Glorp. Allt ritas som SVG, så det blir skarpt i alla storlekar.
//
// Ny färg eller nytt tillbehör: lägg till en rad i FARGER eller SAKER.
// Ritytan är 400 x 400, med ögonen vid y = 238 och hjässan vid y = 105.

// [namn, päls, skugga, nos och mun]
export const FARGER = {
  gron: ["Grön", "#8fce4a", "#6fb035", "#3f6b1d"],
  bla: ["Blå", "#74bdec", "#4f9acb", "#1f4f73"],
  rosa: ["Rosa", "#f4a3bb", "#dc7d9a", "#8a2f4c"],
  lila: ["Lila", "#bba0ea", "#987ad1", "#4b3185"],
  gul: ["Gul", "#f7d558", "#dfb02f", "#7a5a08"],
  orange: ["Orange", "#f7a261", "#dc7f39", "#7d3c0d"],
};

// bak ritas bakom Glorp, fram ritas framför ansiktet men bakom antennerna.
export const SAKER = {
  ingen: { namn: "Inget" },
  goggles: {
    namn: "Skidglasögon",
    fram: `<path d="M47 180 C110 150 285 150 352 180 L346 158 C290 128 105 128 54 158Z" fill="#43210f"/>
      <path d="M112 134 C160 122 236 122 284 134 C298 138 300 190 282 194 C254 200 222 196 212 184 C204 176 192 176 184 184 C174 196 142 200 114 194 C96 190 98 138 112 134Z" fill="#fff6e0" />
      <path d="M121 143 C165 133 231 133 275 143 C284 146 286 182 274 185 C250 190 228 186 219 176 C207 164 189 164 177 176 C168 186 146 190 122 185 C110 182 112 146 121 143Z" fill="#e8772e"/>
      <path d="M136 151 L160 148 L142 178 L126 176Z" fill="#fbc27f"/>`,
  },
  mossa: {
    namn: "Mössa",
    fram: `<circle cx="192" cy="72" r="27" fill="#f2b233"/>
      <path d="M62 176 C76 112 134 86 194 86 C258 86 318 112 338 176Z" fill="#c33d26"/>
      <path d="M86 132 C150 106 246 106 314 134 L324 152 C250 122 144 122 76 150Z" fill="#f2b233"/>
      <path d="M58 158 C140 134 260 134 342 158 C352 162 354 186 344 190 C262 166 138 166 56 190 C46 186 48 162 58 158Z" fill="#fff6e0"/>`,
  },
  hjalm: {
    namn: "Hjälm",
    fram: `<path d="M44 190 C58 290 118 352 200 366 C284 352 342 290 354 190" fill="none" stroke="#43210f" stroke-width="9"/>
      <path d="M40 196 C38 118 104 78 196 78 C292 78 360 118 360 196 C300 164 100 164 40 196Z" fill="#c33d26"/>
      <path d="M180 79 L214 79 L222 172 L174 172Z" fill="#fff6e0"/>
      <g fill="#7f2416"><rect x="80" y="126" width="46" height="12" rx="6" transform="rotate(-24 103 132)"/><rect x="274" y="126" width="46" height="12" rx="6" transform="rotate(24 297 132)"/></g>`,
  },
  halsduk: {
    namn: "Halsduk",
    fram: `<path d="M24 326 C90 382 310 382 368 326 C382 340 384 366 376 378 C300 418 96 418 20 378 C12 362 14 340 24 326Z" fill="#c33d26"/>
      <path d="M262 358 L322 346 L336 400 L270 400Z" fill="#a82f1b"/>
      <g fill="#f2b233"><path d="M92 362 L112 369 L106 402 L84 398Z"/><path d="M176 374 L198 375 L198 408 L174 407Z"/><path d="M267 380 L330 370 L333 384 L269 393Z"/></g>`,
  },
  stavar: {
    namn: "Stavar",
    bak: `<g stroke-linecap="round"><path d="M34 74 L330 400 M366 74 L70 400" stroke="#43210f" stroke-width="11"/>
      <path d="M28 66 L62 104 M372 66 L338 104" stroke="#c33d26" stroke-width="24"/></g>`,
  },
};

// Bara för startsidan, så de går inte att välja som lag.
const HORLURAR = {
  fram: `<path d="M22 226 C22 44 372 44 372 226" fill="none" stroke="#43210f" stroke-width="17"/>
    <g fill="#c33d26"><rect x="-6" y="184" width="50" height="104" rx="24"/><rect x="350" y="184" width="50" height="104" rx="24"/></g>
    <g fill="#43210f"><rect x="36" y="194" width="20" height="84" rx="10"/><rect x="338" y="194" width="20" height="84" rx="10"/></g>
    <g fill="#f2b233"><circle cx="17" cy="236" r="11"/><circle cx="377" cy="236" r="11"/></g>`,
};

// [ögon, mun] för varje min. FARG byts mot nosens färg.
const linje = (d) => `<path d="${d}" fill="none" stroke="FARG" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const MINER = {
  misstanksam: [
    `<g fill="#17240f"><path d="M116 226 C136 218 172 222 190 247 C170 258 134 254 116 226Z"/><ellipse cx="298" cy="238" rx="23" ry="19"/></g>
     <g fill="#fff"><circle cx="164" cy="238" r="5"/><circle cx="305" cy="231" r="6"/></g>`,
    linje("M247 300 L247 313 C240 322 224 323 212 319 M247 313 C254 322 270 323 283 316"),
  ],
  nojd: [
    `<g fill="none" stroke="#17240f" stroke-width="11" stroke-linecap="round"><path d="M120 248 C134 224 172 224 186 248"/><path d="M272 246 C282 224 314 224 324 246"/></g>`,
    `<path d="M206 308 C214 346 280 346 290 306 C272 316 256 314 247 306 C238 315 222 317 206 308Z" fill="FARG"/>`,
  ],
  besviken: [
    `<g fill="#17240f"><path d="M118 238 L186 228 C190 252 176 262 156 262 C136 262 122 254 118 238Z"/><path d="M274 228 L324 236 C322 254 312 261 298 261 C282 261 273 248 274 228Z"/></g>
     <g fill="#fff"><circle cx="160" cy="246" r="5"/><circle cx="302" cy="245" r="5"/></g>`,
    linje("M247 300 L247 311 M216 331 C228 315 268 315 280 329"),
  ],
};

// Ger ett SVG-element. Exempel: glorp({ farg: "bla", sak: "mossa" }, "nojd")
export function glorp({ farg, sak } = {}, min = "misstanksam") {
  const [, pals, skugga, nos] = FARGER[farg] || FARGER.gron;
  const { bak = "", fram = "" } = sak === "horlurar" ? HORLURAR : SAKER[sak] || SAKER.ingen;
  const synligPanna = !fram || sak === "halsduk" || sak === "horlurar";
  const [ogon, mun] = MINER[min];
  const mall = document.createElement("template");
  mall.innerHTML = `<svg class="glorp" viewBox="0 0 400 400" overflow="visible" aria-hidden="true">
    ${bak}
    <path fill="${pals}" d="M16 400 C32 372 30 345 26 312 C21 280 22 258 21 238 C7 214 5 196 13 187 C22 177 40 178 58 180 C84 128 134 105 196 105 C262 105 314 130 341 181 C357 178 374 178 381 188 C389 200 382 220 367 238 C369 266 367 290 363 314 C360 346 366 374 388 400Z"/>
    <path fill="${skugga}" d="M16 400 C32 372 30 345 26 312 C70 366 130 384 200 384 C274 384 330 362 363 314 C360 346 366 374 388 400Z"/>
    <path fill="none" stroke="${synligPanna ? skugga : "none"}" stroke-width="7" stroke-linecap="round" d="M168 135 C174 152 176 164 176 178M200 129 L200 170M232 135 C227 152 225 164 225 178"/>
    ${ogon}
    <path fill="${nos}" d="M229 283 C238 278 256 278 265 283 C263 294 254 300 247 300 C240 300 231 294 229 283Z"/>
    ${mun.replaceAll("FARG", nos)}
    ${fram}
    <g fill="${pals}">
      <path d="M108 160 C113 130 113 95 112 62 L139 62 C139 95 143 130 152 152 C136 146 120 150 108 160Z"/><circle cx="125" cy="46" r="23"/>
      <path d="M234 146 C240 120 243 85 243 50 L265 50 C265 85 268 120 280 156 C266 144 250 140 234 146Z"/><circle cx="254" cy="36" r="21"/>
    </g>
  </svg>`;
  return mall.content.firstElementChild;
}
