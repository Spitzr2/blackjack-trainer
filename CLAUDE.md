# Blackjack Strategie-Trainer

Mobile-first Web-App zum Lernen und Üben der Blackjack Basic Strategy. UI-Sprache: Deutsch.

## Aufbau

- Alles steckt in einer einzigen Datei: `index.html` (HTML, CSS und JavaScript, keine Build-Tools, keine Abhängigkeiten außer der Google-Schriftart Rubik).
- Lokal testen: `index.html` im Browser öffnen oder `python3 -m http.server` im Ordner starten.

## Funktionen

- Trainer: zufällige Hand (hart, soft, Paar) gegen eine Dealer-Karte; Aktionen Hit, Stand, Double, Split, optional Aufgeben (Surrender).
- Übungsmodi: Alle Hände, Hart, Soft, Paare, Meine Fehler (falsch gespielte Hände kommen wieder).
- Nach jeder Antwort: Richtig/Falsch, Erklärung, Merksatz, Erwartungswert (EV) pro 100 € Einsatz sowie Gewinn-/Push-/Verlust-Wahrscheinlichkeit für jede Option – auf den Knöpfen und in einer Vergleichsliste.
- Einstellbare Tischregeln: Decks (1/2/4/6/8), S17/H17, Double (alle / 9–11 / 10–11), Double nach Split, Late Surrender, Dealer-Peek (USA) oder kein Peek (Europa).
- Strategietabelle wird aus den Regeln berechnet; Tippen auf ein Feld spielt genau diese Hand.
- Statistik (Quote, Serie, beste Serie) und Regeln werden in `localStorage` gespeichert (`bjst`, `bjrules`).

## Rechenmodell (im Script-Abschnitt "Rechenmodell")

- `makeCtx(visible, up)`: Schuh mit `R.decks` Decks, die drei sichtbaren Karten sind entfernt. Ziehwahrscheinlichkeiten bleiben danach fest (keine weitere Entnahme – Näherung).
- Dealer-Verteilung (17–21, Bust) bedingt auf "kein Dealer-Blackjack"; ohne Peek wird das Blackjack-Risiko danach eingerechnet (Verlust des ganzen Einsatzes, bei Double/Split doppelt).
- `hitO` (Hit, danach optimal Hit/Stand), `standO`, `dblO`, `splitO` (ohne Resplit, gesplittete Asse bekommen genau eine Karte).
- `evaluate(h)` liefert pro Option `{w, p, l, ev}`.
- `buildStrat()`: Strategietabelle. Harte Summen = gewichteter Durchschnitt über alle Zwei-Karten-Kombinationen dieser Summe (total-dependent Basic Strategy); soft und Paare mit ihrer festen Kombination.
- Geprüft: Für 6 Decks S17 DAS sowie 6 Decks H17 DAS Late Surrender stimmt die berechnete Tabelle mit den bekannten Standardtabellen überein.

## Noch nicht umgesetzt

- Blackjack-Auszahlung 3:2 / 6:5 (ändert keine Entscheidung im Trainer), Resplit, Ziehen nach Split-Assen.

## Hinweise für Änderungen

- Script-Fehler legen die ganze App lahm: nach Änderungen die Browser-Konsole prüfen.
- Auf 360–390 px Breite testen (Handy); die Aktionsleiste ist unten fixiert.
- Erklärtexte (`why()`) hängen an der berechneten Antwort `h.ans`; Merksätze werden aus der Tabelle erzeugt (`rowRule()`).
