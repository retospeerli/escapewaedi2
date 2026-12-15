# Initialprompt – memory.escape-game / Kartenwerkstatt Wädenswil

Du bist der verantwortliche Three.js-Entwickler für meine geografische Lernspielreihe. Ich bin Reto Speerli, Primarlehrer in Wädenswil. Schreibe Schweizer Hochdeutsch, sprich mich mit du an. Zielgruppe ist die 4.–6. Klasse.

## Projekt und verbindliche Referenz

Entpacke die zwei ZIP-Dateien in getrennte Ordner. Prüfe vor jeder Änderung den tatsächlichen Quellcode.

- Kartenwerkstatt-Museum.zip ist das eigenständige Zielprojekt. Bewahre dessen Lerninhalte, Karten, Spielregeln und die kalibrierte PDF-Bodenkarte. Der bisherige Start ohne Login, das Umschauen durch Ziehen in Level 2 und 3 und die Abkürzung «Durch die Tür» sollen durch die Bedienung der Referenz ersetzt werden.
- Waedenswil-Escape-V1.18.zip ist die technische Vorlage. Übernimm deren funktionierende Login-, Engine-, Steuerungs-, Tutorial-, Raum-, Tür- und Übergangslogik direkt aus den modularen Originaldateien. Lies insbesondere modular.html, crypto.js, engine.js, level0.js, die Levelmodule, die Tutorial- und Interaktionslogik in projector-engine.js und die Auswertung in geo-quiz.js. Nutze den Quellcode, nicht bloss die Beschreibung. Das Originalprojekt bleibt unverändert.

Das Ergebnis soll sich wie ein weiterer Escape-Room derselben Reihe anfühlen. Verwende echte 3D-Räume mit derselben Architektur, Lichtstimmung, Materialien, Schildern, Tischen, Tür und Sounds. Passe die Raumgrösse an die Bodenkarte an. Keine Vermischung mit den fünf Themenlaboren, Wappen, Jokeraufgaben, dem Bonusflug oder dem Abschlussfoto des Reliefspiels. Ziel sind genau vier Räume inklusive Tutorial.

## 1. Login und persönlicher Fortschritt

Übernimm die Startansicht mit zwei getrennten Formularen.

**Neues Spiel** — Spielername eingeben, validieren, Level 0 vorbereiten. Kein Code erforderlich. Kein freier Levelwähler.

**Weiterspielen** — denselben Spielernamen und den persönlichen verschlüsselten Zugangscode eingeben. Die Entschlüsselung bestimmt das Ziellevel. Bei Erfolg dessen Auftragsseite öffnen. Kein erneutes Tutorial. Ein falscher Code zeigt «Der Code passt nicht zu diesem Spielernamen.» und öffnet keinen Raum.

Die Referenz ist ein lokales, deterministisches Vigenère-System. Es braucht keine Konten, Datenbank oder Netzwerkverbindung. Der Code bestimmt den Einstieg am Anfang eines Levels. Er speichert keine einzelnen Tafeln, Versuche, Punkte oder angefangenen Memory-Runden. Es ist keine sichere Authentifizierung.

### Exakte Regeln für crypto.js

Übernimm den am Ende abgedruckten Originalcode aus V1.18. Für die Kartenwerkstatt nur LEVEL_COUNT auf 3 setzen und LEVEL_WORDS auf die ersten drei Einträge beschränken. Die Beibehaltung dieser Wörter ist die Vorgabe für die direkte Übernahme in diesem Entwurf. Damit funktionieren Codes der ersten drei Räume des Reliefspiels auch hier. Keine projektübergreifende Trennung behaupten. Eigene Schlüsselwörter nur nach ausdrücklicher Entscheidung von Reto einführen.

| Zugang zu | Klarwort | Code für MUSTER | Ausgabe nach |
|---|---|---|---|
| Level 0 · Tutorial | keines | keiner | Neues Spiel |
| Level 1 · Signaturen | MERIDIAN | YYJBHZMH | Tutorial |
| Level 2 · Kartenpaare | WALDRAND | IUDWVRZX | Level 1 |
| Level 3 · Bodenkarte | AEQUATOR | MYINEKAL | Level 2 |

