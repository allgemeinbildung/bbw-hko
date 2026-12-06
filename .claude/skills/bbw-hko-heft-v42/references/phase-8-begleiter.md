# Phase 8 — Begleiter (`begleiter.md`)

**EBA_2J:** Zuerst [eba-profil.md](eba-profil.md) lesen; dessen Abweichungen ersetzen die entsprechenden EFZ-Regeln dieser Reference.


Ergebnis: `src/data/einheiten/<ordner>/begleiter.md`. Skelett:
`assets/begleiter-template.md`. Voraussetzung: `prinzip.json`, `kn.json`,
beide Hefte und `set.json` sind fertig und `check-v42` ist für sie ruhig — der
Begleiter zitiert sie über Marker und wird darum **zuletzt** geschrieben.

**Fest** (aus der Gold-Datei `1.3.1_konsum_verantworten_v42/begleiter.md`):
Kapitelfolge §0–§7, Überschriften, Marker-Mechanik, Callout-Typen, Du-Form.
**Hergeleitet je Einheit:** jeder Satz Prosa. Das Skelett enthält darum keinen
Satz der Gold-Einheit, nur Überschriften, Marker und Platzhalter `{{…}}`.

## 1. Frontmatter

Der Parser (`parseFrontmatter` in `src/lib/einheiten/begleiter-builder.ts`)
liest nur einzeilige `schluessel: wert`-Paare; Listenzeilen übergeht er. Ein
HTML-Kommentar im Frontmatter bricht ihn — **keine Marker im Frontmatter**.

| Schlüssel | Herkunft | Gedruckt |
|---|---|---|
| `titel` | `Begleit-Dokument — <set.einheit_titel> (<X.Y>)` | Titel, Fusszeile, Seitentitel |
| `untertitel` | eine Zeile: Hefte, Spuren dieser Einheit, Auftrag, KN | unter dem Titel |
| `kompetenz` | `<X.Y> — <kn.kern_kompetenzversprechen>`, zeichengenau; gewollte Kopie | Kopfzeile «KOMPETENZ …» |
| `autor` | fest: `Kernteam 1 — BBW Winterthur` | Metazeile |
| `stand` | Datum des Schreibens, `JJJJ-MM-TT` | Metazeile |
| `version` | `= set.version` | Metazeile |
| `lehrgang` | Anzeigeform `EFZ 3J` / `EFZ 4J` (in den JSON: `EFZ_3J`) | nein |
| `thema` | `T<n> — <Titel des Themas>` aus dem nRLP-Datensatz des Lehrgangs | Metazeile |
| `lebensbezug` | `X.Y` = `nrlp.lebensbezug` der Hefte | nein |
| `quellen_json` | Liste: `set.json`, `prinzip.json`, `herausforderung_A.json`, `herausforderung_B.json`, `kn.json`; mit Medien-Spur zusätzlich eine Zeile mit dem Muster der Karten und ihrer Anzahl | nein |

## 2. Gliederung

Keine H1. Nach dem Frontmatter steht ein Blockzitat als Präambel (4–7 Zeilen).
Danach acht Kapitel in dieser Reihenfolge. Jede H2 erzeugt im Word-Export einen
Seitenumbruch und einen Eintrag im Inhaltsverzeichnis (`buildDocument`) —
darum **keine Marker in H2** und keine zusätzlichen H2.

