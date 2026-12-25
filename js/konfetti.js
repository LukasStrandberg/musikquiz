// Konfetti och lite snö över hela skärmen i några sekunder.
const FARGER = ["#c33d26", "#e8772e", "#f2b233", "#8fce4a", "#ffffff"];

export function konfetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "konfetti";
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  const bitar = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: -Math.random() * canvas.height,
    fart: 160 + Math.random() * 200,             // pixlar per sekund
    sving: Math.random() * 6,
    storlek: 6 + Math.random() * 7,
    farg: FARGER[Math.floor(Math.random() * FARGER.length)],
  }));
  const start = performance.now();

  function rita(tid) {
    const t = (tid - start) / 1000;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const b of bitar) {
      ctx.save();
      ctx.translate(b.x + Math.sin(t * 2 + b.sving) * 24, b.y + b.fart * t);
      ctx.rotate(t * 3 + b.sving);
      ctx.fillStyle = b.farg;
      ctx.fillRect(-b.storlek / 2, -b.storlek / 4, b.storlek, b.storlek / 2);
      ctx.restore();
    }
    if (t < 7) requestAnimationFrame(rita);
    else canvas.remove();
  }
  requestAnimationFrame(rita);
}
