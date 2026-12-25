// Bakgrundsmusiken på storskärmen. Låten görs av musik/glorp.py.

const VOLYM = 0.5;                               // 0 är tyst, 1 är full styrka
const SLINGA = 32 * 4 * (60 / 92);               // 32 takter i 92 slag per minut, i sekunder
const FORSTA = 1;                                // slingan börjar en sekund in i filen

let ljud, volym;                                 // skapas vid första klicket
let skaSpela = false;

// Webbläsare tillåter inte ljud förrän någon har klickat på sidan.
export async function slaPaLjud() {
  if (ljud) return;
  ljud = new AudioContext();
  volym = ljud.createGain();
  volym.gain.value = 0;
  volym.connect(ljud.destination);

  const svar = await fetch("musik/glorp.mp3");
  const spelare = ljud.createBufferSource();
  spelare.buffer = await ljud.decodeAudioData(await svar.arrayBuffer());
  spelare.loop = true;
  spelare.loopStart = FORSTA;
  spelare.loopEnd = FORSTA + SLINGA;
  spelare.connect(volym);
  spelare.start(0, FORSTA);
  tona();
}

// Tonar in eller ut musiken. Den pausas när den är tyst och fortsätter sedan där den var.
export function spelaMusik(ska) {
  if (ska === skaSpela) return;
  skaSpela = ska;
  if (ljud) tona();
}

function tona() {
  if (skaSpela) ljud.resume();
  volym.gain.cancelScheduledValues(ljud.currentTime);
  volym.gain.setTargetAtTime(skaSpela ? VOLYM : 0, ljud.currentTime, skaSpela ? 0.6 : 0.2);
  setTimeout(() => { if (!skaSpela) ljud.suspend(); }, 1500);
}
