# Blackjack Strategie-Trainer

Mobile-first Web-App zum Lernen und Üben der Blackjack Basic Strategy. UI-Sprache: Deutsch.

## Aufbau

Keine Build-Tools, keine externen Abhängigkeiten. Die Schrift Rubik liegt lokal in `fonts/` (variable woff2, Latin, SIL OFL – Lizenz in `fonts/OFL.txt`); bitte keine Dienste von Drittanbietern einbinden (Google Fonts, CDNs, Analytics), sonst stimmt der Datenschutzhinweis nicht mehr. Dateien:

- `index.html`: nur die Struktur (HTML), bindet `styles.css` und die drei Scripts ein.
- `styles.css`: alle Styles.
- `engine.js`: Hilfsfunktionen (`lbl`, `pc`, `evMoney`, `N`), Tischregeln (`R`, `RULES`, `rulesSum`, `peeks`), Rechenmodell, Strategietabelle (`buildStrat`, `rowRule`), Hausvorteil (`houseEdge`), Schuh (`makeShoe`), Starthand (`startHand`) und Optionen für Folgezüge (`optionsAfter`). Kein DOM-Zugriff.
- `texte.js`: Erklärtexte (`why`), EV-Vergleichsliste (`evHTML`), `handName`.
- `ui.js`: Menü und Fenster von unten (`openSheet`/`closeSheet`), Karten zeichnen (`cardHTML`, Symbol-Anordnung `PIPS`, Bildkarten-Grafik `EMBLEM`), Chips-Stapel (`stackHTML`), Ergebnis-Banner, Sounds (`snd`, WebAudio), Einführung (`INTRO`), Kontoverlauf (`chartUI`), Spielablauf (Phasen, Züge, Dealer, Abrechnung), Quick Training, „Meine Fehler“ (Spaced Repetition), Tisch zeichnen, Konto und Einsatz, Auswertung, Regel-Panel, Hausvorteil-Anzeige, Event-Handler, Service-Worker-Registrierung; startet die App in der letzten Zeile.
- `manifest.webmanifest`, `sw.js`, `icons/`: installierbar als Handy-App (PWA) und offline nutzbar. `sw.js` lädt online immer frisch (network-first, `cache:'no-cache'`) und fällt offline auf den Cache zurück; neue Dateien in `FILES` eintragen und `CACHE` hochzählen. Funktioniert nur über http(s), nicht per Doppelklick auf die Datei. Icons wurden mit PowerShell/System.Drawing erzeugt.

Die Scripts sind normale (klassische) Scripts ohne Module, Ladereihenfolge engine → texte → ui. Ihre `const`/`let`/`function`-Namen auf oberster Ebene sind gemeinsam für alle drei Dateien sichtbar. Darum: keine doppelten Namen über Dateien hinweg, und Code, der beim Laden sofort läuft, darf nur auf Dinge aus derselben oder einer früheren Datei zugreifen (Funktionsaufrufe zur Laufzeit sind egal).

- Lokal testen: `index.html` direkt im Browser öffnen oder `python -m http.server` im Ordner starten. In der Claude-App die Vorschau "trainer" aus `.claude/launch.json` nutzen (Port 8765) – die Datei-Vorschau lädt die getrennten CSS/JS-Dateien nicht.

- Online: https://spitzr2.github.io/blackjack-trainer/ (GitHub Pages aus Branch `main`, Repository `Spitzr2/blackjack-trainer`, öffentlich). Jeder Push auf `main` geht nach ca. 1 Minute live. Commits laufen unter `Spitzr2` mit der GitHub-noreply-Adresse (lokal in `.git/config` gesetzt) – keine persönlichen Daten committen. Nach Änderungen an App-Dateien in `sw.js` `CACHE` hochzählen, damit installierte Apps die neue Version sicher bekommen.

## Funktionen

