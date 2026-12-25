"""Gör bakgrundsmusiken till storskärmen: en slinga på 32 takter hip-hop i d-moll.

Allt ljud räknas fram här, inga inspelningar används. Körs bara när låten ska ändras:
    pip install numpy      (ffmpeg behövs också)
    python3 glorp.py       skriver glorp.mp3
"""
import subprocess
import numpy as np

SR = 44100
BPM = 92
TAKTER = 32
SVING = 0.16                                     # hur mycket varannan sextondel släpar
STEG = 60 / BPM / 4                              # en sextondel i sekunder
N = round(TAKTER * 16 * STEG * SR)
KANT = SR                                        # en extra sekund på var sida, se slutet
slump = np.random.default_rng(7)

spar = {namn: np.zeros((2, N)) for namn in ("trummor", "bas", "marimba", "piano", "rost", "droppar")}

TONER = {"C": 0, "C#": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "Bb": 10, "B": 11}


def hz(ton):
    """D5 -> 587 Hz"""
    return 440 * 2 ** ((TONER[ton[:-1]] + 12 * (int(ton[-1]) + 1) - 69) / 12)


def tid(sek):
    return np.arange(int(sek * SR)) / SR


def lagg(namn, takt, steg, ljud, styrka=1.0, pan=0.0):
    """Lägger in ett ljud. Det som sticker ut efter slutet hamnar i början, så slingan blir hel."""
    sving = SVING if steg % 2 == 1 else 0
    start = round(((takt * 16 + steg + sving) * STEG) * SR)
    i = (start + np.arange(len(ljud))) % N
    spar[namn][0, i] += ljud * styrka * np.cos((pan + 1) * np.pi / 4)
    spar[namn][1, i] += ljud * styrka * np.sin((pan + 1) * np.pi / 4)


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


# ---------- Noterna ----------
# Varje rad är en takt med (sextondel, ton). 0, 4, 8 och 12 är taktslagen.

MELODI = [
    [(0, "D5"), (3, "F5"), (6, "A5"), (8, "G5"), (10, "F5"), (12, "D5"), (14, "C5")],
    [(0, "D5"), (3, "G5"), (6, "Bb5"), (8, "A5"), (10, "G5"), (14, "F5")],
    [(0, "F5"), (3, "D5"), (6, "F5"), (8, "A5"), (11, "Bb5"), (14, "A5")],
    [(0, "G5"), (3, "E5"), (6, "C#5"), (8, "E5"), (10, "A4"), (14, "C#5")],
]
VERS = [("D", ["F4", "A4", "C5", "E5"]), ("G", ["F4", "A4", "Bb4", "D5"]),
        ("Bb", ["F4", "A4", "Bb4", "D5"]), ("A", ["E4", "G4", "A4", "C#5"])]
REFRANG = [("Bb", ["F4", "A4", "Bb4", "D5"]), ("Am", ["E4", "G4", "A4", "C5"]),
           ("G", ["D4", "F4", "A4", "Bb4"]), ("A", ["E4", "G4", "A4", "C#5"])]
BASTON = {"D": ("D2", "D3", "C2"), "G": ("G1", "G2", "F1"), "Bb": ("Bb1", "Bb2", "A1"), "A": ("A1", "A2", "C#2"),
          "Am": ("A1", "A2", "G#1")}

# Glorps sång i refrängen: (sextondel, ton, längd i sextondelar, mun)
SANG = [
    [(0, "D4", 3, "wa"), (3, "F4", 3, "wa"), (6, "A4", 5, "mjau"), (12, "G4", 3, "wa")],
    [(0, "E4", 6, "glorp"), (8, "C4", 2, "wa"), (10, "D4", 2, "wa"), (12, "E4", 3, "glorp")],
    [(0, "D4", 3, "wa"), (3, "F4", 3, "wa"), (6, "G4", 5, "mjau"), (12, "F4", 3, "wa")],
    [(0, "E4", 5, "glorp"), (6, "C#4", 5, "glorp"), (12, "A3", 4, "mjau")],
]


def trumtakt(takt, virvlar=True, hihattar=True):
    for s in (0, 7, 10) if takt % 2 == 0 else (0, 3, 10):
        lagg("trummor", takt, s, bastrumma(), 0.95 if s == 0 else 0.75)
    if virvlar:
        for s in (4, 12):
            lagg("trummor", takt, s, virvel(), 0.62)
        if takt % 4 == 3:
            lagg("trummor", takt, 15, virvel(), 0.22)
    if hihattar:
        for s in range(16):
            if s % 2 == 0 or s in (7, 13):
                lagg("trummor", takt, s, hihat(0.14 if s == 14 and takt % 2 else 0.045),
                     (0.3 if s % 4 == 2 else 0.2) * slump.uniform(0.85, 1.1), 0.25)


def bastakt(takt, grund):
    lag, hog, inat = BASTON[grund]
    lagg("bas", takt, 0, bas(lag, 5.2 * STEG), 0.8)
    lagg("bas", takt, 7, bas(lag, 2.4 * STEG), 0.65)
    lagg("bas", takt, 10, bas(hog, 2.6 * STEG, lag), 0.5)
    lagg("bas", takt, 14, bas(inat, 1.8 * STEG), 0.6)


