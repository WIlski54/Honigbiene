"""Erzeugt build/timeline.json für „Der Bienenstaat“ aus den Satzzeiten der Stimme (assets/voice/cues.json).
Alle Bild-Ereignisse liegen auf dem Satz bzw. Satzteil, der sie nennt (Wortzeiten aus der Satzlänge geschätzt).
Nach neuen Aufnahmen (tts_edge.py) einfach neu ausführen, danach: python build/make_audio.py
Satz- und Worthilfen übernommen aus „Ein Bienenvolk im Bienenstock“ (papiertheater/build/timeline_erzeugen.py)."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
N = json.loads((ROOT / "build" / "narration.json").read_text(encoding="utf8"))
CUES = json.loads((ROOT / "assets" / "voice" / "cues.json").read_text(encoding="utf8"))
SC = {s["id"]: s for s in N["szenen"]}
DAUER = SC[max(SC)]["ende"]


def satz(sid, i):
    """(von, bis) des i-ten Satzes (0-basiert) in absoluten Sekunden."""
    s = SC[sid]
    a = s["start"] + s.get("sprechBeginn", 0.8)
    q = CUES[str(sid)][i]
    return round(a + q["t0"], 2), round(a + q["t1"], 2)


def _gew(tok):
    if tok in ",;":
        return 0.7
    if tok in ":":
        return 0.9
    if tok in ".!?":
        return 0.0
    return max(1, len(re.findall(r"[aeiouyäöü]+", tok.lower()))) + 0.3 * len(tok) / 6


def wort(sid, i, frag):
    """(von, bis) eines Satzteils `frag` im i-ten Satz, geschätzt nach Silben (±0,3 s)."""
    s = SC[sid]
    a = s["start"] + s.get("sprechBeginn", 0.8)
    q = CUES[str(sid)][i]
    t0, t1 = a + q["t0"], a + q["t1"]
    toks = re.findall(r"[\wäöüÄÖÜß-]+|[,.:!?;]", q["text"])
    cum, tot = [], 0.0
    for tk in toks:
        cum.append((tot, tot + _gew(tk)))
        tot += _gew(tk)
    ft = re.findall(r"[\wäöüÄÖÜß-]+", frag)
    low = [t.lower() for t in toks]
    for k in range(len(toks)):
        if all(k + j < len(toks) and low[k + j].startswith(ft[j].lower()[:5]) for j in range(len(ft))):
            e = k + len(ft) - 1
            f0, f1 = cum[k][0] / tot, cum[e][1] / tot
            return round(t0 + (t1 - t0) * f0, 2), round(t0 + (t1 - t0) * f1, 2)
    raise SystemExit(f"Satzteil nicht gefunden: {frag!r} in Szene {sid} Satz {i}")


def r(*v):
    return [round(x, 2) for x in v]


E = {}
SFX = []


def sfx(typ, t, **kw):
    SFX.append(dict(typ=typ, t=round(t, 2), **kw))


# ------------------------------------------------------------------ Szene 1: Klassenzimmer
s10, s11, s12, s13 = satz(1, 0), satz(1, 1), satz(1, 2), satz(1, 3)
E["geste"] = r(s10[0], s10[1])
E["tafelWabe"] = r(s10[0] + 0.2, s10[0] + 2.4)               # Sechseck an der Tafel
E["tafelBienen"] = r(s11[0], s11[1] + 0.4)                   # viele kleine Bienen ringsum
E["tafelRing"] = r(s12[0] + 0.3, s12[1])                     # blauer Ring: ein Staat
E["tafelFrage"] = r(s13[0], s13[1])
E["aufklappen"] = r(s13[1] + 0.1, s13[1] + 1.2)
E["zoom"] = r(16.9, 19.7)
E["weltEin"] = r(18.4, 19.7)
sfx("wachsmal", E["tafelWabe"][0], dauer=2.2, pan=0.2)
sfx("wachsmal", E["tafelBienen"][0], dauer=E["tafelBienen"][1] - E["tafelBienen"][0], gain=0.7, pan=0.3)
sfx("wachsmal", E["tafelRing"][0], dauer=1.6, pan=0.25)
sfx("wachsmal", E["tafelFrage"][0], dauer=1.2, pan=0.1)
sfx("papier", E["aufklappen"][0], dauer=1.2)
sfx("wusch", E["zoom"][0] + 0.8, dauer=1.6, gain=0.6)

# ------------------------------------------------------------------ Szene 2: drei Merkmale (Welt „Wabe“)
s20, s21, s22, s23 = satz(2, 0), satz(2, 1), satz(2, 2), satz(2, 3)
E["merkmale"] = r(s20[0], s20[1])
E["schildNest"] = r(*wort(2, 1, "Nest"))
E["schildKoenigin"] = r(*wort(2, 2, "Königin legt Eier"))
E["schildArbeit"] = r(*wort(2, 3, "teilen sich die Arbeit"))
E["linien"] = r(s23[1] + 0.1, s23[1] + 1.6)
for k in ("schildNest", "schildKoenigin", "schildArbeit"):
    sfx("pop", E[k][0])
    sfx("glocke", E[k][0] + 0.35, ton=880 + 110 * ("schildNest", "schildKoenigin", "schildArbeit").index(k), gain=0.6)
sfx("wachsmal", E["linien"][0], dauer=1.5)

# ------------------------------------------------------------------ Szene 3: die Königin
s30, s31, s32, s33 = satz(3, 0), satz(3, 1), satz(3, 2), satz(3, 3)
E["zurKoenigin"] = r(40.0, 42.4)                             # Kamera fährt auf die Königin zu
E["koeniginSpot"] = r(s30[0], s30[1] + 0.6)
E["weiselzelle"] = r(s31[0] - 0.2, s31[1] + 0.8)              # Karte: Königinnenzelle mit Futtersaft
E["futter"] = r(*wort(3, 1, "besonderen Futtersaft"))
E["jahre"] = r(s32[0], s32[1] + 0.6)                          # Kalenderblätter flattern
E["duft"] = r(s33[0], 58.8)
sfx("pop", E["weiselzelle"][0])
sfx("blubbern", E["futter"][0], dauer=1.4, gain=0.5)
sfx("blaettern", E["jahre"][0], dauer=1.6)
sfx("glocke", E["duft"][0] + 1.2, ton=990, gain=0.55)
sfx("summen", 19.5, dauer=39.4, von=205, gain=0.3)
sfx("summen", 19.5, dauer=39.4, von=250, gain=0.18)

# ------------------------------------------------------------------ Szene 4: die Drohnen (Welt „Draußen“, Sommer → Spätsommer)
s40, s41, s42, s43, s44 = (satz(4, i) for i in range(5))
E["drohnenSpot"] = r(s40[0], s40[1] + 0.4)
E["augen"] = r(*wort(4, 1, "riesige Augen"))
E["keinStachel"] = r(*wort(4, 1, "keinen Stachel"))
E["keinFutter"] = r(s42[0], s42[1] + 0.3)
E["paarung"] = r(s43[0], s43[1] + 0.4)
E["spaetsommer"] = r(s44[0] - 0.3, s44[0] + 1.4)
E["hinaus"] = r(*wort(4, 4, "werfen die Arbeiterinnen sie hinaus"))
sfx("voegel", 59.5, dauer=20, gain=0.5)
sfx("wind", 60, dauer=19.5, gain=0.4)
sfx("summen", 60, dauer=19, von=165, gain=0.28)            # tieferes Brummen der Drohnen
sfx("glocke", E["paarung"][0] + 0.6, ton=1180, gain=0.45)
sfx("papier", E["hinaus"][0], dauer=1.0, gain=0.8)

# ------------------------------------------------------------------ Szene 5: Werkzeugkasten der Arbeiterin (Bildtafel)
s50, s51 = satz(5, 0), satz(5, 1)
E["weibchen"] = r(s50[0], s50[1] + 0.3)
E["keineEier"] = r(*wort(5, 0, "normalerweise keine Eier"))
E["wachs"] = r(*wort(5, 1, "Wachsdrüsen am Hinterleib"))
E["magen"] = r(*wort(5, 1, "ein Honigmagen"))
E["pollen"] = r(*wort(5, 1, "Pollenkörbchen an den Hinterbeinen"))
E["stachel"] = r(*wort(5, 1, "und ein Stachel"))
for k in ("wachs", "magen", "pollen", "stachel"):
    sfx("wachsmal", E[k][0], dauer=1.1, gain=0.7)
    sfx("glocke", E[k][0] + 0.5, ton={"wachs": 784, "magen": 880, "pollen": 988, "stachel": 1046}[k], gain=0.5)
sfx("summen", 80.5, dauer=19, von=230, gain=0.14)

# ------------------------------------------------------------------ Szene 6: das kurze Leben einer Sommerbiene (Draußen, Sommer)
s60, s61, s62 = satz(6, 0), satz(6, 1), satz(6, 2)
E["wochen"] = r(s60[0], s60[1] + 0.6)                         # Kalender blättert sechs Wochen
E["dienst"] = r(s61[0], s61[1] + 0.4)                         # vier Aufgaben im Stock
E["sammeln"] = r(s62[0], 118.4)                               # Flug von Blüte zu Blüte
E["abgenutzt"] = r(*wort(6, 2, "bis ihre Flügel abgenutzt sind"))
E["sinken"] = r(E["abgenutzt"][1] - 0.2, 119.0)
sfx("uhr", s60[0], dauer=s60[1] - s60[0] + 0.6, gain=0.5)
sfx("blaettern", s60[0] + 0.2, dauer=2.0)
for k in range(4):
    sfx("pop", E["dienst"][0] + k * (E["dienst"][1] - E["dienst"][0]) / 4)
sfx("voegel", 100, dauer=19, gain=0.45)
sfx("summen", E["sammeln"][0], dauer=E["sinken"][0] - E["sammeln"][0], von=225, gain=0.25)

# ------------------------------------------------------------------ Szene 7: das Bienenvolk im Winter
s70, s71, s72, s73 = (satz(7, i) for i in range(4))
E["herbst"] = r(120.0, 122.6)
E["winter"] = r(122.6, 125.0)
E["winterbienen"] = r(s70[0], s70[1] + 0.5)
E["monate"] = r(s71[0], s71[1] + 0.8)
E["schnitt"] = r(s72[0] - 0.6, s72[0] + 0.3)                  # Querschnitt-Karte klappt auf
E["traube"] = r(s72[0], s72[1] + 0.3)
E["honigVorrat"] = r(*wort(7, 3, "vom Honigvorrat"))
sfx("wind", 120, dauer=20, gain=0.55)
sfx("blaettern", E["monate"][0], dauer=2.2)
sfx("pop", E["schnitt"][0])
sfx("summen", E["traube"][0], dauer=139.5 - E["traube"][0], von=180, gain=0.1)
sfx("glocke", E["honigVorrat"][0] + 0.4, ton=880, gain=0.5)

# ------------------------------------------------------------------ Szene 8: Hummeln und Wespen
s80, s81, s82, s83 = (satz(8, i) for i in range(4))
E["schwenk"] = r(140.0, 142.8)                                # Kamera gleitet zum Baum und zur Mulde
E["nester"] = r(s80[0], s80[1] + 0.3)
E["nesterVergehen"] = r(s81[0], s81[1] + 0.6)
E["koeniginnen"] = r(s82[0], s82[1] + 0.8)
E["fruehling"] = r(s83[0] - 0.2, s83[0] + 2.2)
E["gruenden"] = r(*wort(8, 3, "gründet jede einen neuen Staat"))
sfx("wind", 140, dauer=E["fruehling"][0] - 140, gain=0.5)
sfx("pop", E["nester"][0])
sfx("pop", E["koeniginnen"][0])
sfx("pop", E["koeniginnen"][0] + 0.6)
sfx("voegel", E["fruehling"][0] + 0.6, dauer=158.5 - E["fruehling"][0], gain=0.55)
sfx("summen", E["gruenden"][0] - 1.0, dauer=158.4 - E["gruenden"][0], von=150, gain=0.3)   # Hummel brummt tief
sfx("glocke", E["gruenden"][1], ton=1046, gain=0.5)

# ------------------------------------------------------------------ Szene 9: Klassenzimmer – warum Nutztier?
s90, s91, s92, s93 = (satz(9, i) for i in range(4))
E["tafelKasten"] = r(s90[0], s90[0] + 2.6)
E["tafelHummel"] = r(s90[0] + 2.6, s90[1] + 0.4)
E["tafelVorrat"] = r(s91[0], s91[1] + 0.3)
E["tafelGlas"] = r(s92[0], s92[1] + 0.3)
E["tischDinge"] = r(s92[0] + 0.3, s92[0] + 1.3)
E["blick"] = round(s93[0], 2)
for k in ("tafelKasten", "tafelHummel", "tafelVorrat", "tafelGlas"):
    sfx("wachsmal", E[k][0], dauer=E[k][1] - E[k][0], gain=0.7, pan=0.2)
sfx("glocke", s93[0] + 0.4, ton=880, gain=0.55)

# ------------------------------------------------------------------ Pflichtfelder, Musik
TL = {
    "dauer": DAUER,
    "vorhangAuf": [0.2, 2.9],
    "titel": [0.9, 3.1],
    "vorhangZu": [round(DAUER - 4.6, 2), round(DAUER - 0.4, 2)],
    **E,
    "musik": [
        {"a": 0.6, "e": 20, "stimmung": "neugierig"},
        {"a": 20, "e": 60, "stimmung": "heiter"},
        {"a": 60, "e": 80, "stimmung": "heiter"},
        {"a": 80, "e": 100, "stimmung": "staunend"},
        {"a": 100, "e": 120, "stimmung": "nachdenklich"},
        {"a": 120, "e": 140, "stimmung": "ruhig"},
        {"a": 140, "e": 160, "stimmung": "neugierig"},
        {"a": 160, "e": DAUER - 8, "stimmung": "nachdenklich"},
    ],
    "zaesur": [E["sinken"][0], E["sinken"][1] + 0.6],
    "sfx": sorted(SFX, key=lambda e: e["t"]),
}
(ROOT / "build" / "timeline.json").write_text(json.dumps(TL, ensure_ascii=False, indent=1), encoding="utf8")
print(f"timeline.json: {len(E)} Ereignisse, {len(SFX)} Geräusche, Dauer {DAUER} s")
for k, v in E.items():
    print(f"  {k:16s} {v}")
