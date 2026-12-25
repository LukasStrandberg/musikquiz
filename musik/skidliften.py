"""Skidliften: studsig hip-hop i d-moll med marimba. Se instrument.py."""
from instrument import *

TAKTER = 32
lat = Lat(bpm=92, takter=TAKTER, sving=0.16, spar=("trummor", "bas", "marimba", "piano", "rost", "droppar"))
lagg, STEG = lat.lagg, lat.steg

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

lat.spar["rost"] = filtrera(lat.spar["rost"], 160, 5500)
lat.spar["piano"] = filtrera(lat.spar["piano"], 180, 3500)

if __name__ == "__main__":
    skriv(lat.mixa(NIVA, RUM), "skidliften.mp3")
