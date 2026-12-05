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
- Lückensätze = Sätze aus den geladenen Heften A/B (`loadEinheit(slug, { spur })`, alle Strings ausser dem Glossar), in denen der Begriff als ganzes Wort vorkommt. Gefiltert: 40–200 Zeichen, ganzer Satz, keine Fragen, keine Klammern/Links/Verweise (LF, KN, Kap., Abs., Bild n), kein zweiter Glossarbegriff im Satz (sonst mehrdeutig). Höchstens 4 Sätze pro Begriff.
- Weniger als 4 Begriffe → 404.

## Spielmodi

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
