# Wörterspiel (Exit-Ticket) — `/m/<ordner>/woerter`

Entscheid Pietro 05.12.2026. Lernkarten zu den Begriffen einer Einheit, leicht gamifiziert, als Exit-Ticket am Ende der Einheit. Smartphone zuerst, läuft auch am Laptop.

## Zugang und Datenschutz

- Öffentlich wie die QR-Seite `/m/<ordner>`: kein Login, **kein Status-Check** (auch Entwurf/archiviert läuft, gedruckte Hefte müssen funktionieren).
- Nichts wird an den Server geschickt ausser dem normalen Seitenaufruf-Beacon aus `Base.astro` (`classifyPath`: Bereich `einheiten`, `ref` = Ordner).
- Einzige Speicherung: Bestwert der Zeitrunde in `localStorage` (`hko-woerter-best:<ordner>`), in try/catch.
- Das Exit-Ticket trägt keinen Namen und wird nicht hochgeladen; die Lernenden zeigen es der Lehrperson am Bildschirm.

## Datenquelle

`src/lib/woerter-spiel.ts` → `woerterSpielDaten(slug)`:

- Begriffe = `set.glossar` (`begriff`, `definition`). Einträge ohne `spur` sind Kern, Einträge mit `spur` gelten nur in dieser Spur. Die Spurwahl (ohne/mit Medien) erscheint nur, wenn das Glossar Spur-Einträge hat.
- Lückensätze: hat ein Glossareintrag `beispielsatz` (optional, in `set.json › glossar[]`) und kommt der Begriff darin als ganzes Wort vor, gilt **nur dieser Satz** (Vorrang). Sonst Sätze aus den geladenen Heften A/B (`loadEinheit(slug, { spur })`, alle Strings ausser dem Glossar), in denen der Begriff als ganzes Wort vorkommt. Gefiltert: 40–200 Zeichen, ganzer Satz, keine Fragen, keine Klammern/Links/Verweise (LF, KN, Kap., Abs., Bild n), kein zweiter Glossarbegriff im Satz (sonst mehrdeutig). Seit 05.12.2026 zusätzlich ausgeschlossen: Teilbäume `stimmen`, `fragen_stimmen`, `aussagen` und jedes Objekt mit `stimmt: false` (dort stehen absichtlich Fehlvorstellungen), verneinte Begriffe («keinen Anspruch auf Umtausch», «statt einer Rückfrage», «Deutung ist nicht …», bis fünf Wörter Abstand), direkte Rede («…»), Etiketten am Satzanfang («Ratgeber: …») und Verweise auf Teilaufgaben («a)»). Höchstens 4 Sätze pro Begriff. Gepflegte Beispielsätze: `1.1.1_konflikt_kommunizieren` (8).
- Weniger als 4 Begriffe → 404.

## Spielmodi

0. **Millionenfrage** (Hauptmodus, 05.12.2026) — 12 Fragen mit steigender Stufe, Punkteleiter 100 … 1 Million sichtbar (mobil 6 × 2 Kacheln, ab 640 px eine Reihe), Sicherheitsstufen nach Frage 4 (500) und 8 (8 000). Je Frage 4 Antworten (A–D), Fragearten nach festem Plan gemischt: Erklärung → Wort, Wort → Erklärung, Lückensatz (fällt auf Wort → Erklärung zurück, wenn kein Begriff mit Satz übrig ist). Jeder Begriff höchstens einmal, solange der Pool reicht. Ablenker aus derselben Spur und mit ähnlicher Länge des angezeigten Felds (`ablenker()`). Zwei Joker 50:50 je Spiel, verbraucht = durchgestrichen und gestrichelt. Falsche Antwort → Spielende mit «Gesichert: …», Erklärung der richtigen Antwort, dann «Zur Auswertung» → Endkarte. Kein Bestwert.
1. **Zuordnen** — Definition lesen, aus 4 Begriffen wählen (bis 12 Fragen). Falsch → richtiger Begriff mit Definition.
2. **Lücke** — Heftsatz mit Lücke. Haben weniger als 4 Begriffe einen Satz, gilt die Ersatzform «_____ heisst: <Definition>».
3. **Runde gegen die Zeit** — 60 s, beide Fragearten gemischt, 10 Punkte + Serienbonus (bis +10), automatisch weiter. Bestwert lokal.

Ende (auch über «Beenden»): Karte «Das kann ich jetzt» mit Trefferquote gesamt und je Begriff, Liste «Noch üben» mit Definition.

Bedienung: nur Tippen/Tastatur (kein Drag-and-Drop), Tippflächen ≥ 48 px, Fokus springt auf die erste Option bzw. «Weiter», Rückmeldung in `aria-live`. BBW-Grün als Akzent, Themafarbe nur als Oberkante (`data-thema` + `.thema-top`).

## Erweitern

- Neuer Modus: in `baueFragen()` (Inline-Script der Seite) eine Fragefunktion nach dem Muster `frageZuordnen`/`frageLuecke` ergänzen (Rückgabe `{ b, art, titel, text, optionen }`) und eine Modus-Karte im Startbereich anlegen.
- Bessere Lückensätze: Filter in `saetzeFuer()`. Später denkbar: ein eigenes Feld `glossar[].beispielsatz` in `set.json`, das Vorrang vor der Suche im Heft hat.
- Styles sind `is:global` mit Präfix `ws-`, weil die Optionen per Script entstehen (scoped Styles würden sie nicht treffen).

## Dateien

- `src/pages/m/[setKey]/woerter.astro` — Seite + Spiellogik (Vanilla-JS, `is:inline`)
- `src/lib/woerter-spiel.ts` — Datenaufbereitung
- `src/lib/tracking.ts` — `classifyPath` kennt `/m/<ordner>/woerter`