| Kapitel | Zweck | Hergeleitet | Marker (Pflicht) | Zeilen |
|---|---|---|---|---|
| `## 0. Die Einheit in einem Blick` | Überblick, Bewertung, Abdeckung | Tätigkeiten je Baustein, Begründung der Kriterien-Verteilung, Abdeckungsabsatz | `kn.kern_kompetenzversprechen`, `prinzip.dekontextualisierungs_anker.anker_statement`, `prinzip.mindmap_zentrum_kurz`, Titel von A, B, Auftrag, Kompetenz- und Lebensbezugstext, Abdeckungstabelle (§2.1), `prinzip.kn_kriterien_verteilung.*`, `hf_X.feedback_kriterien[n].*`, drei `…mehrdeutigkeit.trade_off` | 70–90 |
| `## 1. Zeitplan: ein Vorschlag für zwölf bis vierzehn Lektionen` (Heft 12; Bestand: zwölf) | Zeit als Vorschlag | Unterlagen-Spalte, Tabelle «Mit vier Lektionen je Heft», Puffer, Engpässe | `set.wochenplan[n].woche/.lektionen/.inhalt`, `hf_X.wochen_plan[n].text` | 45–60 |
| `## 2. Zwei Spuren: ohne Medien und mit Medien` | Spuren erklären, Wahl, Vorbereitung | alles ausser der Tabelle «gleich / abweichend» | keine | 50–65 |
| `## 3. Herausforderung A — <Label>` | Heft A führen | Hinweise je Seite, Coaching, Stolpersteine, Tafelbild-Prosa | Steckbrief, Situation, Leitfrage, Zahlen, Produkt, Schritte, Abgaben, `mehrdeutigkeit.hint`, Begriffsnetz, `scaffold_100`, vier Checklisten | 140–180 |
| `## 4. Herausforderung B — <Label>` | Heft B führen | wie §3 | wie §3 mit `hf_B` | 140–180 |
| `## 5. Quellen-Stand` | Prüfstand der Quellen | Zugeständnisse je Quelle | `quellen\|quellenstand` | 20–35 |
| `## 6. Gemeinsamer Auftrag «<Titel>»` | Auftrag führen und abgrenzen | Ablauf, Produkt-Abschnitt, Rückmeldung, Abgrenzung | `set.gemeinsamer_auftrag.*` (Skelett) | 90–110 |
| `## 7. Der Kompetenznachweis (KN)` | KN durchführen und bewerten | Methodenwahl, Erwartungshorizonte, Bewertungshinweise | `kn.hybrid_situation.*`, `kn.kn_typen[n].*`, `kn.rubrik_shared.kriterien[n].*` | 90–110 |

H3 in fester Folge (das Skelett führt alle 27):
§0 `Bewertung: Note nur im KN` · §1 `Lektion für Lektion (Vorschlag)`,
`Seitenplan eines Hefts (<Minuten> Minuten, beide Spuren)` (Heft 12: `95–175 Minuten, Richtwert 135`, elf Zeilen nach Fassung 5, Zeit als Block-Spannen mit Richtwert, nicht je Seite — §2.0) · §2 `Was gleich ist, was
abweicht`, `Die Spuren in dieser Einheit`, `Spur ohne Medien`, `Spur mit
Medien`, `Welche Spur wann`, `Vorbereitung der Spur mit Medien` · §3 und §4 je
`Produkt: <Marker>`, `Hinweise zu jeder Seite`, `Typische Stolpersteine`,
`Tafelbild — Begriffsnetz Heft A|B`, `Wann ist das Heft fertig? (Selbstcheck —
formativ, nicht benotet)` · §6 `Funktion`, `Die Situation`, `Ablauf über drei
Lektionen (Vorschlag)`, **ein Abschnitt zum Produkt** (Überschrift hergeleitet,
§7.3), `Kriterien und Indikatoren`, `Erwartungshorizont`, `Rückmeldung vor dem
KN`, `Abgrenzung zum KN` · §7 keine H3.

**Zwei Überschriften sind Code-Anker** (`insertionPoint` in
`src/lib/einheiten/begleiter-loesungen.ts`):

- `## <Zahl>. Herausforderung A — …` und `## <Zahl>. Herausforderung B — …`
  müssen auf `^##\s+(?:Sektion\s+)?\d+\s*[.—:–-]?\s*Herausforderung\s+A\b` (bzw.
  `B`) passen. Passt die Zeile nicht, landen die Lösungen dieses Hefts in einem
  angehängten Kapitel `## Lösungen der Leitfragen` am Dokumentende.
- `### Tafelbild …` (`^###\s+Tafelbild\b`) innerhalb des Kapitels: Davor wird
  der Lösungsblock eingefügt. Fehlt die Überschrift, hängt er am Kapitelende.

Fest sind auch die Zeiten des Seitenplans; die Spalten «Lernende tun» und
«Spur-abhängig» werden je Einheit formuliert.

**§2.0 Zeit im Heft 12 — Blöcke statt Seitenminuten (Entscheid Pietro, 02.12.2026, Spannen und Richtwert neu 04.12.2026).**
Keine Minuten je Einzelseite. Der Seitenplan nennt sechs Blöcke mit Spanne und
Richtwert, weil nicht alle Klassen gleich schnell arbeiten:

| Block | Seiten | Spanne | Richtwert |
|---|---|---|---|
| Einstieg | S. 1 | 5–15 | 10 |
| LF1, LF2 | S. 2–3 | 15–25 | 20 |
| Quelle (LF3) | S. 4–5 | 20–30 | 25 |
| LF4 | S. 6 | 10–20 | 15 |
| Produkt (Auftrag, Arbeitsfläche, Prüfen) | S. 7–9 | 30–60 | 45 |
| Abschluss (Begriffsnetz, Rückblick) | S. 10–11 | 15–25 | 20 |
| **Total** | | **95–175** | **135** |

