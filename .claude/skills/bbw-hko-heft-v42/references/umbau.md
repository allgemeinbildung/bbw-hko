# Umbau auf Heft 12 — zwei Wege

**Nur EFZ.** EBA bleibt beim 8-Seiten-Heft (`eba-profil.md`); EBA-Einheiten
werden nicht umgebaut.

Heft 12 (`heft_form: "12"`, elf Seiten, Seitenplan Fassung 5 seit 05.12.2026) ist der Standard für neue
EFZ-Einheiten (`references/datenvertrag.md` §13). Bestehende Einheiten werden
auf einem von zwei Wegen umgestellt:

| Weg | Für | Art | Ergebnis |
|---|---|---|---|
| **1 — 8→12** | v4.2-Bestand (`template: "heft_8page_v42"`, zwei Hefte A/B mit Spuren, ohne `heft_form`) | Umbau: der Inhalt bleibt, die Form wechselt; nur die genannten Felder werden neu geschrieben | dieselbe Einheit, `heft_form: "12"` in A und B |
| **2 — Altbestand→12** | 3er-Set (`herausforderung_A/B/C.json`, Format v2/v3) und alles vor v4.2 | inhaltlicher Neubau über den normalen Lauf (Bauplan, Phasen 0–10) | eine v4.2-Einheit mit Heft 12; die alte wird archiviert oder bleibt, je nach Entscheid |

Plan, Wellen und Tore: `docs/heft-12/PROJEKT.md` (§3, §4, §4a). Gold für
Heft 12, **beide Spuren**: `src/data/einheiten/1.3.1_konsum_verantworten_v42/`
Heft A und B — Form übernehmen, Inhalt nie.

## 1. Was für beide Wege gilt

- **Wer schreibt.** Ein Worker schreibt nur `src/data/einheiten/<ordner>/`
  (und seinen Bericht). Methodenkarten, Kurzform `kurz`, Quellenkarten,
  Renderer, Skill und Index schreibt nur der Orchestrator. Neue Karten und
  Kartenzuteilungen über die Kartei hinaus stehen als Vorschlag im Bericht
  (`references/karten.md` §7).
- **Status.** Der Umbau ändert `set.status` nicht. Eine publizierte Einheit
  bleibt publiziert; was live geht, entscheidet Pietro (PROJEKT.md §5 Nr. 5).
- **Kohärenzbericht als Eingabe.** Liegt `.agents/pruef-kohaerenz/out/<ordner>.md`
  vor, werden seine Befunde beim Umbau behoben oder im Bericht begründet offen
  gelassen (R-KN1, R-KN2, R-KN3, R-INT, R-SPF; PROJEKT.md §7).
- **Nichts Zentrales weglassen.** «Kein Raster» heisst nicht «Passage
  weglassen»: Was das Raster leistete (Belege aus der Quelle sammeln, einem
  Begriff zuordnen), leisten jetzt Frage a) und c).
- **Befunde nie blind umsetzen.** Jeder Befund wird am Heft und an Quelle
  bzw. Lehrmittel geprüft (behoben · verworfen · belassen, mit Grund).
- **Seitenverweise** in Texten für Lernende nach Fassung 5: S. 1 Situation
  und Ziel · 2 LF1 · 3 LF2 · 4–5 LF3 · 6 LF4 · 7 Auftrag mit Beispiel ·
  8 Arbeitsfläche · 9 Prüfen · 10 Begriffsnetz/Glossar · 11 Rückblick
  (S. 12 bleibt im Druck leer). **Lehrmittel- und Quellenseiten nie umschreiben.**
