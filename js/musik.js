// Bakgrundsmusiken på storskärmen. Låtarna görs av Python-filerna i mappen musik.

// slinga: låtens längd i sekunder (32 takter med 4 slag). volym: 0 är tyst, 1 är full styrka.
export const LATAR = {
  svartapisten: { namn: "Svarta pisten", slinga: 32 * 4 * (60 / 86), volym: 0.42 },
  skidliften: { namn: "Skidliften", slinga: 32 * 4 * (60 / 92), volym: 0.5 },
};
export const valdLat = (ljud) => (LATAR[ljud.lat] ? ljud.lat : "svartapisten");

const FORSTA = 1;                                // slingan börjar en sekund in i filen

let ljud, volym, spelare;                        // skapas vid första klicket
let lat = "";                                    // låten som ska spelas, tom när det ska vara tyst
let laddad = "";                                 // låten som spelaren har

// Webbläsare tillåter inte ljud förrän någon har klickat på sidan.
export async function slaPaLjud() {
  if (ljud) return;
  ljud = new AudioContext();
  volym = ljud.createGain();
  volym.gain.value = 0;
  volym.connect(ljud.destination);
  await byt();
}

// Tonar in låten, eller ut om namnet är tomt. Musiken pausas när den är tyst
// och fortsätter sedan där den var.
export async function spelaMusik(ny) {
  if (ny === lat) return;
  lat = ny;
  if (ljud) await byt();
}

async function byt() {
  if (lat && lat !== laddad) {
    const vill = lat;
    const svar = await fetch(`musik/${vill}.mp3`);
    const fil = await ljud.decodeAudioData(await svar.arrayBuffer());
    if (lat !== vill) return;                    // någon hann ändra sig under tiden
    spelare?.stop();
    spelare = ljud.createBufferSource();
    spelare.buffer = fil;
    spelare.loop = true;
    spelare.loopStart = FORSTA;
    spelare.loopEnd = FORSTA + LATAR[vill].slinga;
    spelare.connect(volym);
    spelare.start(0, FORSTA);
    laddad = vill;
  }
  if (lat) ljud.resume();
  volym.gain.cancelScheduledValues(ljud.currentTime);
  volym.gain.setTargetAtTime(lat ? LATAR[lat].volym : 0, ljud.currentTime, lat ? 0.6 : 0.2);
  setTimeout(() => { if (!lat) ljud.suspend(); }, 1500);
}