Der Richtwert füllt drei Lektionen (= `set.wochenplan`, Zeitplan §1); die
Spanne reicht von einer schnellen Klasse (gut zwei Lektionen) bis zu vier
Lektionen. Wo gekürzt wird, entscheidet die Lehrperson; der Abschluss ist
Puffer und wird zuerst gekürzt — der Begleiter sagt das ausdrücklich. Die
«Hinweise zu jeder Seite» nennen Spanne und Richtwert des Blocks statt Minuten.
Der Zeitplan in §1 zeigt drei Lektionen je Heft und eine Tabelle «Mit vier
Lektionen je Heft». Bestand (8-Seiten-Heft, EBA): Seitenminuten
wie bisher (Leitfaden §3, Summe 135).

### 2.1 Abdeckungstabelle in §0 — Modi, SK, Produkte sichtbar machen

Die Gold-Gliederung hat dafür die Stelle (§0, Blöcke mit fetter Zeile statt
Überschrift) — es entsteht **kein** neues Kapitel. Nach den Kompetenzen steht:

`**Sprachmodi, Schlüsselkompetenzen und Produkte — was wo geübt wird**`

| Zeile | Sprachmodi | SK | Produkt |
|---|---|---|---|
| Heft A / B | `prinzip.modi_pro_heft.A[n]` / `.B[n]` | `prinzip.sk_pro_situation.A[n]` / `.B[n]` | `hf_X.handlungsprodukt.titel` |
| Auftrag | `prinzip.modi_auftrag[n]` | von Hand: SK aus A und B, die er wieder aufnimmt | von Hand: die zwei Produkte mit Modus |
| KN | `prinzip.modi_kn[n]` | `prinzip.sk_schnittmenge_kn.primary[n]` | von Hand: die drei Formen |

SK-Zahlen stehen als `SK<!--hko:…sk…[0]-->5<!--/hko-->` (Zahlwerte löst der
Formatierer als Text auf). Darunter ein Absatz von 2–4 Sätzen: welcher KN-Modus
wo vorbereitet wird, welche Lücke das Prinzip-Dokument ausweist, welche SK des
Themas die Einheit nicht berührt. Dieselben Grössen stehen je Heft nochmals im
Steckbrief von §3/§4 (`hf_X.nrlp.sprachmodi[n]`, `.sk[n]`,
`.gesellschaft[n].aspekt/.iteration`) und für den Auftrag in §6 `Funktion`.

## 3. Marker-Mechanik

`<!--hko:PFAD-->Rückfalltext<!--/hko-->`, mit Formatierer `<!--hko:PFAD|FORMAT-->`.
`withFeldern` (`src/lib/einheiten/begleiter-felder.ts`) ersetzt beim Laden den
Rückfalltext durch den aktuellen Wert; die Marker bleiben stehen.

| Format | Wert im JSON | Ergebnis | Stellung |
|---|---|---|---|
| (keines) | Text oder Zahl | der Wert | in der Zeile |
| `quote` | Text | jede Zeile mit `> ` davor | Marker auf eigenen Zeilen |
| `liste` | Array | je Eintrag `- …` | eigene Zeilen |
| `checkliste` | Array | je Eintrag `☐ …` | eigene Zeilen |
| `persona` | Objekt `persona` | `Beruf — Betrieb, Ort` | in der Zeile; das Skelett nutzt stattdessen die drei Einzelfelder |
| `quellenstand` | nur Pfad `quellen` | ganze Quellentabelle | eigene Zeilen |

Ohne Format löst ein Array oder Objekt **nicht** auf. Mehrzeilige Blöcke
beginnen nach dem Startmarker mit einem Zeilenumbruch (daran erkennt der Loader
sie). Ein Wert mit `|` in einer Tabellenzelle sprengt die Tabelle — dann den
Marker in einen Absatz legen.

**Erlaubte Pfade.** Wurzeln: `hf_A`, `hf_B` (Heft-Dateien), `set`, `kn`, `prinzip`, dazu `quellen`
(nur mit `|quellenstand`). `hf_C` gibt es in v4.2 nicht. Pfadform `a.b[0].c`.
Gelesen wird die **Rohdatei**: `hf_A.spuren.…` ist adressierbar, das Skelett
braucht es nicht. Zeigt ein Pfad ins Leere oder auf den falschen Typ, meldet
`check-einheiten` `ERR_BEGLEITER_MARKER_UNAUFLOESBAR`.

### 3.1 Rückfalltext = Datenwert, zeichengenau