- **Seitenzuordnung 8-Seiten-Heft → Heft 12** (`ALT_NACH_12` und `heftSeite` in
  `src/lib/einheiten/v42-profil.ts`; Verweise im Text ersetzt nur, wer das Heft
  meint, nie ein Lehrmittel):

  | 8-Seiten-Heft | Heft 12 (11 Seiten) |
  |---|---|
  | S. 1 Situation | S. 1 Situation und Ziel |
  | S. 2 LF1, LF2 | S. 2–3 (LF1 S. 2, LF2 S. 3) |
  | S. 3 LF3 | S. 4–5 |
  | S. 4 LF4 | S. 6 |
  | S. 5 Auftrag | S. 7 |
  | S. 6 Methoden, Beispielbild | S. 7 (Beispielbild; die Methoden sind Karten unter den Leitfragen) |
  | S. 7 Arbeitsfläche | S. 8 |
  | S. 8 Checkliste, Begriffsnetz, Glossar, Quer-Check | S. 9 Checkliste · S. 10 Netz und Glossar · S. 11 Quer-Check und Mitnahme (`heftSeite(8)` liefert pauschal 11) |

  **Einheiten, die schon nach Fassung 4 (zwölf Seiten) umgebaut sind:** jeder
  Heftverweis rückt eine Seite vor (S. 3 → 2 … S. 12 → 11); Verweise auf «Mein
  Ziel» (S. 2) zeigen auf S. 1; Persona, Übersicht (`wochen_plan`) und der
  Quellenhinweis «Quelle für Seite 5» stehen nicht mehr im Heft.
- **Prüfen im Worktree** mit `LEHRMITTEL=<Pfad zu material/_lehrmittel>` des
  Haupt-Repos; ohne die Variable ist jede Lehrmittel-Prüfung «nicht geprüft».

## 2. Weg 1 — v4.2-Bestand 8→12

### 2.1 Felder

| Bleibt (Inhalt prüfen, Seitenverweise nachziehen) | Entfällt | Neu |
|---|---|---|
| Kopf, `nrlp`, `persona`, `situation_text`, `zahlen_tabelle`, `leitfrage`, `mehrdeutigkeit` (R-SPF prüfen), `quellen_anker`, `leitfragen_intro`, LF1, LF2 mit Lösung, `handlungsprodukt` (ohne die neuen Felder), `feedback_kriterien` (R-KN3 prüfen), `lernfortschritt`, `methoden`, Begriffsnetz, `abschluss`, `bewertungsraster` (Zeile «Quelle» neu), `wochen_plan`, `dekontextualisierung`, `prinzip_handoff`, `sk_anker` | `spuren.*.leitfragen[LF3].raster` (ganz, auch leer) | `heft_form: "12"` (A und B) |
| LF3: `nr`, `bloom`, `knoten_ref`, `text` (als c) umformulieren), `liefert`, `feld_hoehe_mm`, `scaffolding` (ohne Raster) | `loesung.raster_zeilen`, `loesung.befund` | `woerter_lf1` (3–4) |
| LF4, `kasten_s4`, Vertiefungen in `quellen[]`, `quellen[0].ref`, `rolle`, `fuer_leitfrage` | `quellen[0].raster` (mit Medien) | `karten.lf1`, `karten.lf2`, `karten.produkt` |
| `methoden_ref_rezeption` (auf die neue Rezeptionskarte zeigen lassen) | `hko-quelle-raster` in `methoden_ref_rezeption`, `methoden`, `karten` | `handlungsprodukt.schritte[0..3].fundstelle` |
| `quellen[0].auftrag` (ohne Spalten, verlangt a) und b)) | Lösungslabels «Erwartet», «Auch gültig», «Begriffe», «Befund» bei LF3 | LF3: `antwortform: "fragen"`, `anlass`, `fragen[2]` |
| | Rasterbegriffe in Checkliste, `scaffold_90`, Schritt 03, Begleiter, KI-Toolbox (O9) | LF3-Lösung: Zeilen `a)`, `b)`, `c) Beispiel`, `Gut, wenn` (mit Medien dazu `Mit Ersatzquelle`, `Hinweis`) |
| | | ohne Medien: LF3 `auftrag`, `abschnitt.{kap,seiten,thema}` |
| | | mit Medien: `woerter_quelle` (3–4) |
| | | je Spur: `bruecke` (2–3), `karten.lf3`, `karten.lf4`, optional `fundstellen` |

Feldformen, Budgets und Codes: `references/datenvertrag.md` §13 und
`references/phase-5-spuren.md` §2–§13.

### 2.2 Reihenfolge

1. **Lesen:** Kohärenzbericht der Einheit, Bauplan (falls vorhanden),
   Lehrmittel-Kapitel, Archivtext der Quelle (mit Medien), Gold 1.3.1 A und B.
