# Produktbild — Blockarten, Datenformat, Regeln

> Gilt für `handlungsprodukt.beispielbild` (im Heft: Heft 12 S. 7, 8-Seiten-Heft S. 6) und
> `handlungsprodukt.loesungsbild` (Dokument «Lösungen», nur Lehrperson).
> Entscheid Pietro 02.12.2026: das Beispielbild wird grafischer — nicht als freies SVG je
> Einheit, sondern als **datengetriebene Blockarten**, die der Renderer selbst zeichnet.
> Code: `src/components/einheiten/docs/heft-v42/produkt-grafik.tsx` (HTML, SVG) und
> `src/lib/einheiten/docx-produkt-grafik-v42.ts` (Word, Tabellen). Typen: `ProduktBildBlock`
> in `src/lib/einheiten/types.ts`. Prüfung: `scripts/check-v42.mjs` (`ERR_V42_PRODUKTBILD`).

## 1. Welche Blockart zu welchem Produkt

Ein Blatt hat 2–3 Blöcke, jeder Block **genau eine** Art. Eine grafische Art steht über
die ganze Breite und füllt auf Heft-12-S. 7 den Rest der Seite; die Textblöcke stehen
nebeneinander darunter (oder darüber, wenn sie in den Daten zuerst kommen). Pro Blatt
**höchstens eine** grafische Art — zwei passen auf S. 7 nicht.

| Handlungsprodukt | Grafischer Block | Dazu (Textblock) |
|---|---|---|
| Landkarte, Mindmap, Akteur- oder Bedürfnislandkarte | `netz` | Liste «Am Rand» (Massstab, Entscheid) |
| Budget, Kostenvergleich, Lohnabrechnung | `balken` | Wechselrede (Gespräch) oder Liste (Anpassungen, Regeln) |
| Entscheid, Abwägung, Pro/Contra, Stellungnahme mit Gewichtung | `waage` | Fliesstext (Begründung) oder Liste |
| Plan, Lernplan, Vorgehen, Ablauf eines Verfahrens, Zeitstrahl | `ablauf` | Liste (Regeln, Zuständigkeiten) |
| Brief, Statement, Leserbrief, Kommentar | — (`text`) | Liste (Aufbau, Notizen) |
| Gespräch, Interview, Rollenspiel | — (`wechsel`) | Liste (Argumente) |
| Chat, Mail, Kanalwahl, digitale Nachricht | `kommunikation` | Liste (Vermerk, Empfängerkreis) |
| Plakat | `netz` (Gliederung um ein Zentrum) oder Liste | Liste |
| Tabelle mit mehreren Werten je Zeile (keine Beträge) | — (`kopf`/`zeilen`) | Liste |

Faustregel: Ist die **Form** des Produkts selbst eine Anordnung (Karte, Rechnung, Waage,
Reihenfolge), zeigt die grafische Art diese Form. Ist das Produkt ein Text, bleibt es Text.

## 2. Datenformat

Alle Felder sind optional und rein additiv; `marke` ist immer ein `key` aus `legende`
(1. gefüllter, 2. leerer, 3. halb gefüllter Kreis).

### Landkarte — `netz`

```json
{ "titel": "Meine Bedürfnis-Landkarte",
  "netz": {
    "zentrum": "Kaufe ich die Spielkonsole?",
    "gruppen": [ { "key": "existenz", "text": "Existenzbedürfnisse" }, { "key": "wahl", "text": "Wahlbedürfnisse" } ],
    "knoten": [
      { "gruppe": "existenz", "marke": "echt", "text": "Regenjacke", "kante": "Kleidung" },
      { "gruppe": "wahl", "marke": "geweckt", "text": "Spielkonsole — Kollegen spielen online", "kante": "Unterhaltung" }
    ] } }
```

- `zentrum` ≤ 40 Zeichen; 3–10 `knoten`, Text ≤ 60, `kante` (Beschriftung der Linie zum Zentrum) ≤ 32.
- `gruppen` höchstens zwei: die erste links, die zweite rechts. Ohne Gruppen wechseln die Knoten die Seite.
- Je Seite höchstens 5–6 Knoten, sonst wird die Schrift kleiner.

### Balken — `balken`

```json
{ "titel": "Monatsbudget vorher und nachher",
  "balken": {
    "einheit": "CHF pro Monat",
    "gruppen": [ { "key": "ein", "text": "Einnahmen" }, { "key": "fix", "text": "Fixe Ausgaben" } ],
    "posten": [
      { "gruppe": "ein", "text": "Nettolohn", "betrag": 950 },
      { "gruppe": "fix", "text": "Ausgang", "betrag": -140, "vorher": -190, "marke": "knapp" }
    ],
    "saldo": "Saldo" } }
```

- `betrag` ist eine **Zahl**: Einnahmen positiv, Ausgaben negativ. Der **Saldo wird gerechnet**
  (Summe), nie eingetragen — so stimmt er immer. Negative Werte stehen links der Nulllinie.
- `vorher` (optional) erscheint gestrichelt hinter dem Balken; hat ein Posten `vorher`,
  zeigt auch der Saldo den Vorher-Wert.
- 2–12 Posten, Text ≤ 30. Einnahmen grau gefüllt, Ausgaben nur Kontur, Saldo schwarz.
- Mit `vorher` stehen zwei Balken übereinander: oben gestrichelt «vorher», unten «nachher».
- `ansicht: "gruppen"`: je Gruppe ein Balken mit der Summe (vorher/nachher), grössere Schrift.
  `gruppen[].ausblenden: true` blendet eine Gruppe aus (z. B. den Lohn, der sonst die Skala
  dominiert) — im Saldo zählt sie trotzdem. Einzelne markierte Posten dann als Liste daneben.

