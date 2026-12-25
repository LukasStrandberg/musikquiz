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

// fram ritas framför Glorp. PALS och SKUGGA byts mot hans färger. Antennerna är alltid bakom
// huvudet, så att de sticker upp ovanför mössor och hjälmar.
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
  skidor: {
    namn: "Skidor",
    fram: `<g transform="translate(122 408) rotate(-20)">
      <path d="M-25 20 L-25 -292 C-25 -318 -20 -330 -14 -334 C-8 -330 -3 -318 -3 -292 L-3 20Z" fill="#c33d26" stroke="#fff6e0" stroke-width="4"/><path d="M-23 -262 L-23 -292 C-23 -314 -19 -326 -14 -330 C-9 -326 -5 -314 -5 -292 L-5 -262Z" fill="#f2b233"/><rect x="-21" y="-160" width="14" height="46" rx="4" fill="#43210f"/>
      <path d="M3 20 L3 -292 C3 -318 8 -330 14 -334 C20 -330 25 -318 25 -292 L25 20Z" fill="#c33d26" stroke="#fff6e0" stroke-width="4"/><path d="M5 -262 L5 -292 C5 -314 9 -326 14 -330 C19 -326 23 -314 23 -292 L23 -262Z" fill="#f2b233"/><rect x="7" y="-160" width="14" height="46" rx="4" fill="#43210f"/></g>
      <path d="M186 402 C160 372 130 358 96 352" fill="none" stroke="SKUGGA" stroke-width="58" stroke-linecap="round"/>
      <path d="M186 402 C160 372 130 358 96 352" fill="none" stroke="PALS" stroke-width="48" stroke-linecap="round"/>
      <path d="M76 344 L90 347 M75 358 L89 358" stroke="SKUGGA" stroke-width="5" stroke-linecap="round"/>`,
  },
};

// Bara för startsidan, så de går inte att välja som lag.
const HORLURAR = {
  fram: `<path d="M22 226 C22 44 372 44 372 226" fill="none" stroke="#43210f" stroke-width="17"/>
    <g fill="#c33d26"><rect x="-6" y="184" width="50" height="104" rx="24"/><rect x="350" y="184" width="50" height="104" rx="24"/></g>
    <g fill="#43210f"><rect x="36" y="194" width="16" height="84" rx="10"/><rect x="342" y="194" width="16" height="84" rx="10"/></g>
    <g fill="#f2b233"><circle cx="17" cy="236" r="11"/><circle cx="377" cy="236" r="11"/></g>`,
};

// [ögon, mun] för varje min. FARG byts mot nosens färg.
const linje = (d) => `<path d="${d}" fill="none" stroke="FARG" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const MINER = {
  misstanksam: [
    `<g fill="#17240f"><path d="M113 236 C124 217 168 216 188 245 C170 262 128 262 113 236Z"/><path d="M328 237 C318 218 280 217 264 242 C278 262 316 262 328 237Z"/></g>
     <g fill="#fff"><circle cx="158" cy="233" r="6"/><circle cx="304" cy="233" r="6"/></g>
     <g fill="#fff" opacity="0.5"><circle cx="143" cy="245" r="3"/><circle cx="290" cy="245" r="3"/></g>`,
    linje("M247 302 L247 316 M206 326 C222 324 236 323 247 316 C258 323 272 324 287 322"),
  ],
  nojd: [
    `<g fill="none" stroke="#17240f" stroke-width="11" stroke-linecap="round"><path d="M120 248 C134 224 172 224 186 248"/><path d="M272 246 C282 224 314 224 324 246"/></g>`,
    `<path d="M206 308 C214 346 280 346 290 306 C272 316 256 314 247 306 C238 315 222 317 206 308Z" fill="FARG"/>`,
  ],
  besviken: [
    `<g fill="#17240f"><path d="M114 240 L186 230 C190 254 174 264 154 264 C134 264 118 256 114 240Z"/><path d="M266 230 L328 240 C325 257 312 264 296 264 C277 264 263 252 266 230Z"/></g>
     <g fill="#fff"><circle cx="158" cy="247" r="5"/><circle cx="298" cy="247" r="5"/></g>`,
    linje("M247 302 L247 313 M212 334 C226 317 268 317 282 332"),
  ],
};

// Ger ett SVG-element. Exempel: glorp({ farg: "bla", sak: "mossa" }, "nojd")
export function glorp({ farg, sak } = {}, min = "misstanksam") {
  const [, pals, skugga, nos] = FARGER[farg] || FARGER.gron;
  const { fram = "" } = sak === "horlurar" ? HORLURAR : SAKER[sak] || SAKER.ingen;
  const synligPanna = !["goggles", "mossa", "hjalm"].includes(sak);
  const [ogon, mun] = MINER[min];
  const mall = document.createElement("template");
  mall.innerHTML = `<svg class="glorp" viewBox="0 0 400 400" overflow="visible" style="clip-path: inset(-10% -10% 0)" aria-hidden="true">
    <g fill="${pals}">
      <path d="M84 170 C108 130 116 90 117 44 L135 44 C136 90 146 128 172 160Z"/><circle cx="126" cy="34" r="21"/>
      <path d="M214 160 C238 124 246 84 246 36 L264 36 C265 84 276 124 304 164Z"/><circle cx="255" cy="26" r="20"/>
    </g>
    <path fill="${pals}" d="M16 400 C32 372 30 345 26 312 L10 306 L23 292 L7 282 L22 270 L21 238 C7 214 5 196 13 187 C22 177 40 178 58 180 C80 132 126 107 178 105 L184 94 L194 104 L205 91 L211 105 C268 107 314 132 341 181 C357 178 374 178 381 188 C389 200 382 220 367 238 L368 270 L383 282 L367 292 L380 306 L363 314 C360 346 366 374 388 400Z"/>
    <path fill="${skugga}" d="M16 400 C32 372 30 345 26 312 C70 366 130 384 200 384 C274 384 330 362 363 314 C360 346 366 374 388 400Z"/>
    <path fill="${skugga}" opacity="0.45" d="M247 262 C284 264 314 292 312 322 C308 354 276 366 244 366 C210 366 178 354 180 324 C182 292 212 262 247 262Z"/>
    <path fill="none" stroke="${skugga}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M30 206 C36 216 40 224 42 236 M365 206 C359 216 356 224 354 236 M126 276 C142 283 160 283 174 277 M284 276 C296 282 310 281 320 275"/>
    <path fill="none" stroke="${synligPanna ? skugga : "none"}" stroke-width="7" stroke-linecap="round" d="M160 128 C170 150 174 172 174 194 M200 124 L200 172 M240 128 C230 150 226 172 226 194"/>
    ${ogon}
    <path fill="${nos}" d="M229 283 C238 278 256 278 265 283 C263 294 254 302 247 302 C240 302 231 294 229 283Z"/>
    ${mun.replaceAll("FARG", nos)}
    ${fram.replaceAll("PALS", pals).replaceAll("SKUGGA", skugga)}
  </svg>`;
  return mall.content.firstElementChild;
}