2. **Tabelle «KN-Anforderung → Ort in A/B»** aus `kn.json` aufstellen
   (`references/phase-1-bauplan.md` §3.15); jede Lücke ist ein Auftrag an das
   Heft (Leitfrage oder Schritt) — nicht an `kn_aktivierung`.
3. **Kern je Heft:** `heft_form`, `woerter_lf1`, `karten` (`lf1`, `lf2`,
   `produkt` — nur Karten mit `kurz`), `fundstelle` an Schritt 01–04,
   Spannungsfeld (R-SPF), «Woran sehe ich das?» und Stufenbegriffe nur aus dem Heft (R-KN3, kein Vorgriff auf den KN), Interaktion mit
   Auftrag für beide Rollen (R-INT) — `references/phase-4-heft-kern.md` §0, §4,
   §6, §7.
4. **LF3 je Spur, Lösung vor Frage:** aus dem alten Raster und Befund die
   Lösungszeilen `a)`–`Gut, wenn` schreiben, am Archivtext bzw. Kapiteltext
   neu geprüft; dann `anlass`, `fragen`, `text` (c)), Auftrag, ohne Medien
   `abschnitt` — `references/phase-5-spuren.md` §3–§5, O1–O10 (§13).
   **Hilfen am richtigen Ort:** Gehört eine Strategie oder ein Satzanfang aus
   `scaffolding` zu Frage a) oder b) (z. B. «Erst beim ersten Hören die
   Personen notieren …» zu a), kommt sie in `fragen_hilfen[i]` (neben die
   Frage); `scaffolding` bleibt für c). **Hörleitfaden:** Bei Rezeption
   mündlich (Hören, Sehen) oder einem Lesezettel steht unter a) statt des
   Karofelds `fragen_fundzeilen[0]` (Etiketten aus den Daten, 2–4 Blöcke) —
   **nie eine Tabelle**; ein alter `fragen_leitfaden` wird zu Fundzeilen
   umgesetzt, die Spaltenköpfe werden Etiketten. Wo die Aufgabe «markieren»
   verlangt, wird daraus «Absatznummer, Seite oder Stichwort notieren»
   (harte Regel, `SKILL.md`). Braucht die Antwort mehr Platz als die Quellenseite
   bietet (mehr als ca. 3 × 3 Felder, Tabelle, Skizze, längerer Text), steht
   statt der Fundzeilen `fragen_separat[i]` («Auf einem separaten Blatt»: Anweisung
   + Kopfzeile, im Heft bleibt «Das Wichtigste daraus»); der Begleiter nennt das Blatt.
   Beide Felder optional; `check-v42` meldet fehlende Zuordnung als
   `WARN_V42_HILFE_ZUORDNUNG` (`datenvertrag.md` §13.2).
5. **Wörter zur Quelle** (nur mit Medien), **Brücke**, **Karten** `lf3`/`lf4`
   je Spur; ohne Medien die Rezeptionskarte je Einheit wählen und im Bericht
   begründen (O8).
6. **Folgetexte ohne Rasterbegriffe:** Checkliste «Quelle», `scaffold_90`,
   Schritt 03, `abgaben`, `wochen_plan`, `eigene_knoten` (aus der LF3-Lösung),
   Glossar-Einträge mit `spur`, `set.gemeinsamer_auftrag.heft_bezug` (Seiten
   nach Fassung 5), Begleiter (Seitenplan mit elf Zeilen), KI-Toolbox — O9.
7. **Rasterreste entfernen:** jedes `raster`-Feld, `raster_zeilen`, `befund`,
   `quellen[0].raster`.
8. **Prüfen** (Abschnitt 4), messen, jede Seite als Bild ansehen.

### 2.3 Typische Fehler

- `raster` mit leeren `spalten` stehen gelassen (Pilot `f926456`) →
  `ERR_V42_RASTERREST`.
- Medien-Frage a) unverändert in die Spur ohne Medien übernommen, obwohl das
  Kapitel sie nicht trägt (O3).
- «Buch» statt «Lehrmittel» (O4); Box «Wörter zur Quelle» ohne Medien (O5).
- Seitenverweise nach altem Plan («S. 3» für LF3, «S. 8» für das Glossar) oder nach Fassung 4 (zwölf Seiten).
- Eine Karte ohne `kurz` zugeteilt → `ERR_V42_KARTE_KURZ`; Kurzform selbst
  ergänzt, obwohl nur der Orchestrator die Kartei schreibt.
