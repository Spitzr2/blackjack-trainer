# Blackjack Strategie-Trainer

Mobile-first Web-App (PWA) zum Lernen und Üben von Blackjack: Lernpfad (Level 1–100, Lektionen, Einstufungstest, Abzeichen, Profil), Tisch (Klassisch, Free Bet, Card Counting mit Hi-Lo), Quick Training, Zähl-Training, einstellbare Tischregeln mit exakt berechneter Strategietabelle und Hausvorteil. UI-Sprache: Deutsch.

**Details zu allen Funktionen, Speicherschlüsseln und zum Rechenmodell: [`docs/FUNKTIONEN.md`](docs/FUNKTIONEN.md).** Vor Arbeiten an einem Bereich den passenden Abschnitt dort lesen; nach Änderungen dort nachziehen. **Laufendes Vorhaben: Umbau zur Store-App nach `PLAN.md`** (lokal, nicht im Repo). Vor jeder Arbeit daran den Plan lesen, Einstieg und aktueller Stand in Abschnitt 20.

## Feste Regeln

- Keine Build-Tools, keine externen Abhängigkeiten, **keine Dienste von Drittanbietern** (Google Fonts, CDNs, Analytics) – sonst stimmt der Datenschutzhinweis nicht. Schrift Rubik liegt lokal in `fonts/` (SIL OFL, `fonts/OFL.txt`).
- Daten nur in `localStorage` (Schlüssel `bj…`) und im Cache `bjt-meta`; kein Server.
- Repository `Spitzr2/blackjack-trainer` ist **öffentlich**; GitHub Pages aus `main` (https://spitzr2.github.io/blackjack-trainer/), jeder Push ist nach ca. 1 Minute live. Commits unter `Spitzr2` mit GitHub-noreply-Adresse (in `.git/config`) – keine persönlichen Daten committen.
- Committen ohne Rückfrage erlaubt (deutsche Nachricht, `Co-Authored-By`-Zeile); **pushen nur nach ausdrücklicher Zustimmung**.
- Nach Änderungen an App-Dateien in `sw.js` `CACHE` hochzählen; neue Dateien in `FILES` eintragen.
- Geheime Abzeichen: Bedingungen nie in der App verraten.

## Dateien

- `index.html`: nur Struktur, bindet `styles.css` und die Scripts ein. `styles.css`: alle Styles.
- `engine.js`: Regeln (`R`, `RS`, `RULES`), Rechenmodell, Strategietabelle (`buildStrat`, `rowRule`), Hausvorteil (`houseEdge`, `EDGE`), Schuh, `startHand`, `optionsAfter`, Hi-Lo und Abweichungen (`IDX`, `idxAns`, `INS_IDX`), Restschuh (`COMP`, `withComp`). **Kein DOM-Zugriff** (läuft auch im Worker).
- `texte.js`: Erklärtexte (`why`), EV-Liste (`evHTML`), `handName`, Texte zu Abweichungen.
- `ui.js`: Fenster (`openSheet`/`closeSheet`), Karten, Chips, Sounds, Einführung, Spielablauf, Quick Training, „Meine Fehler“, Konto, Auswertung, Regel-Panel, Event-Handler. Card Counting nur über Haken (`CC()`, `cc…`).
- `count.js`: Card Counting (Tisch, Mitspieler, Versicherung, Staffel, Abfragen, Zähl-Training, Zahlenfeld).
- `lern.js`: Lernpfad, Level/XP, Lektionen, Einstufungstest, Profil, Abzeichen, Effekte, Hand des Tages, Freischaltungen; **startet die App am Ende**.
- `worker.js`: Rechen-Worker (`importScripts('engine.js')`), Jobs `'rules'` und `'edge'`; im Hauptthread `calcBg(m)`, ohne Worker Rückfall auf `calcMain`.
- `manifest.webmanifest`, `sw.js`, `icons/`: PWA. `sw.js` ist network-first (4 s Zeitlimit, dann Cache); `bjt-meta` wird beim Aufräumen nie gelöscht. Funktioniert nur über http(s).

**Klassische Scripts ohne Module**, Ladereihenfolge engine → texte → ui → count → lern; alle Namen auf oberster Ebene teilen einen globalen Bereich. Darum: keine doppelten Namen über Dateien hinweg, und Code, der beim Laden sofort läuft, darf nur auf dieselbe oder frühere Dateien zugreifen.

## Testen

- In der Claude-App die Vorschau „trainer“ aus `.claude/launch.json` (Port 8765) nutzen; die Datei-Vorschau lädt CSS/JS nicht. Sonst `python -m http.server`.
- Script-Fehler legen die ganze App lahm: nach jeder Änderung die Konsole prüfen.
- Auf 360–390 px (Handy) und ab 1000 px (zwei Spalten) testen; die Leiste unten ist fixiert, Split mit 3–4 Händen nutzt kleinere Karten (`data-hn`).
- Vor Tests `localStorage` sichern und danach zurückspielen.
- Der Service Worker kann in der Vorschau alte Dateien liefern, wenn der Server aus war.

## Rechenmodell – Kurzfassung

- Strategietabelle total-dependent, Dealer-Verteilung bedingt auf „kein Dealer-Blackjack“, ohne Peek wird das Blackjack-Risiko eingerechnet. Erklärtexte hängen an `h.ans`, Merksätze kommen aus `rowRule()`.
- Geprüfte Werte (bei Änderungen am Modell erneut prüfen): 6D S17 DAS Resplit 4 = 0,40 % Hausvorteil; Free Bet 6D H17 = 1,03 % (WoO 1,04 %); TC ≈ +3,6 → Spielervorteil ca. +1,5 %. Alle Einzelwerte in `docs/FUNKTIONEN.md`.
