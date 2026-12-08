# Blackjack Strategie-Trainer

Mobile-first Web-App zum Lernen und Üben der Blackjack Basic Strategy. UI-Sprache: Deutsch.

## Aufbau

Keine Build-Tools, keine Abhängigkeiten außer der Google-Schriftart Rubik. Fünf Dateien:

- `index.html`: nur die Struktur (HTML), bindet `styles.css` und die drei Scripts ein.
- `styles.css`: alle Styles.
- `engine.js`: Hilfsfunktionen (`lbl`, `pc`, `eur1`, `N`), Tischregeln (`R`, `RULES`, `rulesSum`, `peeks`), Rechenmodell, Strategietabelle (`buildStrat`, `rowRule`), Hausvorteil (`houseEdge`) und Ausspielen einer Hand (`playOut`). Kein DOM-Zugriff.
- `texte.js`: Erklärtexte (`why`), EV-Vergleichsliste (`evHTML`), `handName`.
- `ui.js`: Spiel, Anzeige, Konto und Einsatz, Regel-Panel, Hausvorteil-Anzeige, Event-Handler; startet die App in der letzten Zeile.

Die Scripts sind normale (klassische) Scripts ohne Module, Ladereihenfolge engine → texte → ui. Ihre `const`/`let`/`function`-Namen auf oberster Ebene sind gemeinsam für alle drei Dateien sichtbar. Darum: keine doppelten Namen über Dateien hinweg, und Code, der beim Laden sofort läuft, darf nur auf Dinge aus derselben oder einer früheren Datei zugreifen (Funktionsaufrufe zur Laufzeit sind egal).

- Lokal testen: `index.html` direkt im Browser öffnen oder `python -m http.server` im Ordner starten. In der Claude-App die Vorschau "trainer" aus `.claude/launch.json` nutzen (Port 8765) – die Datei-Vorschau lädt die getrennten CSS/JS-Dateien nicht.

## Funktionen

- Trainer: zufällige Hand (hart, soft, Paar) gegen eine Dealer-Karte; Aktionen Hit, Stand, Double, Split, optional Aufgeben (Surrender).
- Übungsmodi: Alle Hände, Hart, Soft, Paare, Meine Fehler (falsch gespielte Hände kommen wieder).
- Nach jeder Antwort: Richtig/Falsch, Erklärung, Merksatz, Erwartungswert (EV) pro 100 $ Einsatz sowie Gewinn-/Push-/Verlust-Wahrscheinlichkeit für jede Option – auf den Knöpfen und in einer Vergleichsliste.
- Einstellbare Tischregeln: Blackjack-Auszahlung (3:2 / 6:5 / 1:1), Decks (1/2/4/6/8), S17/H17, Double (alle / 9–11 / 10–11), Double nach Split, Late Surrender, Dealer-Peek (bei Ass und Zehn / nur bei Ass / nie) und – ohne Peek – ob bei Dealer-Blackjack alle Einsätze oder nur der Grundeinsatz (OBO) verloren gehen.
- Hausvorteil: Schild oben links auf dem Filz (Tippen öffnet die Tischregeln), im Regel-Panel eine Skala und an jedem Regel-Knopf die Änderung des Hausvorteils, wenn nur diese Regel umgestellt wird (im Hintergrund nacheinander berechnet, `calcDeltas()`). Die Auszahlung steht auch auf dem Filz.
- Strategietabelle wird aus den Regeln berechnet; Tippen auf ein Feld spielt genau diese Hand.
- Einsätze und Konto (Währung $): Start 1.000 $, Tischlimit 5–500 $. Der Einsatz gilt für jede weitere Hand, bis man ihn über den Einsatz-Knopf in der Aktionsleiste ändert (Auswahl mit Chips 5/25/100/500, Löschen, Min, Max, Fertig; Escape oder erneutes Tippen bricht ab). Kontostand steht immer sichtbar in der Aktionsleiste, mit kurz eingeblendetem Gewinn/Verlust.
- Nach jeder Antwort wird die Hand mit der gewählten Aktion wirklich ausgespielt (`playOut`): Hole Card, gezogene Karten und Dealer-Karten erscheinen auf dem Tisch, das Ergebnis pro Hand darunter und oben im Feedback (inkl. Hinweis „Glück gehabt“ / „Pech“, wenn Ergebnis und richtiger Zug auseinanderfallen). Abrechnung in `settle()`: Double/zweite Split-Hand nur so weit das Konto reicht ("for less"); Surrender −½ Einsatz; Dealer-Blackjack ohne Peek je nach OBO.
- Einsatz größer als Konto → Einsatz = Konto. Konto unter 5 $ → Hände laufen ohne Einsatz, Nachladen auf 1.000 $ in der Einsatz-Auswahl oder unter Statistik.
- Spieler-Blackjack kommt im Trainer nicht vor (keine Hand A+10), die Auszahlungsregel wirkt daher nur auf den Hausvorteil.
- Statistik (Quote, Serie, beste Serie), Regeln und Konto werden in `localStorage` gespeichert (`bjst`, `bjrules`, `bjbank` = `{bal, bet}`).

