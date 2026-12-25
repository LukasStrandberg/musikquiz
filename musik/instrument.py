"""Instrumenten och mixen som låtarna delar. Allt ljud räknas fram, inga inspelningar används.

En låt är en egen fil som använder klassen Lat. Kör låtens fil när den ska ändras:
    pip install numpy      (ffmpeg behövs också)
    python3 skidliften.py  skriver skidliften.mp3
"""
import subprocess
import numpy as np

SR = 44100
slump = np.random.default_rng(7)

TONER = {"C": 0, "C#": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "Bb": 10, "B": 11}


def hz(ton):
    """D5 -> 587 Hz"""
    return 440 * 2 ** ((TONER[ton[:-1]] + 12 * (int(ton[-1]) + 1) - 69) / 12)


def tid(sek):
    return np.arange(int(sek * SR)) / SR


def filtrera(x, lag=None, hog=None):
    """Mjukt filter: tar bort det under `lag` Hz och det över `hog` Hz."""
    f = np.fft.rfftfreq(x.shape[-1], 1 / SR)
    g = np.ones_like(f)
    if hog:
        g /= np.sqrt(1 + (f / hog) ** 4)
    if lag:
        g *= (f / lag) ** 2 / np.sqrt(1 + (f / lag) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * g, x.shape[-1])


def tona(x, ut=0.01):
    """Kort uttoning så att det inte knäpper."""
    n = min(len(x), int(ut * SR))
    x[-n:] *= np.linspace(1, 0, n)
    return x


# ---------- Instrument ----------

def bastrumma():
    t = tid(0.38)
    f = 46 + 120 * np.exp(-t * 38)
    return tona(np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)) + 0.25 * np.exp(-t * 700))


def tungbas(ton, langd, fran=None):
    """808-bas: lång, hårt drivet ljud som kan glida in från en annan ton."""
    t = tid(langd)
    f = np.full(len(t), hz(ton))
    if fran:
        f = hz(ton) * (hz(fran) / hz(ton)) ** np.exp(-t * 11)
    fas = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(fas) * (1 + 0.8 * np.exp(-t * 30))
    x = 0.65 * np.tanh(2.6 * x) + 0.35 * np.tanh(6 * np.sin(fas + 0.4) + 1.2)
    return tona(x * np.minimum(t / 0.004, 1) * np.exp(-t * 1.3), 0.05)


def knapp(ton):
    """Kort, torr och låg synt, som en dämpad sträng. Övertonerna dör först."""
    t = tid(0.32)
    f = hz(ton)
    x = sum(np.sin(2 * np.pi * k * f * d * t) / k ** 0.9 * np.exp(-t * (7 + 3.2 * k))
            for k in range(1, 15) for d in (0.997, 1.003))
    return tona(np.tanh(0.7 * x) * np.minimum(t / 0.003, 1), 0.03)


def horn(toner, langd):
    """Kort blåsstöt i lågt läge. Ljusnar snabbt och mörknar sedan."""
    t = tid(langd)
    ljus = 2 + 7 * np.minimum(t / 0.04, 1) * np.exp(-t * 6)
    x = sum(np.sin(2 * np.pi * k * hz(n) * d * t) / k * np.exp(-k / ljus)
            for n in toner for k in range(1, 20) for d in (0.996, 1.004))
    return tona(np.tanh(x / len(toner)) * np.minimum(t / 0.015, 1), 0.05)


def virvel():
    t = tid(0.3)
    brus = filtrera(slump.normal(size=len(t)), 1100, 7500) * np.exp(-t * 20)
    klapp = filtrera(slump.normal(size=len(t)), 900, 3000) * sum(
        np.where(t > d, np.exp(-(t - d) * 90), 0) for d in (0, 0.011, 0.023))
    return tona(0.55 * brus + 0.5 * klapp + 0.6 * np.sin(2 * np.pi * (185 * t + 1.2 * (1 - np.exp(-t * 60)))) * np.exp(-t * 24))


def hihat(langd=0.05):
    t = tid(langd * 4)
    return tona(filtrera(slump.normal(size=len(t)), 7500, 13000) * np.exp(-t / langd * 1.6))


def bas(ton, langd, fran=None):
    """Rund bas med lite övertoner, så att den hörs även i små högtalare."""
    t = tid(langd)
    f = np.full(len(t), hz(ton))
    if fran:
        f = hz(ton) + (hz(fran) - hz(ton)) * np.exp(-t * 16)
    fas = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(1.6 * np.sin(fas) + 0.35 * np.sin(2 * fas) * np.exp(-t * 5))
    return tona(x * np.minimum(t / 0.006, 1) * np.exp(-t * 1.6), 0.04)


def marimba(ton):
    t = tid(0.7)
    f = hz(ton)
    return tona(np.minimum(t / 0.002, 1) * (
        np.sin(2 * np.pi * f * t) * np.exp(-t * 8)
        + 0.32 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 24)
        + 0.1 * np.sin(2 * np.pi * 9.2 * f * t) * np.exp(-t * 60)))


def piano(toner, langd):
    """Elpiano: FM-ljud som blir mjukare medan det klingar."""
    t = tid(langd)
    x = sum(np.sin(2 * np.pi * hz(n) * t + (1.1 * np.exp(-t * 5) + 0.15) * np.sin(2 * np.pi * hz(n) * t)) for n in toner)
    return tona(x / len(toner) * np.minimum(t / 0.005, 1) * np.exp(-t * 2.2) * (1 + 0.12 * np.sin(2 * np.pi * 5 * t)), 0.05)