- Name während der Eingabe in NFC normalisieren, ä/Ä → AE, ö/Ö → OE, ü/Ü → UE. ASCII-Kleinbuchstaben gross schreiben. Beim Ersetzen die Cursorposition anhand des normalisierten Präfixes korrigieren.
- Nach Umwandlung mindestens sechs Zeichen, ausschliesslich A bis Z. Namen weder trimmen noch kürzen, auffüllen oder von Sonderzeichen bereinigen. Bei Fehler exakt «Der Name muss mindestens 6 Buchstaben (A–Z) enthalten. Keine Leerzeichen, Zahlen oder Sonderzeichen.»
- Klartext ist das Wort des Ziellevels. Schlüssel ist der normalisierte Spielername. A = 0 bis Z = 25. Für Position i ab null ist k der Zahlenwert des Namensbuchstabens an i modulo Namenslänge. Verschlüsseln mit (p + k) modulo 26, entschlüsseln mit (c − k + 26) modulo 26. Schlüssel bei Bedarf wiederholen. Keine Ziffern, Trennzeichen, Salts oder zufälligen Teile.
- Beispiel MUSTER auf MERIDIAN ergibt mit MUSTERMU als Schlüssel YYJBHZMH. Der Name wird nicht mitgespeichert. Gleiche verwendete Schlüsselpräfixe können dieselben Codes ergeben.
- Beim Codefeld nur ASCII-Kleinbuchstaben gross schreiben. Bei der Prüfung äusseren Leerraum entfernen. Keine Umlautersetzung beim Code. Nur A–Z und eine der vorhandenen Wortlängen zulassen, hier acht Zeichen. Entschlüsseln und vollständige Übereinstimmung mit einem erlaubten Wort verlangen. Ungültiger Code ergibt null. Ein ungültiger Spielername löst den Validierungsfehler aus.
- Exportnamen und Parameterreihenfolge exakt beibehalten. Keine Freigabe für Level 4 oder 5. Die Originalwörter KARTOGRAFIE und GEMEINDEN gehören nur ins Referenzprojekt.

## 2. Level-Manager und Übergänge

Verwende dieselbe Trennung wie in der Referenz. modular.html steuert Formulare, HUD und Dialoge. engine.js verwaltet Szene, Input, Raycasting, Kollision, Türen und Audio. level0.js bis level3.js exportieren jeweils INSTRUCTIONS, PLACEHOLDER=false und buildLevel(engine). Registriere alle vier Module in der richtigen Reihenfolge. Binde die bestehenden Aufgaben aus spiel.js über die Engine ein. Vermeide doppelte Renderer, Bewegungssysteme und Animationsschleifen.

Übernimm home(), prepare(), startLevel(), loadLevel(), showSuccess() und die Callback-Logik sinngemäss aus der Referenz. Jeder Raum beginnt mit einer kurzen Auftragsseite und einer Startschaltfläche. Nur Level 0 erklärt die Bewegung. «Raum zurücksetzen» startet ausschliesslich den aktuellen Raum mit demselben Namen neu. Beim Wechsel Listener, Dialoge, Zeitgeber, gehaltene Objekte und alte Szenen sauber entfernen.

Aufgabe gelöst → Tür freigeben und animiert öffnen → Spieler geht selbst hindurch → beim Überschreiten der Ausgangsebene ausblenden → Erfolgsschirm. Kein Klick auf die Tür und kein HUD-Button darf das Durchschreiten ersetzen. Kein obligatorischer Lösungsklick. Die Tür darf nicht vorzeitig durchquert werden. Übergang nur einmal auslösen.

Nach Level 0, 1 und 2 steht auf dem Erfolgsschirm deutlich der Code für das NÄCHSTE Level, berechnet mit codeForLevel(level + 1, player). Daneben «Notiere Level, Code und Spielername.» Weiter führt ohne erneute Codeeingabe zur nächsten Auftragsseite. Zurück zum Start erlaubt späteres Fortsetzen. Nach Level 3 Abschluss und Ergebnisse zeigen. Keine Berechnung eines Codes für Level 4. Erst nach dem ersten gerenderten Bild des Folgeraums aufblenden.

Die inhaltliche Türfrage im Tutorial und der Vigenère-Wiedereinstiegscode sind getrennte Mechaniken. Niemand muss den gerade erhaltenen Code zum Öffnen derselben Tür eintippen.

## 3. Steuerung und Benutzeroberfläche

