"""Svarta pisten: mörk och tung hip-hop i f-moll, där trummor och bas bär. Se instrument.py."""
from instrument import *

TAKTER = 32
lat = Lat(bpm=86, takter=TAKTER, sving=0.04, spar=("trummor", "hihat", "bas", "knapp", "horn", "rost", "droppar"))
lagg, STEG = lat.lagg, lat.steg
bastrummor = []                                  # var bastrumman slår, så att basen kan väja

# ---------- Noterna ----------
# Varje rad är en takt med (sextondel, ton). 0, 4, 8 och 12 är taktslagen.

# Basgången: (sextondel, ton, längd i sextondelar, tonen den glider från)
BASGANG = [
    [(0, "F1", 3, None), (3, "F1", 3, None), (7, "F1", 2.5, None), (10, "Ab1", 3, "F1"), (14, "C2", 2, None)],
    [(0, "F1", 3, None), (3, "F1", 3, None), (7, "F1", 2.5, None), (10, "F2", 2.5, "F1"), (13, "C2", 3, "F2")],
    [(0, "C#2", 3, None), (3, "C#2", 3, None), (7, "C#2", 2.5, None), (10, "Ab1", 3, "C#2"), (14, "F2", 2, "C#2")],
    [(0, "Eb2", 3, None), (3, "Eb2", 3, None), (7, "Eb2", 2.5, None), (10, "Bb1", 3, "Eb2"), (14, "C2", 2, "Bb1")],
]
# Den låga synten svarar basen i luckorna.
RIFF = [
    [(2, "F3"), (5, "Ab3"), (6, "F3"), (11, "Eb3"), (12, "F3")],
    [(2, "F3"), (5, "Ab3"), (6, "Bb3"), (11, "Ab3"), (12, "F3")],
    [(2, "F3"), (5, "Ab3"), (6, "F3"), (11, "Eb3"), (12, "F3")],
    [(2, "Eb3"), (5, "G3"), (6, "Bb3"), (11, "G3"), (12, "Eb3")],
]
HORN = [["F3", "C4"], ["F3", "C4"], ["C#3", "Ab3"], ["Eb3", "Bb3"]]

# Glorps sång i refrängen: (sextondel, ton, längd i sextondelar, mun)
SANG = [
    [(0, "F3", 2, "glorp"), (2, "F3", 1, "wa"), (3, "Ab3", 3, "wa"), (6, "F3", 2, "glorp"), (8, "C4", 4, "mjau"), (13, "Bb3", 3, "wa")],
    [(0, "Ab3", 2, "glorp"), (2, "Ab3", 1, "wa"), (3, "F3", 3, "wa"), (6, "Eb3", 2, "wa"), (8, "F3", 5, "glorp")],
    [(0, "F3", 2, "glorp"), (2, "F3", 1, "wa"), (3, "Ab3", 3, "wa"), (6, "C4", 2, "glorp"), (8, "Eb4", 4, "mjau"), (13, "C4", 3, "wa")],
    [(0, "Bb3", 3, "glorp"), (3, "Bb3", 3, "glorp"), (6, "G3", 2, "wa"), (8, "Bb3", 5, "mjau")],
]


def glorpsang(takt, steg, ton, langd, mun, fran=None, styrka=0.5):
    """Glorp, och en mörkare Glorp en oktav under."""
    lagg("rost", takt, steg, rost(ton, langd * STEG, mun, fran), styrka, -0.1)
    lag = ton[:-1] + str(int(ton[-1]) - 1)
    lagg("rost", takt, steg, rost(lag, langd * STEG, mun), styrka * 0.4, 0.2)