- Drei Modi, Auswahl über das Menü oben links (Variable `app` in `ui.js`, gespeichert in `bjmode` = `{app, pick}`). Elemente nur für einen Modus tragen die Klassen `g-only` / `q-only` / `c-only` / `no-count` (gesteuert über `body[data-app]`). Wechsel aus dem Spiel nur zwischen zwei Händen.
- **Spiel** (`'game'`): wie an einem echten Tisch, immer echtes Austeilen aus einem frisch gemischten Schuh (`makeShoe`), inkl. Spieler- und Dealer-Blackjack. Variable `phase`:
  1. `'bet'`: Leiste unten eingeklappt: Einsatz-Knopf + „Austeilen“; Antippen des Einsatzes (oder der Chips im Setzkreis) klappt Chips 5/25/100/500, Zurück, ½, 2× und Löschen auf (bei Einsatz 0 automatisch offen, beim Austeilen wieder zu). Tischlimit 5–500 $. Der Einsatz bleibt von Hand zu Hand liegen; „Austeilen“ (oder Leertaste/Enter) startet die Runde und zieht ihn vom Konto ab.
  2. `'play'`: Du spielst alles selbst – Hit beliebig oft, Stand, Double, Split mit Resplit (bis `R.rsp` Hände; jede Hand einzeln, aktive Hand golden umrandet; gesplittete Hände bekommen ihre zweite Karte, wenn sie dran sind), Aufgeben (nur als erster Zug). Gesplittete Asse: ohne `R.hsa` nur eine Karte (bei einem weiteren Ass ggf. erneut splitten), mit `R.hsa` normal weiterspielen. Bei 21 oder überkauft geht es automatisch weiter.
  3. `'dealer'`: Leiste zeigt nur eine Statuszeile („Dealer zieht …“). Hole Card wird umgedreht (Flip), der Dealer zieht sichtbar Karte für Karte (Pausen über `wait()`, bei „Bewegung reduzieren“ kurz), dann Abrechnung mit großem Ergebnis-Banner (verschwindet nach ca. 2 s), verlorene Chips wandern zum Dealer, Gewinne kommen dazu, und zurück zu `'bet'`. Die gespielte Hand bleibt bis zum nächsten Austeilen liegen; über der Leiste steht eine Zusammenfassung (✓/✕, Ergebnis, „Details“ öffnet die Auswertung).