### Waage — `waage`

```json
{ "titel": "Abwägung",
  "waage": {
    "links":  { "titel": "Dafür",   "punkte": [ { "text": "…", "gewicht": 3 }, { "text": "…", "gewicht": 1 } ] },
    "rechts": { "titel": "Dagegen", "punkte": [ { "text": "…", "gewicht": 2, "marke": "<key>" } ] },
    "entscheid": "…" } }
```

- 1–4 Punkte je Seite, Text ≤ 70, `gewicht` 1–3 (fehlt = 1), `entscheid` ≤ 160.
- Die schwerere Seite (Summe der Gewichte) sinkt; Gewicht als ●●○.

### Ablauf — `ablauf`

```json
{ "titel": "Mein Lernplan", "ablauf": [ { "zeit": "Mo", "text": "…" }, { "zeit": "Mi", "text": "…", "marke": "<key>" } ] }
```

- 2–6 Schritte, Text ≤ 70, `zeit` ≤ 14. Ohne `marke` trägt der Kreis die Nummer.

### Digitale Kommunikation — `kommunikation`

Varianten: `chat` (1–2 Räume nebeneinander, Kopf «# Raum · Mitgliederzahl», Sprechblasen; eigene
rechts und leicht grau, andere links), `mail` (Kopf An/Cc/Betreff, darunter der Text), `forum`
(ein Raum: erster Beitrag, Antworten eingerückt). Gold: 1.1.1_konflikt_kommunizieren Heft B.

```json
{ "titel": "Erst Kanal, dann Zweierbereich",
  "kommunikation": { "variante": "chat", "raeume": [
    { "name": "Gruppenkanal", "mitglieder": 7, "nachrichten": [ { "wer": "Betroffen", "text": "Stand: Ich stehe auf Blatt 2 der Liste.", "seite": "rechts" } ] },
    { "name": "Zweierbereich", "mitglieder": 2, "nachrichten": [
      { "wer": "Betroffen", "text": "Hast du Blatt 2 gesehen?", "seite": "rechts" },
      { "wer": "Rückfrage", "text": "Nein, nur Blatt 1.", "seite": "links" } ] } ] } }
```

```json
{ "titel": "Die Mail", "kommunikation": { "variante": "mail",
  "mail": { "an": "Leitung Verein", "cc": "Trainer", "betreff": "Turnierliste: mein Eintrag", "text": ["Guten Tag …", "Freundliche Grüsse"] } } }
```

- `chat`: 1–2 Räume, `forum`: genau 1; Raumname ≤ 28, `mitglieder` ganze Zahl ≥ 2 (optional);
  je Raum 1–6 Nachrichten (forum 1–5), höchstens 8 im Block; `wer` ≤ 12, `text` ≤ 100.
  `seite` fehlt → «Ich…» rechts, alle anderen links.
- `mail`: `an`, `betreff` Pflicht (≤ 60 / ≤ 70), `cc` optional, `text` 1–4 Absätze, zusammen ≤ 420.
- Word: Tabellen (Raum = umrandete Spalte, Nachricht = umrandeter Absatz mit Einzug).

## 3. Regeln

1. **Anderer Fall.** Das Beispielbild zeigt einen neutralen Fall, der weder im Heft noch im
   Auftrag noch im KN vorkommt (wie bisher, Datenvertrag 2.7).
2. **Ausschnitt statt Miniatur** (Pietro 02.12.2026). Ein Beispielbild ist nur ein Beispiel: es
   darf auch nur einen **Teil** des Handlungsprodukts exemplarisch zeigen. Lieber ein lesbarer
   Ausschnitt (z. B. nur die Ausgaben-Gruppen und den Saldo, `balken.ansicht: "gruppen"`) als das
   ganze Produkt in kleiner Schrift. Beispiel Tabellenprotokoll (2.1.1 B): 2 der 5 Zeilen mit
   den Spalten Inhalt/Woher/Fakt-Meinung/Warum? plus die Reflexion; Blocktitel höchstens 32 Zeichen.
3. **Form statt Lösung.** Es zeigt, wie das Produkt aussieht (Aufbau, Markierungen, Saldo,
   Entscheid), nicht die Antworten des Hefts.
4. **Kontur statt Farbe.** Die Hefte werden schwarz-weiss kopiert: Unterschiede über gefüllt,
   leer, halb, gestrichelt, grau. Akzentfarbe nur in Blocktiteln, wie bisher.
5. **Platz S. 7.** Heft 12: der Kasten «So kann Ihr Produkt aussehen» beginnt direkt unter «Woran sehe ich das…» und reicht bis zum Seitenfuss (HTML: flex-grow; Word: Mindesthöhe der Bildzeile, geschätzt in `seite8`, docx-heft-12.ts). Ohne Grafik steht das Blatt in Grösse `gross` (HTML 12–14 pt). die Grafik wächst in den Rest der Seite und skaliert hinein, nie
   darüber hinaus (`.a4-page` schneidet ab). Mit `node scripts/messen-v42.mjs` prüfen, in
   Word die Seitenzahl (12). Mehr Knoten oder Posten machen die Schrift kleiner — lieber
   weniger.
6. **Beispiel- und Lösungsbild** haben denselben Aufbau (gleiche Blocktitel, Legende, je Block
   dieselbe Art). Wer das Beispielbild grafisch macht, stellt das Lösungsbild mit um — oder
   lässt beide bei den Textarten.
7. Auf Folien (Deck) erscheinen die grafischen Arten als Liste.