def trumtakt(takt, full=True):
    for s in ((0, 3, 7, 10) if takt % 2 == 0 else (0, 3, 7, 10, 13)):
        lagg("trummor", takt, s, bastrumma(), 1.0 if s in (0, 10) else 0.75)
        bastrummor.append(lat.plats(takt, s))
    for s in (4, 12):
        lagg("trummor", takt, s, virvel() if full else virvel() * 0.6, 0.85)
    if not full:
        return
    # Hihat på åttondelarna, med snabba virvlar som är olika i varje takt.
    for s in range(0, 16, 2):
        lagg("hihat", takt, s, hihat(0.04), 0.3 if s % 4 else 0.24, 0.2)
    snabba = {0: [(7, 0)], 1: [(14.5, 0), (15, 1), (15.5, 2)], 2: [(6.67, 0), (7.33, 1)],
              3: [(12.67, 0), (13.33, 1), (14.5, 2), (15, 3), (15.5, 4)]}[takt % 4]
    for s, i in snabba:
        lagg("hihat", takt, s, hihat(0.03), 0.17 + 0.03 * i, 0.2)
    lagg("hihat", takt, 10, hihat(0.16), 0.2, -0.25)  # öppen hihat


def bastakt(takt, styrka=1.0):
    for s, ton, langd, fran in BASGANG[takt % 4]:
        lagg("bas", takt, s, tungbas(ton, langd * STEG, fran), styrka)


def riff(takt, styrka=1.0):
    for s, ton in RIFF[takt % 4]:
        lagg("knapp", takt, s, knapp(ton), styrka * (0.8 if s in (5, 11) else 1), 0.25)


for takt in range(TAKTER):
    del_ = takt // 8                             # vers, vers med Glorp, refräng, mellanspel
    if del_ < 3:
        trumtakt(takt)
        bastakt(takt)
    if del_ == 0:
        if takt >= 4:                            # bara trummor och bas de första fyra takterna
            riff(takt)
    elif del_ == 1:
        riff(takt)
        if takt % 4 == 1:                        # Glorp svarar
            glorpsang(takt, 11, "F3", 4, "glorp", "C3")
        if takt % 4 == 3:
            glorpsang(takt, 11, "C4", 4.5, "mjau", "G3")
    elif del_ == 2:
        for s, langd in ((0, 2), (3, 1.5), (10, 2)):
            lagg("horn", takt, s, horn(HORN[takt % 4], langd * STEG), 0.8 if s == 0 else 0.6, -0.2)
        fore = None
        for s, ton, langd, mun in SANG[takt % 4]:
            glorpsang(takt, s, ton, langd * 0.95, mun, fore, 0.55)
            fore = ton
    else:
        sist = takt % 8 >= 4
        trumtakt(takt, full=sist)
        bastakt(takt, 1.0 if sist else 0.85)
        riff(takt, 1.0 if sist else 0.7)
        if not sist:
            for s, ton in ((5, "F4"), (9, "C4"), (13, "Ab4")):
                lagg("droppar", takt, s, droppe(ton), 0.35, slump.uniform(-0.6, 0.6))
        if takt == TAKTER - 1:                   # virvel som leder tillbaka till början
            for i, s in enumerate((13, 14, 14.5, 15, 15.5)):
                lagg("trummor", takt, s, virvel(), 0.25 + 0.08 * i)
            glorpsang(takt, 6, "F3", 6, "glorp", "C4")
    if takt % 4 == 3 and del_ < 3:
        lagg("droppar", takt, 15, droppe("F4"), 0.3, 0.6)

# ---------- Mixen ----------

NIVA = {"trummor": 1.05, "hihat": 1.4, "bas": 0.56, "knapp": 0.75, "horn": 0.6, "rost": 0.7, "droppar": 0.9}
RUM = {"trummor": 0.04, "hihat": 0.02, "bas": 0, "knapp": 0.05, "horn": 0.1, "rost": 0.12, "droppar": 0.2}

# Basen sänks kort vid varje slag på bastrumman, så att båda hörs.
vaj = np.ones(lat.n)
dipp = 1 - 0.6 * np.exp(-np.arange(int(0.25 * SR)) / SR * 16)
for start in bastrummor:
    vaj[(start + np.arange(len(dipp))) % lat.n] *= dipp
lat.spar["bas"] *= vaj
lat.spar["horn"] *= vaj
lat.spar["rost"] = filtrera(lat.spar["rost"], 130, 5000)
lat.spar["knapp"] = filtrera(lat.spar["knapp"], 130, 2600)
lat.spar["horn"] = filtrera(lat.spar["horn"], 120, 2400)

if __name__ == "__main__":
    skriv(lat.mixa(NIVA, RUM, driv=2.3, diskant=0.35), "svartapisten.mp3")