# Munnens form över tiden: (andel av tonen, formant 1, formant 2, formant 3).
# Det är formanterna som gör att en ton låter som en vokal.
MUNNAR = {
    "glorp": [(0, 280, 700, 2300), (0.12, 330, 1250, 2500), (0.35, 560, 900, 2500), (0.7, 470, 1150, 1650), (1, 280, 700, 1900)],
    "mjau": [(0, 300, 2100, 2900), (0.3, 620, 1800, 2700), (0.55, 820, 1300, 2600), (1, 350, 750, 2400)],
    "wa": [(0, 300, 650, 2300), (0.25, 760, 1200, 2500), (1, 620, 1050, 2450)],
}


def rost(ton, langd, mun, fran=None):
    """Glorp sjunger: övertoner som formas av munnen ovanför."""
    t = tid(langd)
    andel = t / langd
    f = np.full(len(t), hz(ton))
    if fran:
        f = hz(ton) * (hz(fran) / hz(ton)) ** np.exp(-t * 14)
    if mun == "mjau":
        f = f * 2 ** ((2.5 * np.sin(np.pi * np.minimum(andel * 1.15, 1)) - 2.5 * andel ** 3) / 12)
    f = f * (1 + 0.012 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(t / 0.25, 1))
    fas = 2 * np.pi * np.cumsum(f) / SR
    punkter = np.array(MUNNAR[mun]).T
    formanter = [np.interp(andel, punkter[0], rad) for rad in punkter[1:]]
    x = np.zeros(len(t))
    for k in range(1, int(5000 / f.min()) + 1):
        form = sum(g / (1 + ((k * f - F) / b) ** 2) for F, b, g in zip(formanter, (110, 150, 220), (1, 0.7, 0.35)))
        x += np.sin(k * fas) * (form + 0.03) / k ** 0.45
    return tona(x * np.minimum(t / 0.025, 1) * np.minimum((langd - t) / 0.06, 1), 0.01)


def droppe(ton):
    """Blopp! En ton som snabbt glider uppåt, som en bubbla."""
    t = tid(0.16)
    f = hz(ton) * (0.55 + 1.5 * (t / 0.16) ** 2)
    return tona(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(t / 0.004, 1) * np.exp(-t * 16))


# ---------- Låten ----------

class Lat:
    """En slinga med flera spår. sving är hur mycket varannan sextondel släpar."""

    def __init__(self, bpm, takter, sving, spar):
        self.steg = 60 / bpm / 4                 # en sextondel i sekunder
        self.sving = sving
        self.n = round(takter * 16 * self.steg * SR)
        self.spar = {namn: np.zeros((2, self.n)) for namn in spar}

    def plats(self, takt, steg):
        return round((takt * 16 + steg + (self.sving if steg % 2 == 1 else 0)) * self.steg * SR)

    def lagg(self, namn, takt, steg, ljud, styrka=1.0, pan=0.0):
        """Lägger in ett ljud. Det som sticker ut efter slutet hamnar i början, så slingan blir hel."""
        i = (self.plats(takt, steg) + np.arange(len(ljud))) % self.n
        self.spar[namn][0, i] += ljud * styrka * np.cos((pan + 1) * np.pi / 4)
        self.spar[namn][1, i] += ljud * styrka * np.sin((pan + 1) * np.pi / 4)

    def mixa(self, niva, rum, driv=1.9, diskant=0.5):
        """niva är varje spårs volym och rum hur mycket eko det får."""
        t = np.arange(self.n) / SR
        klang = slump.normal(size=(2, self.n)) * np.exp(-t * 7) * (t < 1.5)
        klang = filtrera(klang, 350, 4500)
        klang /= np.sqrt((klang ** 2).sum(axis=1, keepdims=True))
        mix = np.zeros((2, self.n))
        till_rum = np.zeros((2, self.n))
        for namn, x in self.spar.items():
            mix += x * niva[namn]
            till_rum += x * niva[namn] * rum[namn]
        mix += np.fft.irfft(np.fft.rfft(till_rum) * np.fft.rfft(klang), self.n)
        knaster = filtrera(slump.normal(size=self.n) * (slump.random(self.n) < 0.00012), 900, 6000)
        mix += knaster * 0.12                    # lite skivknaster
        mix = filtrera(mix, 32, 14000)
        mix += diskant * filtrera(mix, 1800)     # lite mer diskant, för små högtalare
        mix = np.tanh(mix / np.abs(mix).max() * driv)  # trycker ihop topparna
        return mix * 0.8 / np.abs(mix).max()


def skriv(mix, fil):
    """Mp3 lägger till lite tystnad i kanterna. Därför får filen en extra sekund av
    slingan på var sida, och js/musik.js hoppar mellan två punkter en slinga isär."""
    ut = np.concatenate([mix[:, -SR:], mix, mix[:, :SR]], axis=1)
    data = (ut.T * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-b:a", "128k", "-map_metadata", "-1", fil], input=data, check=True)
    print(f"{fil}: slingan är {mix.shape[1] / SR:.4f} sekunder")