`check-einheiten.mjs` vergleicht jeden Marker mit dem formatierten Wert (nur
Zeilenenden und Rand-Leerraum werden angeglichen): Abweichung →
`WARN_BEGLEITER_DRIFT`. Text aus der Positivliste `KOPIERBAR` (Titel,
Situationstext, Leitfrage, Zentrum, Herausforderungs-Label, Trade-off,
Mindmap-Punkte, Checklisten-Zeilen, Leitfragentexte, KN-Versprechen, KN-Szene,
KN-Fragen, -Aufgaben, -Reflexionsfragen), der ab 45 Zeichen **ausserhalb**
eines Markers wörtlich im Begleiter steht → `WARN_BEGLEITER_KOPIE_OHNE_MARKER`.
**Beide Warnungen sind für eine neue Einheit ein rotes Tor:** `check-einheiten`
endet bei jedem offenen Befund mit Exit 1 — auch bei Warnungen —, und
`check-all` wertet das als Fehler der Zeile «Kopplung · Autarkie ·
Begleiter-Marker».

**Marker nie von Hand füllen.** Das Füllskript der Skill schreibt jeden
Rückfalltext aus den fertigen Dateien — mit denselben Formatierern wie Loader
und `check-einheiten`:

```
node .claude/skills/bbw-hko-heft-v42/scripts/begleiter-marker.mjs <ordner>
```

**Wer es ausführt** (`references/lauf.md` §2, §5): Der Executor Begleiter
einmal, am Ende von Phase 8, an seiner eigenen Datei. Jeden späteren Lauf —
nach einer Korrektur an Heft, Set oder KN und im Tor — führt der Orchestrator
aus. `check-all` (Abschnitt 8) läuft nur beim Orchestrator; der Executor
Begleiter endet mit Marker-Skript und `check-einheiten`. (Herkunft: ENTSCHEIDE
E34, Entscheid des Orchestrators nach dem Trockenlauf.)

Pflichtschritt, in dieser Folge:

1. Prosa und Gerüst schreiben; Marker stehen mit Platzhalter, wie im Skelett
   (Pfad und Format stimmen, der Text dazwischen ist gleichgültig).
2. **Zuletzt** das Füllskript laufen lassen. Es liest
   `herausforderung_A.json`, `herausforderung_B.json`, `set.json`, `kn.json`
   und `prinzip.json`, füllt jeden Marker und den Quellen-Stand (§4.2, aus den
   Karten unter `src/data/quellen/`). Exit 1 und die Zeile `UNAUFLOESBAR`
   heissen: Der Pfad zeigt ins Leere oder auf den falschen Typ — Pfad im
   Markdown korrigieren (§3.2), nie den Text von Hand einsetzen.
3. Ändert sich danach ein JSON-Feld, das Skript erneut laufen lassen. Mit
   `--check` schreibt es nichts und meldet jede Abweichung (Exit 1); so läuft
   es im Tor (`references/phase-9-tor.md`).

### 3.2 Variable Längen — Wiederholungsregel

Das Skelett zeigt jede Array-Zeile **einmal** mit Index `[0]` und darunter eine
Zeile `{{WIEDERHOLEN: …}}`. Regel: je Eintrag der fertigen Datei ein Marker,
Index fortlaufend, kein Marker über das Array-Ende hinaus (sonst
`…UNAUFLOESBAR`); die `{{WIEDERHOLEN}}`-Zeile wird gelöscht.

| Stelle | Array | Länge |
|---|---|---|
| Abdeckungstabelle, Steckbrief | `modi_*`, `sk_*`, `nrlp.sprachmodi`, `nrlp.sk`, `nrlp.gesellschaft` | variabel; in der Zelle mit « · » getrennt |
| Steckbrief «Lehrmittel» | `hf_X.quellen_anker[n].seiten` | 1–3; Kapitelangabe davor von Hand |
| Zahlen-Tabelle | `hf_X.zahlen_tabelle[n].label/.wert` | 0–4; bei 0 entfällt die Tabelle |
| Begriffsnetz | `hf_X.mindmap_aeste[0..2].punkte[n]` | bis 5 je Ast; der Transfer-Ast (leer) bekommt keinen Marker |
| Wochenplan · Auftrag | `set.wochenplan[n]` · `sprachmodi[n]`, `erwartungshorizont.gut_wenn[n]` | 4 · variabel |
| Fest | Schritte (5), Feedback-Kriterien (2 je Heft, 4 im Auftrag), Checklisten (4), Fachgespräch (5 Fragen), Mini Case (4), Reflexionsfragen (3), Rubrik (4 × 4), Mapping (2) | im Skelett ausgeschrieben |

