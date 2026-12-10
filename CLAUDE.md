# Blackjack Strategie-Trainer

Mobile-first Web-App zum Lernen und Üben der Blackjack Basic Strategy. UI-Sprache: Deutsch.

## Aufbau

Keine Build-Tools, keine Abhängigkeiten außer der Google-Schriftart Rubik. Fünf Dateien:

- `index.html`: nur die Struktur (HTML), bindet `styles.css` und die drei Scripts ein.
- `styles.css`: alle Styles.
- `engine.js`: Hilfsfunktionen (`lbl`, `pc`, `eur1`, `N`), Tischregeln (`R`, `RULES`, `rulesSum`, `peeks`), Rechenmodell, Strategietabelle (`buildStrat`, `rowRule`), Hausvorteil (`houseEdge`), Schuh (`makeShoe`), Starthand (`startHand`) und Optionen für Folgezüge (`optionsAfter`). Kein DOM-Zugriff.
- `texte.js`: Erklärtexte (`why`), EV-Vergleichsliste (`evHTML`), `handName`.
- `ui.js`: Spielablauf (Phasen, Züge, Dealer, Abrechnung), Tisch zeichnen, Konto und Einsatz, Auswertung, Regel-Panel, Hausvorteil-Anzeige, Event-Handler; startet die App in der letzten Zeile.

Die Scripts sind normale (klassische) Scripts ohne Module, Ladereihenfolge engine → texte → ui. Ihre `const`/`let`/`function`-Namen auf oberster Ebene sind gemeinsam für alle drei Dateien sichtbar. Darum: keine doppelten Namen über Dateien hinweg, und Code, der beim Laden sofort läuft, darf nur auf Dinge aus derselben oder einer früheren Datei zugreifen (Funktionsaufrufe zur Laufzeit sind egal).

- Lokal testen: `index.html` direkt im Browser öffnen oder `python -m http.server` im Ordner starten. In der Claude-App die Vorschau "trainer" aus `.claude/launch.json` nutzen (Port 8765) – die Datei-Vorschau lädt die getrennten CSS/JS-Dateien nicht.

## Funktionen

- Spielablauf wie an einem echten Tisch (Variable `phase` in `ui.js`):
  1. `'bet'`: Einsatz mit Chips 5/25/100/500 setzen (×: löschen), Tischlimit 5–500 $. Der Einsatz bleibt von Hand zu Hand liegen; „Austeilen“ (oder Leertaste/Enter) startet die Runde und zieht ihn vom Konto ab. Während einer Hand lässt er sich nicht ändern.
  2. `'play'`: Du spielst alles selbst – Hit beliebig oft, Stand, Double, Split (jede Hand einzeln, aktive Hand golden umrandet; gesplittete Hände bekommen ihre zweite Karte, wenn sie dran sind; gesplittete Asse nur eine Karte), Aufgeben (nur als erster Zug). Bei 21 oder überkauft geht es automatisch weiter.
  3. `'dealer'`: Hole Card wird aufgedeckt, der Dealer zieht sichtbar Karte für Karte (Pausen über `wait()`, bei „Bewegung reduzieren“ kurz), dann Abrechnung und zurück zu `'bet'`. Die gespielte Hand bleibt bis zum nächsten Austeilen liegen.
- Jede Runde nutzt einen frisch gemischten Schuh (`makeShoe`, wie eine Mischmaschine).
- Übungsmodi: „Alle Hände“ = echtes Austeilen aus dem Schuh (inkl. Spieler-Blackjack, Dealer-Blackjack mit Peek, harte 18–20). Hart, Soft, Paare, Meine Fehler = gezielt erzeugte Starthände; dort zieht der Dealer mit Peek nie einen Blackjack (sonst gäbe es keine Entscheidung). Moduswechsel gilt ab der nächsten Hand. Tippen auf ein Feld der Strategietabelle teilt genau diese Hand aus (nur zwischen zwei Händen).
- Bewertung: Jeder Zug wird sofort bewertet (Hinweis unter der Hand, z. B. „✕ Hit – besser wäre Stand“) und zählt für Quote und Serie. Erster Zug: nach der Strategietabelle (`stratFor`); Folgezüge (nach Hit oder Split): beste Option aus `optionsAfter`. Nur falsche erste Züge kommen in „Meine Fehler“.
- Auswertung nach der Hand (Panel unter dem Tisch, „Auswertung ↓“ springt hin): Ergebnis pro Hand und Kontostand, Hinweis „Glück gehabt“ / „Pech“, Liste aller Züge mit Kosten falscher Züge, dazu für den ersten Zug Erklärung, Merksatz und EV-Vergleich aller Optionen (pro 100 $ Einsatz, mit Gewinn-/Push-/Verlust-Wahrscheinlichkeit). Das Panel hat denselben dunklen Stil wie die Tabs darunter.
- Einstellbare Tischregeln: Blackjack-Auszahlung (3:2 / 6:5 / 1:1), Decks (1/2/4/6/8), S17/H17, Double (alle / 9–11 / 10–11), Double nach Split, Late Surrender, Dealer-Peek (bei Ass und Zehn / nur bei Ass / nie) und – ohne Peek – ob bei Dealer-Blackjack alle Einsätze oder nur der Grundeinsatz (OBO) verloren gehen. Änderungen während einer Hand gelten für die restlichen Züge.
- Hausvorteil: Schild oben links auf dem Filz (Tippen öffnet die Tischregeln), im Regel-Panel eine Skala und an jedem Regel-Knopf die Änderung des Hausvorteils, wenn nur diese Regel umgestellt wird (im Hintergrund nacheinander berechnet, `calcDeltas()`). Die Auszahlung steht auch auf dem Filz.
- Quote und Serie: Schild oben rechts auf dem Filz (Tippen öffnet die Statistik).
- Konto (Währung $): oben rechts im Kopf, Start 1.000 $, mit kurz eingeblendetem Gewinn/Verlust. Abrechnung: Gewinn 1:1, Blackjack nach `R.bj`, Push, Surrender −½, Dealer-Blackjack ohne Peek je nach OBO. Double und Split brauchen weiteres Geld; reicht das Konto nicht, „for less“ (so viel wie da ist). Einsatz größer als Konto → Einsatz = Konto. Konto unter 5 $ → Hände ohne Einsatz, Nachladen auf 1.000 $ über die Einsatzleiste oder unter Statistik.
- Statistik (Quote, Serie, beste Serie, Züge bewertet), Regeln und Konto werden in `localStorage` gespeichert (`bjst`, `bjrules`, `bjbank` = `{bal, bet}`; Geld auf dem Tisch zählt beim Speichern zum Konto).