- Tisch: Karten mit echter Symbol-Anordnung, Wert in beiden Ecken, Bildkarten (B/D/K) mit eigener Grafik; Kartenschuh rechts, neue Karten fliegen aus dem Schuh. Summen-Kreis neben Spieler- und Dealer-Hand (Dealer: vor dem Aufdecken nur die offene Karte). Chips als Stapel neben der Hand.
- **Quick Training** (`'quick'`): nur Entscheidungen, kein Geld. Auswahl der Hände (`pick`: Alle, Hart, Soft, Paare, Meine Fehler). Kein Zeitlimit (bewusst). Richtig → kurzes ✓ mit Antwortzeit, nach ca. 0,45 s nächste Hand. Falsch → die Aktionstasten zeigen den EV jeder Option (beste mit ✓, gewählte rot), darüber ein Satz („X bringt im Schnitt Y $ pro 100 $ mehr als Z“), Merksatz, „Erklärung“ (ausführlich im Fenster bzw. am Desktop rechts) und „Weiter“ (Leertaste). Sitzungsleiste: Hände, Quote, Ø Antwortzeit, Serie (Neustart-Knopf). Ohne Hausvorteil-/Statistik-Schild, Schuh und Filzdruck. Der Dealer hat hier nie Blackjack. Tippen auf ein Feld der Strategietabelle übt genau diese Hand im Quick Training (aus dem Spiel nur zwischen zwei Händen).
- **Card Counting** (`'count'`): bisher nur ein Platzhalter.
- „Meine Fehler“ mit wachsenden Abständen (`st.miss` = `[{k, c, due}]`, Uhr = Zahl der bewerteten Züge `st.n`): nach einem Fehler kommt die Hand nach 3 Zügen wieder, nach richtigen Antworten nach 8 bzw. 20; dreimal in Folge richtig = gelernt. Gemerkt werden falsche erste Züge (Schlüssel wie `hard:16:10`) und falsche Folgezüge mit 3+ Karten als Situation (`xhard:16:10`, `xsoft:7:9` → Hand mit 3+ Karten, nur Hit/Stand). Im Quick Training kommen fällige Fehler bei „Alle Hände“ zwischendurch, bei „Meine Fehler“ gezielt (sonst gemischte Hände, bis wieder einer fällig ist). Alte gespeicherte Listen (nur Strings) werden beim Laden umgewandelt.
- Bewertung: Jeder Zug wird sofort bewertet und zählt für Quote und Serie. Erster Zug: nach der Strategietabelle (`stratFor`); Folgezüge (nach Hit oder Split, auch Resplit) und Situationen: beste Option aus `optionsAfter`.
- Aufbau: Handy eine Spalte, Leiste unten fixiert (Höhe als `--dockh`), alles Weitere als Fenster von unten: Tischregeln, Strategietabelle, Statistik, Info (über das Menü) und Auswertung/Erklärung. Ab 1000 px zwei Spalten: Tisch links (Leiste sticky), Auswertung und Strategietabelle (`.sheet.side`) fest rechts; die übrigen Fenster als Dialog. Menü oben links: Modus, darunter Tischregeln, Strategietabelle, Statistik, Info, Sound an/aus (`bjsound`), Einführung.
- Einführung beim ersten Öffnen (4 Seiten, `bjintro`), über das Menü erneut aufrufbar.
- Sound: nur Töne, im Browser erzeugt (Karte, Umdrehen, Chips, Gewinn, Verlust, Blackjack, richtig/falsch), keine Vibration.
- Tastenkürzel (H S D P R, Leertaste) werden nur bei Maus/Tastatur als `<kbd>` angezeigt.
- Auswertung nach einer Spiel-Hand (Fenster „Auswertung“): Ergebnis pro Hand und Kontostand, Hinweis „Glück gehabt“ / „Pech“, Liste aller Züge mit Kosten falscher Züge, dazu für den ersten Zug Erklärung, Merksatz und EV-Vergleich aller Optionen (pro 100 $ Einsatz, mit Gewinn-/Push-/Verlust-Wahrscheinlichkeit).
- Einstellbare Tischregeln: Blackjack-Auszahlung (3:2 / 6:5 / 1:1), Decks (1/2/4/6/8), S17/H17, Double (alle / 9–11 / 10–11), Double nach Split, Resplit (nein / bis 3 / bis 4 Hände), Asse erneut splitten, Ziehen nach Split-Assen, Late Surrender, Dealer-Peek (bei Ass und Zehn / nur bei Ass / nie) und – ohne Peek – ob bei Dealer-Blackjack alle Einsätze oder nur der Grundeinsatz (OBO) verloren gehen. Gruppiert (Auszahlung und Schuh, Dealer, Verdoppeln und Split, Aufgeben) plus fertige Regelsätze (`PRESETS`: Standard USA, Las Vegas H17, Atlantic City, Europa ohne Hole Card, 6:5-Tisch, jeweils mit Hausvorteil). Während einer Spiel-Hand gesperrt (`lockUI`).
- Hausvorteil: Schild oben links auf dem Filz (Tippen öffnet die Tischregeln), im Regel-Panel eine Skala und an jedem Regel-Knopf die Änderung des Hausvorteils, wenn nur diese Regel umgestellt wird (im Hintergrund nacheinander berechnet, `calcDeltas()`). Die Auszahlung steht auch auf dem Filz.
- Quote und Serie: Schild oben rechts auf dem Filz (Tippen öffnet die Statistik).
- Strategietabelle passt ohne Scrollen auf 375 px, Kopfzeile bleibt stehen; offene Fehler sind mit einem Punkt markiert (`markMiss`).
- Konto (Währung $, nur im Spiel): oben rechts im Kopf, Start 1.000 $, mit kurz eingeblendetem Gewinn/Verlust (statt „Konto“). Abrechnung: Gewinn 1:1, Blackjack nach `R.bj`, Push, Surrender −½, Dealer-Blackjack ohne Peek je nach OBO. Double und Split brauchen weiteres Geld; reicht das Konto nicht, „for less“ (so viel wie da ist). Einsatz größer als Konto → Einsatz = Konto. Konto unter 5 $ → Hände ohne Einsatz, Nachladen auf 1.000 $ über die Einsatzleiste oder unter Statistik.
- Statistik-Fenster mit Kontoverlauf (`bjhist`, bis 300 Stände, SVG-Linie, Start 1.000 $ gestrichelt).
- „Über die App · Datenschutz“ (Menü → Info): Spielgeld-Hinweis, Datenschutz (nur localStorage, Hosting über GitHub Pages), Schrift-Lizenz.
- Statistik (Quote, Serie, beste Serie, Züge bewertet, Ø Zeit im Quick Training `qn`/`qt`, offene Fehler), Regeln, Modus und Konto werden in `localStorage` gespeichert (`bjst`, `bjrules`, `bjmode`, `bjbank` = `{bal, bet}`, `bjhist`, `bjsound`, `bjintro`; Geld auf dem Tisch zählt beim Speichern zum Konto).