**Kompetenztexte:** Die erste Kompetenz eines Hefts steht in
`hf_X.nrlp.kompetenz_text`. Trägt ein Heft zwei Kompetenzen, steht der Satz
der zweiten **ohne Marker**, zeichengenau aus dem nRLP-Datensatz des
Lehrgangs: `nrlp.kompetenzen` wird nicht auf die Platte geschrieben
(`references/phase-4-heft-kern.md` §3), ein Marker auf
`hf_X.nrlp.kompetenzen[1].text` wäre unauflösbar. Der Satz steht nicht auf der
Positivliste, die Kopie ist also kein Befund.

## 4. Was nicht von Hand geschrieben wird

`loadEinheit` (`src/lib/einheiten/index.ts`) ruft erst `withFeldern`, dann
`withLeitfragenLoesungen`; HTML-Ansicht, Word und ZIP sehen dasselbe Ergebnis.

### 4.1 Lösungen der Leitfragen

Aus `leitfragen[].loesung` und `spuren.*.leitfragen[].loesung` entsteht je
Heft: `### Lösungen der Leitfragen`, ein Massstab-Satz, `#### Kern — gilt in
beiden Spuren` (LF1, LF2), dann je vorhandener Spur `#### Spur ohne Medien` /
`#### Spur mit Medien` (LF3 mit «Stand: Quelle, geprüft am …», LF4 mit
Erwartungshorizont). Jede Lösung ist ein Callout `loesung`.

Im Markdown steht dafür **nichts** ausser den zwei Code-Ankern aus §2. Nie in
die Datei schreiben: die Überschrift «Lösungen der Leitfragen» (stünde doppelt)
und die Zeichenfolge aus eckiger Klammer, Ausrufezeichen und `loesung` — auch
nicht in einem Hinweistext: Findet der Loader sie irgendwo, spiegelt er **gar
nichts** mehr ein. Ebenfalls nicht im Begleiter ist das Dokument «Lösungen» je
Heft und Spur (E19); es entsteht aus Feldern der Heft-Dateien, der Begleiter
verweist nur darauf (Präambel, Hinweis zur Seite mit dem Beispielbild — Heft 12: S. 7; Bestand: S. 6 unten).

### 4.2 Quellen-Stand

`<!--hko:quellen|quellenstand-->` erzeugt die Tabelle aus den aufgelösten
Karten der Medien-Spur: je Heft «Quelle», darunter «Ersatzquelle», dann
«Vertiefung 1/2». `check-einheiten` prüft diesen Marker nicht; der Rückfall
soll trotzdem lesbar sein und hat die Form des Loaders (`zeileQuelle`): acht
Spalten wie im Skelett; Rolle `A · Quelle (<id>)`, `A · Ersatzquelle (<id>)`,
`A · Vertiefung 1 (<id>)`; Daten `TT.MM.JJJJ` aus `datum` und
`sachlage_geprueft`; Länge `m:ss Min.` oder `n Wörter`; Link `[host](url)`;
fehlendes Feld `—`. Diesen Rückfall schreibt das Füllskript (§3.1) aus den
Karten; fehlt eine Karte, lässt es ihn stehen und meldet es. Die Gold-Datei schreibt im Rückfall noch «Pflicht» — nicht
übernehmen (E16).

## 5. Callouts

Form: `> [!typ] Titel`, Folgezeilen mit `> `. Der Tokenizer kennt genau die
Typen aus `CALLOUT_LABELS` (`begleiter-builder.ts`); ein unbekannter Typ wird
ein gewöhnliches Blockzitat mit sichtbarem `[!…]`. `coaching` und
`differenzieren` rendern hervorgehoben (Kopfband).

| Typ | Wofür im v4.2-Begleiter |
|---|---|
| `hinweis` | Sachinformation: was die Situation trägt, Puffer, Sozialform, Links pflegen, warum der KN-Fall neu ist |
| `coaching` | ein Zug der Lehrperson: Rückfrage, worauf bestehen, Struktur für ein Gespräch |
| `warnung` | Stolperstein, Zeitfalle, Ausfall eines Links, zwei Noten |
| `troubleshooting` | wenn jemand blockiert — eine spiegelnde Frage |
| `mehrdeutigkeit` | Spannungsfeld halten: Grundsatz (§0), je Heft mit `mehrdeutigkeit.hint`, Bewertungsfehler (§7) |
| `erwartungshorizont` | je Vertiefungskarte, zum Auftrag, zu KN-Fragen |
| `tafelbild` | Erwartungsbild des Begriffsnetzes |
| `differenzieren` | 80 % / 100 % je Heft |
| `lernziel`, `beispiel`, `reflexion` | vom Parser unterstützt, im v4.2-Begleiter nicht verwendet |
| `ki_einsatz` · `loesung` | **nicht schreiben**: kein KI-Teil (§6) · nur vom Loader erzeugt (§4.1) |

