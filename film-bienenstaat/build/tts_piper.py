"""Entwurfsstimme ohne Microsoft-Dienst: Piper (läuft offline, auch in der Cloud-Sitzung von claude.ai).

Gleiche Ein- und Ausgaben wie tts_edge.py: liest build/narration.json, schreibt assets/voice/sceneNN.wav (24 kHz mono)
und assets/voice/cues.json und meldet, ob jede Aufnahme in ihr Zeitfenster passt. Danach wie gewohnt make_audio.py usw.

Nur als ERSATZ gedacht, wenn tts_edge.py keine Verbindung bekommt: Die Piper-Stimmen klingen deutlich schlichter als
„Seraphina“/„Conrad“. Für die Endfassung am PC `python build/tts_edge.py` ausführen und ab make_audio.py neu bauen –
Zeitleiste und Szenen bleiben gültig, solange die Sätze in ihre Fenster passen.

Stimmen: Frau = Ramona (Standard), Mann = Thorsten (wenn narration.json eine Männerstimme wie Conrad nennt); beide mit warmer Klangkorrektur.

Aufruf: python build/tts_piper.py [--only 3] [--stimme frau|mann]
Einmalig: pip install piper-tts  (die Stimme, ca. 20–60 MB, lädt das Skript selbst von GitHub in den Zwischenspeicher)
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tarfile
import urllib.request
import wave
from pathlib import Path

import numpy as np

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
VOICE_DIR = ROOT / "assets" / "voice"
SR = 24000
CACHE = Path(os.environ.get("PIPER_STIMMEN", Path.home() / ".cache" / "piper-stimmen"))
BASIS = "https://github.com/rhasspy/piper/releases/download/v0.0.2/"
STIMMEN = {"frau": "de-ramona-low", "mann": "de-thorsten-low"}   # Ramona von Stephan per Hörprobe gewählt
# „warm“: mehr Tiefen, weniger Schärfe um 3 kHz – nimmt den blechernen Klang (von Stephan per Hörprobe gewählt)
WARM = "highpass=f=70,equalizer=f=180:t=o:w=1.2:g=4,equalizer=f=2700:t=o:w=1.0:g=-3.5,equalizer=f=6000:t=o:w=1:g=-2,alimiter=limit=0.9"
MAENNLICH = ("conrad", "killian", "florian", "ralf", "mann", "male")


def stimme_laden(art):
    name = STIMMEN[art]
    onnx = CACHE / f"{name}.onnx"
    if not onnx.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        tgz = CACHE / f"voice-{name}.tar.gz"
        print(f"Lade Piper-Stimme {name} …", flush=True)
        urllib.request.urlretrieve(BASIS + f"voice-{name}.tar.gz", tgz)
        with tarfile.open(tgz) as t:
            try:
                t.extractall(CACHE, filter="data")
            except TypeError:   # ältere Python-Versionen
                t.extractall(CACHE)
        tgz.unlink()
    return onnx


def sentences(text):
    return [p for p in re.split(r"(?<=[^\d\s][.!?])\s+", text.strip()) if p]


def spoken(s, lex):
    for a, b in lex.items():
        s = s.replace(a, b)
    return s


def tempo_zu_laenge(rate):
    m = re.match(r"([+-]?\d+)%", str(rate or "0%"))
    p = int(m.group(1)) / 100 if m else 0
    return round(1 / max(0.5, 1 + p), 3)


def synth(text, onnx, laenge, out_wav):
    subprocess.run([sys.executable, "-m", "piper", "-m", str(onnx), "-f", str(out_wav), "--length-scale", str(laenge)],
                   input=text.encode("utf8"), check=True, capture_output=True)
    return subprocess.run(["ffmpeg", "-v", "error", "-i", str(out_wav), "-af", WARM, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
                          check=True, capture_output=True).stdout


def trim(raw, thresh=180):
    a = np.frombuffer(raw, dtype=np.int16)
    idx = np.nonzero(np.abs(a) > thresh)[0]
    if len(idx) == 0:
        return raw
    pad = int(0.04 * SR)
    return a[max(0, idx[0] - pad): min(len(a), idx[-1] + pad)].tobytes()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", type=int, default=0)
    ap.add_argument("--stimme", choices=["frau", "mann"], default=None)
    args = ap.parse_args()
    try:
        import piper  # noqa: F401
    except ImportError:
        sys.exit("Piper fehlt: pip install piper-tts  (in der Cloud: pip install piper-tts --break-system-packages)")
    N = json.loads((ROOT / "build" / "narration.json").read_text(encoding="utf8"))
    art = args.stimme or ("mann" if any(k in N.get("stimme", "").lower() for k in MAENNLICH) else "frau")
    onnx = stimme_laden(art)
    lex = N.get("aussprache", {})
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    tmp = VOICE_DIR / "_tmp"
    tmp.mkdir(exist_ok=True)
    cues_path = VOICE_DIR / "cues.json"
    cues = json.loads(cues_path.read_text(encoding="utf8")) if cues_path.exists() else {}
    for sc in N["szenen"]:
        sid = sc["id"]
        if args.only and sid != args.only:
            continue
        ende = sc.get("ende", sc.get("end"))
        start = sc.get("start", 0)
        pause = sc.get("pause", N.get("pause", 480))
        laenge = tempo_zu_laenge(sc.get("tempo", N.get("tempo", "-4%")))
        pcm, sc_cues = b"", []
        for i, sent in enumerate(sentences(sc["text"])):
            seg = trim(synth(spoken(sent, lex), onnx, laenge, tmp / f"s{sid:02d}_{i}.wav"))
            t0 = len(pcm) / 2 / SR
            pcm += seg
            sc_cues.append({"t0": round(t0, 3), "t1": round(len(pcm) / 2 / SR, 3), "text": sent})
            pcm += b"\x00\x00" * int(SR * pause / 1000)
        pcm = pcm[: len(pcm) - 2 * int(SR * pause / 1000)]
        with wave.open(str(VOICE_DIR / f"scene{sid:02d}.wav"), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
        cues[str(sid)] = sc_cues
        dur = len(pcm) / 2 / SR
        avail = ende - start - sc.get("sprechBeginn", 0.8) - 0.5
        flag = "ok" if dur <= avail else f"ZU LANG um {dur - avail:.1f} s -> Text kürzen oder 'tempo' erhöhen"
        print(f"Szene {sid:2d}: {dur:5.2f} s von {avail:5.2f} s  {flag}")
    cues_path.write_text(json.dumps(cues, ensure_ascii=False, indent=1), encoding="utf8")
    (VOICE_DIR / "STIMME.txt").write_text(f"Entwurfsstimme Piper ({STIMMEN[art]}). Endfassung: python build/tts_edge.py, "
                                          "dann ab make_audio.py neu bauen.\n", encoding="utf8")
    for f in tmp.glob("*"):
        f.unlink()
    print("Hinweis: Entwurfsstimme (Piper). Für die Endfassung am PC: python build/tts_edge.py, dann ab make_audio.py neu bauen.")


if __name__ == "__main__":
    main()