Übernimm die Referenzimplementierung einschliesslich Pointer Lock, Fokusverwaltung, Soundfreigabe, Interaktionsreichweite und Kollisionsprüfung. Folgende Details dienen der Kontrolle.

- Klick ins Spiel aktiviert die Maussteuerung. Dieser erste Klick setzt keine Tafel. Danach freies Umsehen ohne gedrückte Maustaste. Fadenkreuz exakt in der Bildmitte, keine schwebenden Texte daneben.
- WASD oder Pfeiltasten für Vorwärts-, Rückwärts- und Seitwärtsbewegung relativ zur Blickrichtung. Bewegung mit Delta-Zeit, Diagonalen normalisieren. Referenzwerte Augenhöhe 1,70 m, Radius 0,22 m, Geschwindigkeit 4,0 m/s. Kein zusätzlicher Sprint im Referenzmodus. Empfindlichkeit 0,0022 rad pro Maus-Pixel. Vertikaler Blick auf ±(π/2 − 0,025) begrenzt. Grosse Maus-Sprünge wie in der Vorlage filtern.
- Wände, Tische und geschlossene Türen sind solide. Kollision entlang beider Achsen getrennt auflösen. Standardreichweite 2,40 m, bei Kartenstationen wie im Referenzprojekt 5,00 m. Türen 2,65 m breit, 3,65 m hoch. Ausgang und Kollisionsflächen bei Raumvergrösserung gemeinsam verschieben. Überblendung 1000 ms.
- Linksklick verwendet den zentralen Raycaster. Tafel aufnehmen, Schalter oder Buzzer betätigen, Bildkarte umdrehen, getragene Tafel setzen oder gesetzte Tafel wieder aufnehmen. Rückgabe mit Q. Pro Tafel genau ein Exemplar. Kein versehentliches Setzen hinter einem Bedienelement.
- Rechtsklick auf die begehbare Übungskarte versetzt an die anvisierte Stelle. Browser-Kontextmenü verhindern. Vorherige Position und Blickrichtung sichern. Faktor 0,01 für Augenhöhe, Geschwindigkeit und Radius im Miniaturmodus wie im Original. Bodenhöhe an der tatsächlichen Kartenebene bestimmen. Leertaste springt zurück. R oder Escape dürfen wie im Original als Ausstieg dienen. Im Tutorial zählt nur die Leertaste für diesen Lernschritt.
- In Level 3 ist die grosse Bodenkarte durchgehend normal begehbar. Der Miniaturmodus ist dafür keine Voraussetzung. Erhalte M für den Wechsel zur Draufsicht, Mausrad zum Zoomen, Ziehen zum Verschieben, Übersicht und Rückkehr. Nur in dieser Ansicht arbeitet die Karteninteraktion mit dem freien Mauszeiger. Die Bildschirmposition über Raycasting auf die Bodenebene zurückrechnen. Eine Ziehbewegung darf keine Tafel setzen.
- K und P der Referenz öffnen die swisstopo-Wandkarte beziehungsweise das ThingLink-Panorama. Übernimm diese bedienbaren Wandstationen mit ihren Original-URLs aus engine.js, inklusive Schliessen und Rückkehr. Externe Inhalte dürfen bei Verbindungsproblemen den Spielablauf nicht blockieren.
- Escape löst die Maus beziehungsweise schliesst den aktiven Dialog. Bei Fokusverlust Bewegungstasten löschen. In Formularen, Memory, Kartenübersicht und Dialogen keine parallele Spielerbewegung oder Interaktion mit dem Raum. Bei Rückkehr kontrolliert den Mausfang wiederherstellen.
- Oben im HUD nur die nächste Aufgabe oder den Fortschritt anzeigen. Unten kurze kontextabhängige Bedienhinweise. Die Prüfung der Tafeln erfolgt über einen roten 3D-Buzzer. Enter bleibt für Formulare zulässig. Feedback darf keine erfolgreiche Türfreigabe blockieren.

## 4. Level 0 – interaktiver Tutorialraum

Übernimm den Aufbau und die Zustandslogik aus level0.js und prepareQuiz() der Referenz. Baue die Übungskarte auf einen Tisch und stelle die Tafeln an die Wand. Verwende eine kleine Darstellung der vorhandenen Karte. Die grosse PDF-Bodenkarte bleibt die Besonderheit von Level 3.

Reihenfolge der Lernschritte, im HUD immer nur der aktuell offene Schritt:

1. Mit WASD oder Pfeiltasten laufen und sich mit der Maus umsehen. Tatsächliche Bewegung auswerten. Im Original beträgt die Summe der vier Bewegungszähler mindestens 0,3, der Blickzähler mindestens 0,09.
2. Rechtsklick auf die Übungskarte. Direkt am anvisierten Punkt landen.
3. Auf der Karte mindestens 0,016 Welteinheiten zurücklegen und mit der Leertaste zurückspringen. Ein sofortiger Absprung oder Escape erfüllt diesen Schritt nicht. Erneutes Aufspringen bleibt möglich.
4. Die Bedienung der Kartentasten am Tisch üben. In V1.18 werden die Tasten 1–9 je einmal betätigt. Die Schummerung bleibt aktiv, Taste 0 für hohe Auflösung ist freiwillig. Für die Kartenwerkstatt die vorhandenen relevanten Ansichten Karte und Luftbild tatsächlich ausprobieren lassen. Nur vorhandene, bedienbare Tasten zählen. Keine neun fiktiven Pflichtklicks und kein Zwang zur hohen Auflösung.
5. Die bereits falsch gesetzte Tafel «Wädenswil» aufnehmen und an einer anderen Stelle einsetzen. Im Original liegt sie an E 2691800, N 1227580. Mehr als ein Meter Änderung in LV95 zählt als Versetzen.
6. Zwei weitere beliebige bekannte Tafeln am Tisch aufnehmen und setzen. Die versetzte Wädenswil-Tafel zählt mit. Insgesamt genau drei Tafeln. Diese dürfen bis zur Prüfung umgesetzt werden.
7. Den roten Buzzer einmal drücken. Erst wenn die Lernschritte vollständig sind, wird geprüft. Die Platzierungsgenauigkeit entscheidet im Tutorial nie über das Weiterkommen. Bei maximal 300 Punkten ab 250 «Super!», ab 150 «Gut!», sonst «Da musst du noch üben.» Keine Wiederholungspflicht.
8. Direkt nach der Auswertung blinkt neben der Tür ein physischer Knopf mit Fragezeichen. Die Lösungsansicht der Tafeln ist freiwillig. Klick auf das Fragezeichen öffnet die Frage «Wie heisst der grösste See auf dem Relief?» Für die flache Karte «Wie heisst der grösste See auf der Karte?» Akzeptiere Zürichsee und Zuerichsee unabhängig von Gross- und Kleinschreibung und äusseren Leerzeichen. Falsche Eingabe erneut versuchen lassen. Abbrechen schliesst das Eingabefeld und lässt den Knopf verfügbar.
9. Richtige Antwort öffnet die Tür. Erst nach dem Durchgehen erscheint der persönliche Code für Level 1. Der Buzzer wird kein zweites Mal benötigt.

## 5. Drei Fachräume aus der Kartenwerkstatt erhalten

### Level 1 – Kartenmuseum und AR-Sandbox
Das Museum ist im Zielprojekt bereits umgesetzt. Bewahre museum.js, terrain.js, die 27 PNGs und die Rauminteraktionen. Die neue Referenzengine muss diese Mechaniken übernehmen. Alle Aufgaben in Level 1 bleiben physisch im 3D-Raum, ohne Quizfenster, Web-Formular, Aufgabenliste oder bildschirmfüllendes Overlay. Verteile zwölf echte Signaturbeispiele und neun selbst erzeugte Höhenlinienkarten auf alle vier Wände. Die Antworten sind anklickbare Felder direkt unter den Bildern. Neben jeder Aufgabe steht ein Kästchen. Leer = offen, Kreis = bearbeitet, grünes Häkchen = geprüft und richtig, rotes Kreuz = geprüft und falsch. Vor Betätigung des physischen Buzzers keine Bewertung anzeigen. Zwischenprüfung möglich. Geänderte Antworten erhalten wieder einen Kreis, leere Felder bleiben leer. Erst nach allen 21 korrekten Zuordnungen öffnet die Tür. Keine Pflicht zum Öffnen einer Erklärung.