**Mindestens je Heft-Kapitel** (so die Gold-Datei; kein Skript prüft
Callouts): `hinweis` 1 · `coaching` 1 · `warnung` 3 · `troubleshooting` 1 ·
`mehrdeutigkeit` 1 · `tafelbild` 1 · `differenzieren` 1 · `erwartungshorizont`
je Vertiefungskarte (ohne Medien-Spur keiner). Titel sind Pflicht bei
`troubleshooting`, `mehrdeutigkeit` («Herausforderung A»), `differenzieren`
(«80 vs. 100 — Herausforderung A») und `erwartungshorizont`.

## 6. Inhaltliche Regeln

1. **Du-Form** an die Lehrperson. Sie-Form nur in Markern (Texte aus Heft und
   Auftrag) und in zitierten Rückfragen an Lernende — dort Du.
2. **«Punkte 0–3», «0 Punkte … 3 Punkte»**, nie «Stufe 1–4» (E17.5). Die vier
   Abstufungen eines Kriteriums heissen «Stufen», ihre Werte Punkte.
3. **Zeit ist Vorschlag** (E17.1): §1 und der Ablauf in §6 sagen es in
   Überschrift und erstem Satz; Hefte und Bogen nennen keine Woche.
4. **Rückmeldung zum Auftrag ist Vorschlag** (E18): A4 heisst
   «Selbsteinschätzung», Spalten «Selbst» und «Fremd»; wer «Fremd» ausfüllt,
   schreibt der Begleiter nicht vor.
5. **Wörter** (E16): «Quelle», «Ersatzquelle», «Vertiefung (freiwillig)» — nie
   «Pflichtquelle». Der QR-Code steht im Heft 12 auf S. 4 (Bestand: S. 3); ohne Medien steht dort der Kasten «Lehrmittel-Abschnitt».
6. **Erwartungshorizont je Vertiefungskarte, mit Fundstelle** (E17.5): im
   Titel Typ und Zeitmarke, Absatz oder Abschnitt; im Text das Erwartete und
   was der Ausschnitt **nicht** hergibt (auch: nicht gegengehört). Grundlage:
   Archivtext der Karte und `quellen[].erwartung`. In §7 je Fachgespräch-Frage
   einer, mindestens für die Typen Erklären, Beurteilen und Werthaltung.
7. **Nur Stützen nennen, die es gibt** (E17.5): im Heft 12 das Beispielbild auf
   S. 7, die Satzanfänge und die Brücke zu LF3 (S. 4–5), die Karten je
   Leitfrage; sonst nur, was `scaffold_90` der Spur nennt. Kein Raster, keine
   Beispielzeile, keine Zeile «Jede Zeile hat einen Begriff» (O9). (Bestand:
   Beispiel auf S. 6 und Beispielzeile im Raster.)
7a. **Heft 12 erklären** (§1 und Seitenhinweise): Seitenplan Fassung 5
   (S. 1 Situation und Ziel — mit Produkt und Weg durch die Leitfragen · 2 LF1 ·
   3 LF2 · 4–5 LF3 · 6 LF4 · 7 Auftrag mit Beispiel · 8 Arbeitsfläche ·
   9 Prüfen · 10 Begriffsnetz/Glossar · 11 Rückblick; S. 12 bleibt leer). Die
   Hinweise zu S. 1 nennen Situation und «Produkt und Weg» in zwei Absätzen
   (Gold: `1.1.1_rechte_verstehen_nutzen`). Ohne Medien: Lehrmittel-Abschnitt statt Quelle, Wortwahl
   «Lehrmittel», und warum die Rezeptionskarte gewählt ist (O8). Bei
   Interaktion mündlich: Auftrag für beide Gesprächsrollen (R-INT).
8. **KN-Wortlaut erklären** (`coaching` in §0): Die Stufentexte im Heft sind
   die des KN; für die Rückmeldung zum Heft zählt die Indikator-Zeile. An
   einem Stufentext der eigenen Einheit zeigen.
9. **Quellen-Zugeständnisse** (§5): je Quelle Herkunft und Reichweite der
   Daten, Sprache, was nicht zum Auftrag gehört, Stand von Zahlen und Recht.
   Das Prüfdatum liefert die Tabelle.
10. **Vor dem Einsatz der Medien-Spur** (§2): QR-Seite
    `https://bbw-hko.ch/m/<ordner>` mit `#a` / `#b` öffnen, Geräte, Kopfhörer,
    Links prüfen; dazu die `warnung` zum Ausfall. Eine automatische
    Link-Prüfung gibt es nicht (BERICHT §7a).