- Eine Tabelle als Antwortfeld (`fragen_leitfaden`) stehen gelassen →
  `ERR_V42_TABELLE`; «markieren» in einer Hilfe, einem Auftrag oder einer Karte,
  die sich auf Quelle oder Lehrmittel bezieht → `ERR_V42_MARKIEREN`.
- Panel mit grauer Restfläche (mehr als ca. 25 mm) → «Stimmen aus der Klasse» an der
  Teilfrage oder «Fertig, wenn …» ergänzen und neu messen.
- Layout seit 03.12.2026: Frage oben über die volle Breite, darunter Feld links und Hilfen-Panel rechts
  (gleich hoch); die Karte zeigt mehr aus der Kartei (Schritte, Beispiel, Fehler, Merksatz). Nach dem
  Umbau **neu messen**: Stimmen und lange Hilfen bestimmen die Zeilenhöhe, die Karte nimmt den Rest —
  Überlauf auf S. 2, 3, 4 oder 6 heisst Hilfen oder Aussagen kürzen (nicht das Layout ändern).
  Lehrmittel-Karten (`lm-…`) ohne `fehler` und ohne volles `beispiel` zeigen weniger — das ist erlaubt.

## 3. Weg 2 — Altbestand (3er-Set und älter) →12

Ein 3er-Set hat drei Herausforderungen A/B/C ohne Spuren, ohne Prinzip im
Format v4.2 und ohne gemeinsamen Auftrag. Ein Feld-für-Feld-Umbau trägt nicht.
Darum ist Weg 2 ein **inhaltlicher Neubau über den normalen Lauf**:

1. **Entscheid zuerst:** umbauen oder archivieren (PROJEKT.md §5 Nr. 3, je
   Einheit). Bei Welle 4 zuerst eine Einheit als Probe.
2. **Phase 0 und Bauplan** (`references/phase-0-verortung.md`,
   `references/phase-1-bauplan.md`) für Heft 12, mit der Tabelle
   «KN-Anforderung → Ort in A/B». Aus dem Altbestand übernommen werden nur
   **Ideen** (Fall, Produkt, gute Leitfragen) als Kandidaten im Bauplan —
   neu hergeleitet, an Lehrplan und Lehrmittel geprüft, nie Sätze.
3. **Ordner:** ein neuer Ordner nach `references/ableitungsregeln.md` (die
   alte Einheit wird nie überschrieben). Die alte bekommt nach Pietros
   Entscheid `status: "archiviert"` und `ersetzt_durch: "<neuer ordner>"` —
   nicht im Lauf, sondern im Freigabeschritt.
4. **Lauf** nach `references/lauf.md` ab Abschnitt 3, alle Phasen 2–10,
   Bauplan-Stopp wie bei jeder neuen Einheit.

## 4. Prüfbefehle

```
LEHRMITTEL=<Pfad zu material/_lehrmittel> node scripts/check-v42.mjs <ordner>
LEHRMITTEL=<…> node scripts/check-lf-loesung.mjs <ordner>
LEHRMITTEL=<…> node scripts/check-all.mjs <ordner>
node scripts/export-v42.mjs <ordner> --out <tmp>
node scripts/messen-v42.mjs <tmp>
LEHRMITTEL=<…> node scripts/check-zeiger.mjs <ordner> --export <tmp>
LEHRMITTEL=<…> node scripts/check-kohaerenz.mjs <ordner> --export <tmp>
node scripts/karten.mjs geaendert
```

Grün heisst zusätzlich zum normalen Tor (`references/phase-9-tor.md` §0): kein
`ERR_V42_RASTERREST`, `ERR_V42_HEFTFORM`, `ERR_V42_KARTE`,
`ERR_V42_KARTE_KURZ`, `ERR_V42_WOERTER_LF1`, `ERR_KOH_KN3`, `ERR_KOH_SPF`;
11 Seiten je Heft und Spur ohne Überlauf; der Kohärenz-Leser
(`references/gegenleser.md` §4.5) ohne offenen Befund.