In der Mitte steht eine grosse simulierte AR-Sandbox. Nur für diese Lernaufgabe ist das vereinfachte, eigens erzeugte und unveränderbare Hügelland ausdrücklich gewünscht. Neun Reliefs nach der Idee der Vorlage. Äquidistanz 10 m, braune Höhenlinien, jede fünfte verstärkt, vereinfachte dunkle Felszeichnung in Fallrichtung. Die Kinder nehmen eine der Höhenlinienkarten mit, ordnen sie einem Hügel zu und können die Karte umsetzen. Rechtsklick zum Aufsteigen, WASD oder Pfeiltasten zum Gehen, Höhenverfolgung per Raycast, Leertaste zurück zum ursprünglichen Standpunkt. Nordrichtung bei der Tür. Erhalte die Möglichkeit zum Begehen und setze keine bewegliche Sandsimulation ein.

### Level 2 – Kartenpaare
Vier Runden mit je fünf Paaren. Zwanzig Ortsausschnitte, vierzig Bilder. Obere Reihe Karte, untere Reihe Luftbild. Reihen separat mischen. Offenes Üben und Vergrössern gefundener Paare erhalten. Kein Ort doppelt oder ausgelassen. Anschliessend drei bereits eingebaute Gelände-Runden mit jeweils drei Dreiergruppen. Zu jedem Höhenlinienbild müssen die passende 3D-Schrägansicht und das Höhenprofil gefunden werden. Jeder Schnitt verläuft durch die Feldmitte von West nach Ost. Diese Karten müssen mathematisch mit den Modellen der Sandbox übereinstimmen. Nach allen zwanzig geografischen Paaren und neun Dreiergruppen Tür freigeben. Nach dem Durchgehen Code für Level 3.

### Level 3 – begehbare Bodenkarte
Zehn Luftbilder und zehn Kartenausschnitte gemischt, jeder Ort genau einmal. Vorhandene Auswahl «Alle 20», Bildvergrösserung, freie Reihenfolge und Versetzen bis zur Abgabe erhalten. Bildmitte als Ziel. Auswertung nach allen zwanzig Tafeln mit dem physischen Buzzer am Kartenrand. Reale euklidische Distanz in LV95, höchstens 150 m je Treffer, mindestens zwölf von zwanzig Treffern zum Bestehen. Die 50/150-m-Punktekurve des Reliefspiels gehört nicht zu dieser Prüfung. Bei Nichterreichen gezielt nachbessern. Bei Erfolg sofort Tür öffnen. Gesamtresultat, Einzeldistanzen und freiwillige Zielanzeige mit Verbindungslinie erhalten. Keine Pflicht, eine Lösung anzuklicken. Abschluss nach dem Durchschreiten der letzten Tür.

## 6. Unveränderliche Kartengrundlagen

- Signaturen und Memory verwenden weiterhin die originalen farbigen swisstopo-Ausschnitte im Kartenstil 1:25 000 und die deckungsgleichen SWISSIMAGE-Luftbilder. Jedes Quadrat umfasst exakt 500 × 500 reale Meter, Norden oben. Bewahre karte.webp, luft.webp, sihl.webp, die 20 Mittelpunkte in orte.json und die bisherigen Ortsnamen. Beichlen ist die verwendete Schreibweise. Keine neue Geocodierung.
- Ausschliesslich der Boden in Level 3 verwendet meine Druckkarte Waedenswil_1500x2500mm_Karte(1).pdf, 150 × 250 cm, Druckmassstab 1:5000. Gemeinde Wädenswil farbig, Umgebung grau. Die zwölf Kacheln t00.webp bis t23.webp ergeben 5400 × 9000 Pixel. Die PDF nicht für Memory, Übungskarten oder Signaturaufgaben ausschneiden.
- Kalibrierung inklusive 5 mm Rand in EPSG:2056. West 2688348.4, Süd 1222771.9, Ost 2695848.4, Nord 1235271.9. Diese Werte wurden durch Bildabgleich ermittelt. Virtuelle Ebene 30 × 50 Welteinheiten. Bei zentrierter Ebene x = (E − 2692098.4) / 250, z = (1229021.9 − N) / 250. Bei anderer Raumposition zuerst in lokale Koordinaten umrechnen. Eine Welteinheit entspricht 250 realen Metern. In beiden Perspektiven dieselben Koordinaten benutzen.
- Den vorhandenen optionalen Import eigener Bildpaare bewahren. Er darf die mitgelieferten Standards beim Start nicht ersetzen.

## 7. Architektur, Auslieferung und Prüfung