11. **Kein Lehrmittel- und kein Quellentext.** Eigene Formulierung; Verweis
    über Kapitel, Seite, Absatz, Zeitmarke. `check-all` prüft `begleiter.md`
    absatzweise (Trennung an Leerzeilen, Absätze über 80 Zeichen) gegen
    Lehrmittel und Quellenarchiv: ab 14 Wörtern am Stück
    `WARN_LEHRMITTEL_NAH`, ab 25 `ERR_LEHRMITTEL_WOERTLICH`. Fehlt das
    Lehrmittel lokal, läuft diese Prüfung nicht — die Regel gilt trotzdem.
12. **Fall des KN:** §6 `Abgrenzung zum KN` beschreibt den KN-Fall nicht; seine
    Begriffe stehen nur im Marker `kontext_ausschluss` und in §7.
13. **Nicht im v4.2-Begleiter** (BERICHT §7a): Ressourcenanalyse,
    Bloom-Zielprofil, Zirkularität, Perspektivenwechsel, ein eigenes Kapitel
    «Wo welche SK geübt wird» (dafür die Tabelle in §0), KI-Einsatz-Kapitel und
    `ki_einsatz`-Callout (die KI-Toolbox liefert `hko-ki-komplement`).
14. Kein Eszett, keine Reste `{{…}}`, `TODO`, `TBD`, `[URL` (`ERR_ESZETT`,
    `ERR_PLATZHALTER`).

**Herleitung der Prosa:** Hinweise je Seite aus Leitfragen, Quellenbindung,
Kasten (Heft 12: S. 6), Karten, `beispielbild`, `abschluss` · Coaching aus dem, was die
Lösung von einer schwachen Antwort trennt · Stolpersteine aus «nicht tragfähig»
der Erwartungshorizonte, den LF3-Lösungen und den Zugeständnissen der Karten ·
Zeitplan-Hinweise aus `kn.kn_typen[].format` und dem Produkttyp.

## 7. Fälle

**7.1 Ein Heft hat nur eine Spur.** §2 bleibt mit Titel und allen H3; der
erste Absatz sagt, welches Heft welche Spur hat, und nennt den Grund
(Prüfregel Leitfaden §4.4: Kompetenz verlangt Rezeption mündlich oder
audiovisuell → nur Medien-Spur; oder: Quelle fehlt → nur ohne Medien). In `Die
Spuren in dieser Einheit` steht in der fehlenden Zelle «entfällt». Im
Heft-Kapitel haben die Seiten von LF3 und LF4 (Heft 12: S. 4–5 und S. 6; Bestand: S. 3 und S. 4) nur **eine** Zeile, ohne Spur-Vorsatz. Der
`coaching`-Callout «Zwei Spuren in einem Zimmer» steht nur, wenn mindestens ein
Heft beide Spuren hat. Die `warnung` zum Linkausfall nennt den Rückweg «Spur
ohne Medien» nur, wenn das Heft sie hat — sonst Ersatzquelle oder Lektion
verschieben. Der eingespiegelte Lösungsblock zeigt nur die vorhandene Spur;
sein fester Text spricht dennoch von «beiden Spuren» (Massstab-Satz und
Überschrift «Kern — gilt in beiden Spuren» stehen im Renderer und werden
nicht geändert). Darum stellt der Begleiter es **in einem Satz davor** klar:
Als letzter Absatz vor `### Tafelbild …` im Kapitel dieses Hefts steht, dass
das Heft nur die eine Spur hat und «in beiden Spuren» in den folgenden
Lösungen für dieses Heft «in dieser Spur» heisst. §2 nennt den Grund.

**7.2 Die Einheit hat keine Medien-Spur.** Frontmatter: letzte
`quellen_json`-Zeile löschen. §2: `Spur mit Medien` und `Vorbereitung der Spur
mit Medien` behalten die Überschrift und bekommen je einen Satz. §5 bleibt als
Kapitel (die Nummern §6 und §7 sind fest), aber Marker-Block, Liste und
Callout entfallen — ohne Quellen löst der Marker nicht auf, der Rückfall
bliebe stehen; stattdessen ein Absatz mit den Lehrmittel-Abschnitten der Hefte
(Kapitel, Seite). Kein `erwartungshorizont` zu Vertiefungen.

**7.3 Mündliches oder interaktives Produkt (Heft oder Auftrag).**