## Rechenmodell (`engine.js`)

- `makeCtx(visible, up)`: Schuh mit `R.decks` Decks, die drei sichtbaren Karten sind entfernt. Ziehwahrscheinlichkeiten bleiben danach fest (keine weitere Entnahme – Näherung).
- Dealer-Verteilung (17–21, Bust) bedingt auf "kein Dealer-Blackjack"; wo der Dealer nicht nachsieht (`peeks(up)`), wird das Blackjack-Risiko danach eingerechnet (Verlust des ganzen Einsatzes, bei Double/Split doppelt; mit OBO nur einfach).
- `R.peek`: `'all'` / `'ace'` / `'none'` (früher gespeichertes `true`/`false` wird beim Laden umgewandelt). Ungültige gespeicherte Werte fallen auf `DEF` zurück.
- `hitO` (Hit, danach optimal Hit/Stand), `standO`, `dblO`, `splitO` (ohne Resplit, gesplittete Asse bekommen genau eine Karte).
- `evaluate(h)` liefert pro Option `{w, p, l, ev}`.
- `buildStrat()`: Strategietabelle. Harte Summen = gewichteter Durchschnitt über alle Zwei-Karten-Kombinationen dieser Summe (total-dependent Basic Strategy); soft und Paare mit ihrer festen Kombination.
- `stratFor(h)`: Antwort laut Tabelle; harte 18–20 immer Stand.
- `makeShoe(visible)`: Schuh zum Ziehen ohne Zurücklegen. `handVal(cards)` → `[Summe, Asse als 11]`. `startHand(c1, c2, up)` → Hand-Objekt (`t` = hard/soft/pair/bj).
- `optionsAfter(cards, up, dbl)`: Stand/Hit/(Double) für einen Folgezug, gerechnet mit einem Schuh ohne die Dealer-Karte (total-dependent wie Strategietabellen), ohne Peek inkl. Blackjack-Risiko.
- `houseEdge()`: Erwartungswert einer Runde mit der Strategietabelle über alle Startkarten × Dealer-Karten (`roundEV`, inkl. Spieler-Blackjack mit `R.bj` und Dealer-Blackjack); ca. 45 ms pro Regelsatz.
- Geprüft: Für 6 Decks S17 DAS sowie 6 Decks H17 DAS Late Surrender stimmt die berechnete Tabelle mit den bekannten Standardtabellen überein. Hausvorteil 6D S17 DAS = 0,46 % (ohne Resplit, ca. 0,05 % über Tabellen mit Resplit); Regel-Effekte (6:5 +1,36 %, H17 +0,22 %, LS −0,09 %, kein DAS +0,12 %, ENHC +0,11 %, Decks) passen zu bekannten Werten.

## Noch nicht umgesetzt

- Resplit, Ziehen nach Split-Assen, Early Surrender, Versicherung / Even Money, mehrere Plätze am Tisch, durchgehender Schuh mit Kartenzählen.

## Hinweise für Änderungen

- Script-Fehler legen die ganze App lahm: nach Änderungen die Browser-Konsole prüfen.
- Auf 360–390 px Breite testen (Handy); die Leiste unten (Einsatz bzw. Aktionen) ist fixiert.
- Erklärtexte (`why()` in `texte.js`) hängen an der berechneten Antwort `h.ans`; Merksätze werden aus der Tabelle erzeugt (`rowRule()` in `engine.js`).