## Rechenmodell (`engine.js`)

- `makeCtx(visible, up)`: Schuh mit `R.decks` Decks, die drei sichtbaren Karten sind entfernt. Ziehwahrscheinlichkeiten bleiben danach fest (keine weitere Entnahme – Näherung).
- Dealer-Verteilung (17–21, Bust) bedingt auf "kein Dealer-Blackjack"; wo der Dealer nicht nachsieht (`peeks(up)`), wird das Blackjack-Risiko danach eingerechnet (Verlust des ganzen Einsatzes, bei Double/Split doppelt; mit OBO nur einfach).
- `R.peek`: `'all'` / `'ace'` / `'none'` (früher gespeichertes `true`/`false` wird beim Laden umgewandelt). Ungültige gespeicherte Werte fallen auf `DEF` zurück.
- `hitO` (Hit, danach optimal Hit/Stand), `standO`, `dblO`, `splitO` (ohne Resplit, gesplittete Asse bekommen genau eine Karte).
- `evaluate(h)` liefert pro Option `{w, p, l, ev}`.
- `buildStrat()`: Strategietabelle. Harte Summen = gewichteter Durchschnitt über alle Zwei-Karten-Kombinationen dieser Summe (total-dependent Basic Strategy); soft und Paare mit ihrer festen Kombination.
- `playOut(h, a)`: spielt die Hand mit Zufallskarten aus einem echten Schuh (ohne Zurücklegen) zu Ende; danach optimal laut Modell (Hit/Stand wie `hitO`, nach Split auch Double wie `splitO`), Dealer nach S17/H17. Mit Peek wird die Hole Card so gezogen, dass kein Dealer-Blackjack entsteht. Liefert `{dc, dt, dbj, hands:[{cs, stake, res, tot}]}`, `res` ∈ win/push/lose/bust/sur/dbj. Per Simulation geprüft: Mittelwerte passen zu `evaluate()` (Abweichungen ≤ ca. 1,5 $ pro 100 $ bei Split ohne Peek – Folge der Näherung im Modell).
- `houseEdge()`: Erwartungswert einer Runde mit der Strategietabelle über alle Startkarten × Dealer-Karten (`roundEV`, inkl. Spieler-Blackjack mit `R.bj` und Dealer-Blackjack); ca. 45 ms pro Regelsatz.
- Geprüft: Für 6 Decks S17 DAS sowie 6 Decks H17 DAS Late Surrender stimmt die berechnete Tabelle mit den bekannten Standardtabellen überein. Hausvorteil 6D S17 DAS = 0,46 % (ohne Resplit, ca. 0,05 % über Tabellen mit Resplit); Regel-Effekte (6:5 +1,36 %, H17 +0,22 %, LS −0,09 %, kein DAS +0,12 %, ENHC +0,11 %, Decks) passen zu bekannten Werten.

## Noch nicht umgesetzt

- Resplit, Ziehen nach Split-Assen, Early Surrender, Versicherung / Even Money.

## Hinweise für Änderungen

- Script-Fehler legen die ganze App lahm: nach Änderungen die Browser-Konsole prüfen.
- Auf 360–390 px Breite testen (Handy); die Aktionsleiste ist unten fixiert.
- Erklärtexte (`why()` in `texte.js`) hängen an der berechneten Antwort `h.ans`; Merksätze werden aus der Tabelle erzeugt (`rowRule()` in `engine.js`).