- **Organisation im Zimmer** (Hinweis zur Arbeitsfläche — Heft 12: S. 8, Bestand: S. 7 — bzw. Produkt-Abschnitt in §6):
  Paare oder Gruppen, Rollen mit Auftrag für **beide** Gesprächsrollen (R-INT), Rollentausch, Dauer je Durchgang, was als Notiz
  abgegeben wird — aus `format_detail`, Schritten und Abgaben; dazu ein
  `coaching`-Callout zum Produkt.
- **Rollenkarten** (Heft mit `handlungsprodukt.rollen`): im Kapitel des Hefts vor `### Hinweise zu jeder Seite`
  ein Abschnitt `### Rollenkarten` mit drei Punkten — **Wann verteilen** (vor welchem Schritt, Dokument
  `rollenkarten` im ZIP, QR-Seite «Ihre Rolle» in der Spur mit Medien), **Wie tauschen** (Karten nennen,
  nur die eigene lesen, Rollentausch nach dem ersten Durchgang), **Beobachten** (hält die Gegenrolle ihre
  Grenze, was die Karten bewusst nicht verraten).
- **Zeitbedarf** in §1: Durchgänge × Dauer nachrechnen. Passt es nicht in
  die Block-Spanne (Heft 12) bzw. Seitenminuten (Bestand) oder Lektionen, steht eine `warnung` mit Staffelung — ebenso
  für KN-Formen, deren `format` pro Person mehr Zeit nennt, als zwei Lektionen
  für eine Klasse hergeben.
- **Bewertung über die Kriterien:** Rückmeldung auf den zwei Feedback-Kriterien
  des Hefts, festgemacht an `indikator_produkt` und der abgegebenen Notiz —
  kein eigener Bewertungsbogen für den Vortrag.
- **Auftrag:** Der Produkt-Abschnitt in §6 heisst nach dem Produkt, das
  Organisation braucht (Schritt aus `gemeinsamer_auftrag.produkte`, E25; sonst
  Schritt 05). Mit Interaktionsmodus ist die Sozialform Partner- oder
  Gruppenarbeit mit ausgewiesenem Anteil je Person (Leitfaden §7.3). Aufnahmen
  gehen direkt an die Lehrperson, nichts auf die Plattform.
- Zeigt das Beispielbild (Heft 12: S. 7; Bestand: S. 6 unten) eine Wechselrede
  oder einen Fliesstext (E26), beschreibt der Hinweis zu dieser Seite diese Form.

## 8. Selbstprüfung und Prüfbefehl

Von Hand, vor dem Befehl: H2-Folge §0–§7 und 27 H3, die zwei Code-Anker je
Heft · kein Satz, Beispiel oder Wert der Gold-Einheit · jede Fachaussage mit
Kapitel/Seite oder Fundstelle · Abdeckungstabelle §0 gefüllt und gleich wie
Steckbrief und §6 · je Vertiefungskarte ein Erwartungshorizont · Regeln 2–5
und 7 aus §6 · keine Überschrift «Lösungen der Leitfragen», kein
`ki_einsatz`-Callout.

```
node .claude/skills/bbw-hko-heft-v42/scripts/begleiter-marker.mjs <ordner>
node scripts/check-einheiten.mjs <ordner>
```

`node scripts/check-all.mjs <ordner>` läuft danach beim Orchestrator, nicht
beim Executor Begleiter (§3.1, `references/lauf.md` §5).

Der erste Befehl füllt die Marker (§3.1) und muss mit Exit 0 enden, bevor die
Prüfungen laufen.

`check-einheiten` muss für die Einheit **0 offene Befunde** melden (auch keine
Warnung). `check-all` meldet zusätzlich `ERR_PLATZHALTER`, `ERR_ESZETT` und die
Leck-Befunde je `begleiter.md › Absatz n`; die Absatznummer zählt durch
Leerzeilen getrennte Blöcke ab Dateianfang. Das vollständige Tor mit Export
(`begleiter.docx`) beschreibt `references/phase-9-tor.md`.

## EBA-Ausnahme: Auftrag und KN erklären

Für EBA ersetzt `assets/eba-begleiter-template.md` die EFZ-Vorlage.
A1: Wichtige Wörter vor der Situation; Heft-Bezug auf A2, Wörter in beiden
Heften auf S. 2 («Wichtige Wörter (S. 2)»), kein Glossar auf S. 8.
A4: «Ich» / «Partner/in» statt «Selbst» / «Fremd», Lernendenfassung der vier
Kriterien, **gleicher Massstab**, nicht gleicher Wortlaut. Das gilt auch für
Heft S. 7 und KN für Lernende; bewertet wird nach `stufen` im KN.
KN: Dossier und Hefte erlaubt; Werkwahl 2 Sätze, Reflexion 120–150 Wörter.
Niveaubänder mit einfacher `definition_lernende` erklären.