def pianotakt(takt, ackord, styrka=0.5):
    lagg("piano", takt, 2, piano(ackord, 2.2 * STEG), styrka, -0.3)
    lagg("piano", takt, 6, piano(ackord, 1.3 * STEG), styrka * 0.75, -0.3)
    lagg("piano", takt, 11, piano(ackord, 3.5 * STEG), styrka * 0.9, -0.3)


def melodi(takt, styrka=0.5):
    for s, ton in MELODI[takt % 4]:
        lagg("marimba", takt, s, marimba(ton), styrka * (1 if s % 4 == 0 else 0.82), 0.15)


for takt in range(TAKTER):
    del_ = takt // 8                             # vers, vers med Glorp, refräng, mellanspel
    grund, ackord = (REFRANG if del_ == 2 else VERS)[takt % 4]

    if del_ in (0, 1):
        trumtakt(takt)
        bastakt(takt, grund)
        melodi(takt)
        if takt >= 4:
            pianotakt(takt, ackord)
        if del_ == 1:                            # Glorp svarar på melodin
            if takt % 4 == 1:
                lagg("rost", takt, 11, rost("D4", 4 * STEG, "glorp", "A3"), 0.5, -0.15)
            if takt % 4 == 3:
                lagg("rost", takt, 11, rost("A4", 4.5 * STEG, "mjau", "E4"), 0.5, -0.15)
    elif del_ == 2:
        trumtakt(takt)
        bastakt(takt, grund)
        pianotakt(takt, ackord, 0.6)
        fore = None
        for s, ton, langd, mun in SANG[takt % 4]:
            lagg("rost", takt, s, rost(ton, langd * STEG * 0.95, mun, fore), 0.55)
            fore = ton
        for s, ton in ((2, "D6"), (10, "A5")):   # små eko-toner bakom sången
            lagg("marimba", takt, s, marimba(ton if grund[0] != "A" else "E6"), 0.16, 0.5)
    else:
        sist = takt % 8 >= 4
        trumtakt(takt, virvlar=sist, hihattar=sist)
        melodi(takt, 0.45)
        if sist:
            bastakt(takt, grund)
        else:
            lagg("bas", takt, 0, bas(BASTON[grund][0], 10 * STEG), 0.7)
            for s in (4, 12):                    # fingerknäpp i stället för virvel
                lagg("trummor", takt, s, filtrera(virvel(), 1800, 5000)[: SR // 12] * np.linspace(1, 0, SR // 12), 0.5, 0.2)
        for s, ton in ((5, "A4"), (9, "D5"), (13, "F5")):
            lagg("droppar", takt, s, droppe(ton), 0.35, slump.uniform(-0.6, 0.6))
        if takt == TAKTER - 1:                   # virvel som leder tillbaka till början
            for i, s in enumerate((8, 10, 13, 14, 15)):
                lagg("trummor", takt, s, virvel(), 0.2 + 0.07 * i)
            lagg("rost", takt, 8, rost("D4", 6 * STEG, "glorp", "A4"), 0.5)

    if del_ < 3 and takt % 2:
        lagg("droppar", takt, 15, droppe("D5"), 0.28, 0.6)

# ---------- Mixen ----------

NIVA = {"trummor": 0.8, "bas": 0.6, "marimba": 1.05, "piano": 1.2, "rost": 0.55, "droppar": 1.2}
RUM = {"trummor": 0.05, "bas": 0, "marimba": 0.2, "piano": 0.18, "rost": 0.22, "droppar": 0.35}

# Rumsklang: brus som dör ut, olika i vänster och höger.
t = np.arange(N) / SR
klang = slump.normal(size=(2, N)) * np.exp(-t * 7) * (t < 1.5)
klang = filtrera(klang, 350, 4500)
klang /= np.sqrt((klang ** 2).sum(axis=1, keepdims=True))

spar["rost"] = filtrera(spar["rost"], 160, 5500)
spar["piano"] = filtrera(spar["piano"], 180, 3500)
mix = np.zeros((2, N))
till_rum = np.zeros((2, N))
for namn, x in spar.items():
    mix += x * NIVA[namn]
    till_rum += x * NIVA[namn] * RUM[namn]
mix += np.fft.irfft(np.fft.rfft(till_rum) * np.fft.rfft(klang), N)
knaster = filtrera(slump.normal(size=N) * (slump.random(N) < 0.00012), 900, 6000)
mix += knaster * 0.12                            # lite skivknaster
mix = filtrera(mix, 32, 14000)
mix += 0.5 * filtrera(mix, 1800)                 # lite mer diskant, för små högtalare
mix = np.tanh(mix / np.abs(mix).max() * 1.9)     # trycker ihop topparna
mix *= 0.8 / np.abs(mix).max()

if __name__ == "__main__":
    # Mp3 lägger till lite tystnad i kanterna. Därför får filen en extra sekund av
    # slingan på var sida, och js/musik.js hoppar mellan två punkter en slinga isär.
    ut = np.concatenate([mix[:, -KANT:], mix, mix[:, :KANT]], axis=1)
    data = (ut.T * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-b:a", "128k", "-map_metadata", "-1", "glorp.mp3"], input=data, check=True)
    print(f"Slingan är {N / SR:.4f} sekunder")
