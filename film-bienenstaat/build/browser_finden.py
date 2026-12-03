"""Findet einen Chromium-Browser für Export und Prüfbilder – auf jedem Rechner.

Reihenfolge: Umgebungsvariable PT_BROWSER → Edge/Chrome unter Windows/macOS → Edge/Chrome/Chromium im PATH (Linux)
→ das Chromium von Playwright (Cloud-Sitzung von claude.ai). Gibt den Pfad oder None zurück.
"""
import os
import shutil

_FEST = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
]
_PATH = ("msedge", "microsoft-edge", "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome")


def finde_browser():
    env = os.environ.get("PT_BROWSER")
    if env and os.path.exists(env):
        return env
    for p in _FEST:
        if os.path.exists(p):
            return p
    for n in _PATH:
        p = shutil.which(n)
        if p:
            return p
    try:  # Cloud: Playwright bringt ein Chromium mit
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            exe = pw.chromium.executable_path
        if exe and os.path.exists(exe):
            return exe
    except Exception:
        pass
    return None


def browser_flags(webgl=False):
    """Zusatzschalter je Betriebssystem. webgl=True für Three.js-Filme (Modellwelt) bzw. WebGL-Effekte."""
    f = []
    if os.name != "nt":
        f += ["--no-sandbox", "--disable-dev-shm-usage"]   # Linux-Container laufen meist als root
    if webgl:
        if os.name == "nt":
            f += ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", "--enable-unsafe-swiftshader"]
        else:
            f += ["--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    return f


if __name__ == "__main__":
    print(finde_browser() or "Kein Browser gefunden")
