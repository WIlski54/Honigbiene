# {{TITEL}} – Papiertheater-Animation

Die Animation dauert {{MINUTEN}} und hat {{SZENEN}} Szenen im Stil eines Papier-Cutout-Bilderbuchs. Eine Lehrerin erzählt als Figur auf der Bühne.

## Dateien für den Unterricht

| Datei | Wofür |
|---|---|
| `{{DATEI}}.html` | **Interaktive Fassung** für Smartboard/Beamer. Doppelklick öffnet sie im Browser. Sie läuft offline, der Ton ist enthalten. |
| `{{DATEI}}.mp4` | **Video** (1920×1080, 24 fps) für Moodle, IServ usw. |
| `drehbuch.md` | Szenen, Sprechertexte und Übergänge |

### Bedienung der HTML-Fassung
- **Leertaste**: Start/Pause · **← / →** (auch Bild↑/Bild↓ am Präsentations-Clicker): vorherige/nächste Szene
- **F**: Vollbild · **U**: Untertitel ein/aus (z. B. für DaZ-Lernende)
- **P**: *Unterrichtsmodus*. Die Animation hält nach jeder Szene an; mit der Leertaste geht es weiter.
- Das Kapitelmenü (☰) springt direkt zu einer Szene.

## Neu bauen nach Änderungen
1. Texte in `build/narration.json` ändern → `python build/tts_edge.py`
2. Zeiten, Musik, Geräusche in `build/timeline.json` → `python build/make_audio.py`
3. `python build/bundle.py` (HTML) und `python build/export_video.py` (MP4)

Eigene Stimme: Aufnahmen als `assets/voice/sceneNN.wav` ablegen, `python build/cues_offline.py`, dann ab Schritt 2.
