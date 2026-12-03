"""Video-Export in mehreren Teilen gleichzeitig (schneller auf Rechnern mit mehreren Kernen, z. B. in der Cloud).

Startet export_video.py für N Zeitabschnitte parallel, hängt die Bildspuren aneinander und legt die komplette Tonspur
darüber. Ergebnis wie export_video.py: <datei>.mp4 im Projektordner.

Aufruf: python build/export_teile.py [--teile 2]      (Standard: Anzahl der Kerne, höchstens 4)
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
B = ROOT / "build"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--teile", type=int, default=min(4, os.cpu_count() or 2))
    ap.add_argument("--out", default="")
    a = ap.parse_args()
    narr = json.loads((B / "narration.json").read_text(encoding="utf8"))
    dauer = json.loads((B / "timeline.json").read_text(encoding="utf8"))["dauer"]
    out = a.out or str(ROOT / (narr["datei"] + ".mp4"))
    n = max(1, a.teile)
    grenzen = [round(dauer * i / n) for i in range(n)] + [dauer]
    procs, teile = [], []
    for i in range(n):
        f = B / f"_teil{i}.mp4"
        teile.append(f)
        procs.append(subprocess.Popen([sys.executable, str(B / "export_video.py"), "--start", str(grenzen[i]),
                                       "--end", str(grenzen[i + 1]), "--out", str(f)]))
        print(f"Teil {i + 1}/{n}: {grenzen[i]}–{grenzen[i + 1]} s gestartet", flush=True)
    if any(p.wait() for p in procs):
        sys.exit("Ein Teil ist fehlgeschlagen – Ausgabe oben prüfen.")
    liste = B / "_teile.txt"
    liste.write_text("".join(f"file '{f.as_posix()}'\n" for f in teile), encoding="utf8")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(liste),
                    "-i", str(ROOT / "assets" / "soundtrack.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-t", str(dauer), "-movflags", "+faststart", out], check=True)
    for f in teile + [liste]:
        f.unlink(missing_ok=True)
    print("Fertig:", out)


if __name__ == "__main__":
    main()