## Rechenmodell (`engine.js`)

- `makeCtx(visible, up)`: Schuh mit `R.decks` Decks, die drei sichtbaren Karten sind entfernt. Ziehwahrscheinlichkeiten bleiben danach fest (keine weitere Entnahme – Näherung).
- Dealer-Verteilung (17–21, Bust) bedingt auf "kein Dealer-Blackjack"; wo der Dealer nicht nachsieht (`peeks(up)`), wird das Blackjack-Risiko danach eingerechnet (Verlust des ganzen Einsatzes, bei Double/Split doppelt; mit OBO nur einfach).
- `R.peek`: `'all'` / `'ace'` / `'none'` (früher gespeichertes `true`/`false` wird beim Laden umgewandelt). Ungültige gespeicherte Werte fallen auf `DEF` zurück.
- `hitO` (Hit, danach optimal Hit/Stand), `standO`, `dblO`, `splitO(p, X, m, maxH)`: Split mit Resplit bis `maxH` Hände (`maxHands(p)`: Asse ohne `R.rsa` nur 2). Rechnet mit der erwarteten Zahl entstehender Hände (Näherung: wenn erlaubt, wird immer erneut gesplittet); gesplittete Asse ohne `R.hsa` genau eine Karte.
- `evaluate(h)` liefert pro Option `{w, p, l, ev}`.
- `buildStrat()`: Strategietabelle. Harte Summen = gewichteter Durchschnitt über alle Zwei-Karten-Kombinationen dieser Summe (total-dependent Basic Strategy); soft und Paare mit ihrer festen Kombination.
- `stratFor(h)`: Antwort laut Tabelle; harte 18–20 immer Stand.
- `makeShoe(visible)`: Schuh zum Ziehen ohne Zurücklegen. `handVal(cards)` → `[Summe, Asse als 11]`. `startHand(c1, c2, up)` → Hand-Objekt (`t` = hard/soft/pair/bj).
- `optionsAfter(cards, up, {dbl, hit, split})`: Stand/Hit/(Double)/(Split) für einen Folgezug, gerechnet mit einem Schuh ohne die Dealer-Karte (total-dependent wie Strategietabellen), ohne Peek inkl. Blackjack-Risiko.
- `houseEdge()`: Erwartungswert einer Runde mit der Strategietabelle über alle Startkarten × Dealer-Karten (`roundEV`, inkl. Spieler-Blackjack mit `R.bj` und Dealer-Blackjack); ca. 45 ms pro Regelsatz.
- Geprüft: Für 6 Decks S17 DAS sowie 6 Decks H17 DAS Late Surrender stimmt die berechnete Tabelle mit den bekannten Standardtabellen überein. Hausvorteil 6D S17 DAS Resplit bis 4 = 0,40 % (ohne Resplit 0,46 %); Regel-Effekte (6:5 +1,36 %, H17 +0,22 %, LS −0,09 %, kein DAS +0,12 %, ENHC +0,11 %, RSA −0,07 %, Ziehen nach Split-Assen −0,19 %, Decks) passen zu bekannten Werten.

## Noch nicht umgesetzt

- Card Counting (nur Platzhalter): durchgehender Schuh, Running/True Count, Abweichungen. Außerdem Early Surrender, Versicherung / Even Money, mehrere Plätze am Tisch.

## Hinweise für Änderungen

- Script-Fehler legen die ganze App lahm: nach Änderungen die Browser-Konsole prüfen.
- Auf 360–390 px Breite testen (Handy); die Leiste unten (Einsatz bzw. Aktionen / Weiter) ist fixiert. Split mit 3–4 Händen nutzt kleinere Karten (`data-hn`).
- Beim Testen im Vorschau-Browser kann der Service Worker alte Dateien liefern, wenn der Server aus ist; online lädt er immer frisch.
- Erklärtexte (`why()` in `texte.js`) hängen an der berechneten Antwort `h.ans`; Merksätze werden aus der Tabelle erzeugt (`rowRule()` in `engine.js`).
