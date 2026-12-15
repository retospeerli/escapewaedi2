# Kartenwerkstatt · Escape-Room

## Start
index.html funktioniert als Einzeldatei. Zum Veröffentlichen auf GitHub Pages genügt sie im Hauptverzeichnis. Die editierbare Variante modular.html lädt main.js und die übrigen Module direkt per HTTP(S), ohne Build-Schritt. Für die Entwicklung diese Variante verwenden. Änderungen in JS-Dateien wirken nicht auf den eingebetteten Stand der Einzeldatei. Für die Veröffentlichung direkt aus den Quellen kann modular.html im veröffentlichten Ordner als index.html mit allen Modulen und Assets dienen. Die interaktiven Wandseiten benötigen Internet. Die Vorschauen und der übrige Raum sind lokal enthalten.

## Bedienung
Neues Spiel beginnt in Level 0. Namen mit mindestens sechs Buchstaben A–Z verwenden. Ä, Ö und Ü werden AE, OE und UE. Leerzeichen, Ziffern und Sonderzeichen sind ungültig. Ein Pseudonym genügt. Die lokalen Vigenère-Codes sind ein Spieleinstieg, keine sichere Anmeldung. Es werden weder Konten angelegt noch Zwischenstände auf einem Server gespeichert.

Maus zum Umsehen, WASD oder Pfeiltasten zum Gehen, Linksklick mit dem Fadenkreuz zum Bedienen. K und P öffnen die Wandstationen. Esc schliesst die Ansicht oder gibt den Mauszeiger frei. Klicke ins Labor, um die Maus wieder zu binden. Raum zurücksetzen startet nur den aktuellen Raum neu.

## Räume

- Level 0 führt in die Steuerung ein. Rechtsklick auf das Modell, kurz gehen und mit Leertaste zurückspringen. Die Bildtafeln vom Westtisch nehmen und auf die Hügel stecken. Mit Q die Auswahl zurücklegen. Alle neun Zuordnungen am Buzzer prüfen. Ein roter Rand bedeutet, dass die Tafel versetzt werden muss.
- Level 1 und 2 sind Durchgänge. Die Türen öffnen sich selbst. Die bisherigen Zugangscodes bleiben gültig.
- Level 3 hat zwölf Wandbilder. Ein Begriffsschild nehmen und das Bild anklicken. Der Kreis steht für eine eingehängte Antwort. Der Buzzer zwischen den Tischen zeigt Häkchen und Kreuze. Alle zwölf Schilder müssen passen. Auf der Nordwand befinden sich links die Landeskarte und rechts ThingLink.
- Level 4 beginnt mit 20 Paaren. Nach dem letzten Paar erscheint die Bodenkarte. Alle zwanzig Luftbildtafeln verteilen. Der Fusspunkt des Pflocks zählt. Der Buzzer prüft die Abweichung vom Bildzentrum. Zwölf Treffer innerhalb von je 150 m genügen. Der Levelcode startet immer beim Memory.

## Herkunft und Genauigkeit

Die Bildtafeln A bis I zeigen direkt die Ausschnitte aus dem eingescannten Arbeitsblatt. Die geschlossenen Kurven wurden als Höhenstufen ausgewertet. raster.js enthält die interpolierten Höhen für ein gemeinsames Netz. Die Vorlage enthält keine Messhöhen. Die Zwischenflächen, Höhenüberhöhung und Abstände zwischen den neun Gruppen sind modelliert. Die Zuordnung richtet sich nach den neun Ausschnittsbereichen.

Landeskarte und Luftbilder © swisstopo aus der vorhandenen Kartenwerkstatt. Die beiden Bildbögen enthalten je 20 Ausschnitte zu 500 m. Die 12 separaten Bodenbildkacheln stammen aus der hochgeladenen Wädenswil-Karte. LV95-Seitenrahmen einschliesslich Rand gemäss bisherigem Bildabgleich von 2688348.4 / 1222771.9 bis 2695848.4 / 1235271.9. Die Koordinaten der Bildzentren stehen in orte.js.

## Erweiterungen

Die Reihenfolge steht in levels.js, die Zugangswörter in crypto.js. Neue Levels hinten anhängen. engine.js enthält die gemeinsame Steuerung. raum.js stellt Bildtafeln, Tisch, Buzzer und Ladefunktionen bereit. tests.mjs prüft Namen und persönliche Zugangscodes. Three.js und three-mesh-bvh samt Lizenzen liegen in vendor.