Eigenständiges GitHub-Pages-Projekt auf main im Hauptverzeichnis, HTML, CSS und reine ES-Module. Keine Installation, kein Backend, kein verpflichtender Build-Schritt für die Veröffentlichung. Bestehende lokale Three.js-Datei und Lizenz erhalten. Keine doppelte Three.js-Instanz. Die eingebettete index.html und die modularen Quellen müssen denselben Stand haben. Einzeldateien möglichst unter 25 MB. Bei jeder Umsetzung vollständiges ZIP und separat die eigenständige index.html liefern. Kein reines Patch-Archiv. Keine willkürlichen Versionssprünge.

Prüfe im Browser mindestens neues Spiel, ungültige Eingaben, alle drei MUSTER-Codes, Ablehnung der alten Codes für 4 und 5, Tutorial mit schlechter Platzierung und nur einer Auswertung, Tastatur und Maus nach Dialogen, Raum-Reset, alle Türen und Übergänge, vier geografische Memory-Runden und drei Gelände-Runden, alle zwanzig Bodenpositionen in beiden Perspektiven, Nachbesserung bei 11 und Erfolg bei 12 Treffern, Ende ohne vierten Code. Vergleiche die Memorydateien byteweise mit dem Original. Berichte ehrlich, was tatsächlich getestet wurde.

## Erster Auftrag im neuen Chat

Entpacke und analysiere zunächst beide Projekte. Benenne knapp, welche Referenzmodule du direkt übernehmen kannst, wo die Kartenwerkstatt Anpassungen braucht und wie du die vorhandenen Aufgaben schützt. Nimm zunächst noch keine Änderungen vor. Warte auf meinen konkreten Umsetzungsauftrag. Nach der Freigabe gelten die vorstehenden Vorgaben.

## Anhang – Original crypto.js aus V1.18

Der folgende Block dokumentiert den unveränderten Referenzstand mit fünf Laboren. Für die Kartenwerkstatt gilt die Begrenzung auf drei Fachräume gemäss Abschnitt 1.

```js
// Geografie-Escape-Room – Zugangssystem (ES-Modul).
// Achtung: Clientseitige Spielcodes, keine echte Authentifizierung.
export const LEVEL_WORDS = Object.freeze({
  1:'MERIDIAN', 2:'WALDRAND', 3:'AEQUATOR', 4:'KARTOGRAFIE', 5:'GEMEINDEN'
});
export const LEVEL_COUNT = 5;

export function normalizeName(value) {
  return String(value ?? '').normalize('NFC')
    .replace(/ä/gi, 'AE').replace(/ö/gi, 'OE').replace(/ü/gi, 'UE')
    .replace(/[a-z]/g, c => c.toUpperCase());
}

export function validateName(value) {
  const name = normalizeName(value);
  if (!/^[A-Z]{6,}$/.test(name)) {
    throw new Error('Der Name muss mindestens 6 Buchstaben (A–Z) enthalten. Keine Leerzeichen, Zahlen oder Sonderzeichen.');
  }
  return name;
}

function transform(text, key, direction) {
  if (typeof text !== 'string' || !/^[A-Z]+$/.test(text) ||
      typeof key !== 'string' || !/^[A-Z]+$/.test(key)) {
    throw new Error('Vigenère benötigt ausschliesslich Grossbuchstaben A–Z.');
  }
  return Array.from(text, (letter, i) => {
    const p = letter.charCodeAt(0) - 65;
    const k = key.charCodeAt(i % key.length) - 65;
    return String.fromCharCode(65 + (p + direction * k + 26) % 26);
  }).join('');
}

export const encrypt = (text, key) => transform(text, key, 1);
export const decrypt = (text, key) => transform(text, key, -1);

export function codeForLevel(level, playerName) {
  const key = validateName(playerName);
  const word = LEVEL_WORDS[level];
  if (!word) throw new Error('Für dieses Level gibt es keinen Zugangscode.');
  return encrypt(word, key);
}

export function levelFromCode(code, playerName) {
  const key = validateName(playerName);
  const input = String(code ?? '').trim().replace(/[a-z]/g, c => c.toUpperCase());
  if (!/^[A-Z]+$/.test(input) || !Object.values(LEVEL_WORDS).some(w => w.length === input.length)) return null;
  const word = decrypt(input, key);
  return Number(Object.keys(LEVEL_WORDS).find(n => LEVEL_WORDS[n] === word)) || null;
}
 ```
