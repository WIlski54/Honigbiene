/* Medien im Arbeitsblatt „Die Honigbiene – ein Insekt im Staat“: 3D-Biene mit Wischbahn und Film „Der Bienenstaat“.

   Themenspezifische Ergänzung der Vorlage (nicht Teil von ab.js): Hier gibt es bewusst KEINE <input>-Elemente,
   denn ab.js zählt jedes input/textarea in einer Aufgabe als Antwortfeld (a<N>.f<k>) – die Medien verschieben
   so keine Feld-IDs und die Vorbelegung der Tafel bleibt stabil.

   Bühnen:   <div class="medium" data-medium="modell|film"> … <iframe> … </div>
   Wischbahn (nur Modell): <div class="wischbahn"> mit .wb-bahn (role=slider). Ein Finger nach rechts öffnet die Biene
             (Außen → Innenleben → Explosion), nach links schließt sie sich. Tipp springt, Tastatur: Pfeile, Pos1/Ende.
   Knöpfe:   <button data-medium-ziel="modell|film" data-befehle='[{"mw":"ansicht","name":"situs"}, …]'> – schickt die Befehle
             nacheinander an das Medium und scrollt es ins Bild.
   Protokoll: README des 3D-Modells (Abschnitt „Einbettung ins Arbeitsblatt“) und papiertheater/README.md. */
(function () {
  'use strict';
  var RAND = 28;            // halbe Griffbreite
  var RUHE_MS = 1200;       // nach dem Wischen keine Statusmeldung auf den Griff übertragen

  function rahmen(art) { return document.querySelector('.medium[data-medium="' + art + '"] iframe'); }
  function senden(art, befehl) {
    var fr = rahmen(art);
    if (fr && fr.contentWindow) fr.contentWindow.postMessage(befehl, '*');
  }
  function klemmen(w) { return Math.max(0, Math.min(1, w)); }
  function ansichtText(w) {
    return w < 0.08 ? 'Außenansicht' : w < 0.46 ? 'Die Hülle öffnet sich' : w < 0.64 ? 'Innenleben' : w < 0.96 ? 'Die Teile lösen sich' : 'Explosion';
  }

  // ---------------------------------------------------------------- Wischbahn
  function wischbahn(el) {
    var bahn = el.querySelector('.wb-bahn'), wert = 0, ziehen = false, zeiger = null, geplant = 0, zuletzt = 0;
    function zeigen(w) {
      wert = klemmen(w);
      bahn.style.setProperty('--wert', wert.toFixed(4));
      bahn.setAttribute('aria-valuenow', String(Math.round(wert * 100)));
      bahn.setAttribute('aria-valuetext', Math.round(wert * 100) + ' Prozent geöffnet – ' + ansichtText(wert));
      el.classList.toggle('ist-offen', wert > 0.96);
      el.classList.toggle('benutzt', wert > 0.02 || el.classList.contains('benutzt'));
    }
    function planen() {
      if (geplant) return;
      geplant = requestAnimationFrame(function () { geplant = 0; senden('modell', { mw: 'ansicht', wert: Math.round(wert * 1000) / 1000 }); });
    }
    function setzen(w) { zuletzt = Date.now(); zeigen(w); planen(); }
    function ausZeiger(e) {
      var r = bahn.getBoundingClientRect(), nutzbar = r.width - 2 * RAND;
      return nutzbar > 0 ? klemmen((e.clientX - r.left - RAND) / nutzbar) : 0;
    }
    bahn.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || ziehen) return;
      ziehen = true; zeiger = e.pointerId;
      try { bahn.setPointerCapture(e.pointerId); } catch (err) { /* ältere Browser */ }
      el.classList.add('zieht'); setzen(ausZeiger(e)); e.preventDefault();
    });
    bahn.addEventListener('pointermove', function (e) { if (ziehen && e.pointerId === zeiger) setzen(ausZeiger(e)); });
    function ende(e) { if (!ziehen || e.pointerId !== zeiger) return; ziehen = false; zeiger = null; zuletzt = Date.now(); el.classList.remove('zieht'); }
    bahn.addEventListener('pointerup', ende);
    bahn.addEventListener('pointercancel', ende);
    bahn.addEventListener('lostpointercapture', ende);
    bahn.addEventListener('keydown', function (e) {
      var schritt = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, PageUp: 0.25, PageDown: -0.25 }[e.key];
      if (schritt !== undefined) setzen(wert + schritt);
      else if (e.key === 'Home') setzen(0);
      else if (e.key === 'End') setzen(1);
      else return;
      e.preventDefault();
    });
    zeigen(0);
    return { folgen: function (f) { if (!ziehen && Date.now() - zuletzt > RUHE_MS) zeigen(f); } };
  }

  // ---------------------------------------------------------------- Start
  function start() {
    var bahnen = [];
    document.querySelectorAll('.wischbahn').forEach(function (el) { bahnen.push(wischbahn(el)); });
    // Statusmeldungen der Medien: Griff folgt dem Modell, Kopfzeile zeigt den Stand
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.mw !== 'status') return;
      ['modell', 'film'].forEach(function (art) {
        var fr = rahmen(art);
        if (!fr || fr.contentWindow !== e.source) return;
        var stand = document.querySelector('.medium[data-medium="' + art + '"] .medium-stand');
        if (art === 'modell') {
          if (typeof d.fortschritt === 'number') bahnen.forEach(function (b) { b.folgen(d.fortschritt); });
          if (stand && d.ansichtLabel) stand.textContent = d.ansichtLabel;
        } else if (stand && typeof d.t === 'number') {
          var s = Math.max(0, Math.floor(d.t));
          stand.textContent = (d.laeuft ? '▶ ' : '⏸ ') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        }
      });
    });
    // Knöpfe in den Aufgaben
    document.addEventListener('click', function (e) {
      var k = e.target.closest('[data-medium-ziel]');
      if (!k) return;
      var art = k.getAttribute('data-medium-ziel'), liste = [];
      try { liste = JSON.parse(k.getAttribute('data-befehle') || '[]'); } catch (err) { liste = []; }
      var buehne = document.querySelector('.medium[data-medium="' + art + '"]');
      if (buehne) buehne.scrollIntoView({ behavior: 'smooth', block: 'center' });
      liste.forEach(function (b, i) { setTimeout(function () { senden(art, b); }, 150 + i * 180); });
      e.preventDefault();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
