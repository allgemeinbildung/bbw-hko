---
name: bbw-hko-heft-v42
description: "Standard-Generator für neue ABU-Einheiten in bbw-hko im Format v4.2: zwei Hefte A/B (EFZ: elf Seiten, Heft 12 nach Seitenplan Fassung 5; EBA: acht Seiten), gemeinsamer Auftrag, Kompetenznachweis und Begleiter. Für EFZ 3J/4J mit Medien-Spuren; für EBA 2J mit A2-Profil, drei Leitfragen und Dossier. Verwenden für neue Einheiten, Baupläne, Produktionsläufe, den Abschluss vorhandener v4.2-Entwürfe und den Umbau bestehender EFZ-Einheiten auf Heft 12. Nicht für ausdrücklich bestellte alte 3er-Sets oder die separate KI-Toolbox."
---

# bbw-hko Heft v4.2 — Generator

Erzeugt eine Einheit im Format v4.2: **Prinzip + Heft A + Heft B (je zwei Spuren) +
gemeinsamer Auftrag + KN + Begleiter**, dazu Quellenkarten. Die Skill schreibt
Daten für einen fertigen Renderer. Sie ändert weder Format noch Layout, noch ein
Skript, noch eine bestehende Einheit.

Referenz für die Form ist die Gold-Einheit
`src/data/einheiten/1.3.1_konsum_verantworten_v42/` — Heft A und B, je mit
beiden Spuren (`ohne_medien`, `mit_medien`), im Heft 12. **Form übernehmen,
Inhalt nie.** Kein Satz, kein Beispiel, keine Zahl der Gold-Einheit wandert in eine
andere Einheit.

## Heft 12 — der Standard für EFZ

Neue EFZ-Hefte haben **elf Seiten** (`heft_form: "12"` in A und B; der Name
bleibt, auch wenn das Heft seit dem 05.12.2026 elf Seiten zählt). Seitenplan
**Fassung 5** (Entscheid Pietro 05.12.2026; Fassung 4 hatte zwölf Seiten mit
«Mein Ziel» auf S. 2; Plan und Gründe: `docs/heft-12/PROJEKT.md` §1). Gedruckt
bleibt S. 12 leer (drei Bogen A3). Quelle der
Wahrheit: `S12` in `src/lib/einheiten/v42-profil.ts`.

| S. | 1 | 2 | 3 | 4–5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|
| | Situation und Ziel | LF1 Verstehen | LF2 Anwenden | LF3 Analysieren | LF4 Beurteilen | Auftrag mit Beispiel | Arbeitsfläche | Prüfen und überarbeiten | Begriffsnetz, Glossar | Rückblick |

**S. 1 trägt auch das frühere «Mein Ziel»:** Titel, Situation mit Zahlen,
Kompetenz und Sprachmodi, Leitfrage mit Spannungsfeld, «Meine erste Antwort»
(16 mm), «So starten Sie», **ein** Kasten «Ihr Weg durch die Leitfragen» + «Ihr
Produkt», dazu «Im Lehrmittel» als Fliesstext. **Nicht mehr im Heft gedruckt:**
`persona`, `wochen_plan` (Übersicht Teil 1–3) und der Quellenhinweis «Quelle für
Seite 5» (der QR-Code steht auf der Quellenseite); die Datenfelder bleiben im
Vertrag, Begleiter und Folien nutzen sie. **Platz auf S. 1 ist knapp:** Situation,
`leitfragen_intro` und Produktbeschreibung kurz halten; Überlauf heisst kürzen.
S. 4–5 sind LF3 (Quelle bzw. Lehrmittel-Abschnitt, Fragen). S. 9 trägt Kriterien, Plus und Checkliste; der letzte Schritt steht
selbst dort, wenn er die Kriterien nennt.

Was neu ist: LF3 in Fragenform (Anlass, a) Quelle, b) mein Fall, c) Baustein)
**in beiden Spuren, ohne Raster**; je Leitfrage und für das Produkt eine
Karte in Kurzform; Wörter für LF1, Wörter zur Quelle (nur mit Medien), Brücke
«Von der Quelle zu mir», Fundstellen an den Schritten. Die Spur ohne Medien
folgt den Vorgaben O1–O10 (`references/phase-5-spuren.md` §13). Felder und
Codes: `references/datenvertrag.md` §13.

**Optionale Felder an LF3** (Entscheid Pietro 03.12.2026, additiv, parallel zu
`fragen`; `null` = nichts): `fragen_hilfen` setzt «So gehen Sie vor» und
Satzanfänge **neben die Frage, zu der sie gehören** (sonst stehen alle bei c)
auf S. 5); `fragen_fundzeilen` ersetzt das Karofeld durch **Fundzeilen**
(Hörleitfaden, Sehauftrag, Lesezettel — Lehrplan: Rezeption mündlich «mithilfe
eines Hörleitfadens»): `{ "etiketten": ["Wer spricht", "Zeitmarke", "Aussage",
"Will erreichen"], "zeilen": 3 }`; dazu `fragen_fertig_wenn` und `fragen_stimmen`
(unten). **Zu gross für die Quellenseite?** `fragen_separat` («Auf einem separaten
Blatt», s. u.). Beispiele und Budgets: `references/datenvertrag.md` §13.2.

**HARTE REGEL 1 — keine Tabelle als Antwortfeld im Heft 12** (Entscheid Pietro
03.12.2026). Lernende schreiben in Karofeld, Linien oder **Fundzeilen**: je Fund
ein nummeriertes Feld in voller Breite des Schreibfelds (Etikett + Linie, mind.
22 mm hoch, bei vier Etiketten zwei je Reihe), kein Raster, keine Spaltenköpfe.
Das Hilfen-Panel nennt den Ausweg «Wenn Sie lieber tabellarisch arbeiten:
Zeichnen Sie die Tabelle auf ein separates Blatt.» Auch die Denkhilfe auf S. 6
(Spur ohne Medien) erscheint als Fundzeilen; ihre `spalten` werden zu Etiketten.
Wer eine Tabelle braucht, baut sie als Produkt auf der Arbeitsfläche (S. 8), nie
als vorgedrucktes Antwortfeld.

**Regel «separat» (Entscheid Pietro 03.12.2026, Baustein «Auf einem separaten
Blatt»):** Verlangt eine Quellen-Frage (LF3 a/b, S. 4–5) mehr als ca. 3 × 3 Felder,
eine Tabelle, eine Skizze oder einen längeren Text, als der Platz der Quellenseite
hergibt, bekommt sie `fragen_separat[i] = { "anweisung", "kopf": [...] }` statt
`fragen_fundzeilen[i]` (je Frage nur eines). Das Heft zeigt unter der Frage einen
Kasten «Auf einem separaten Blatt» (1–2 Sätze, was anzulegen ist; die Form als
**eine** Kopfzeile aus Spaltennamen, nichts zum Ausfüllen; Hinweis «Name und Seite
oben aufs Blatt; Blatt ins Heft legen oder mit der Abgabe einreichen») und darunter
das kurze Feld «Das Wichtigste daraus» (3 Linien) neben dem unveränderten
Hilfen-Panel, damit b), c) und LF4 im Heft weiterarbeiten können. Der Satz «Wenn Sie
lieber tabellarisch arbeiten …» entfällt bei dieser Frage. Anweisung: höchstens
2 Sätze, nie «markieren». Der **Begleiter für die Lehrperson** nennt das Blatt
(Leerblätter bereithalten, Blatt ins Heft legen oder mit der Abgabe einsammeln). `fragen_leitfaden` und `raster` sind im Heft 12
**Fehler** (`ERR_V42_TABELLE`, `ERR_V42_RASTERREST`).

**HARTE REGEL 2 — kein Markieren von Quellen und Lehrmitteln** (Entscheid Pietro
03.12.2026). Lernende lesen Quellen und das Lehrmittel online. Darum steht in
**keinem Text des Hefts 12** (Hilfen, Aufträge, Schritte, Karten, Stimmen) «markieren»,
«unterstreichen», «anstreichen» oder «hervorheben» bezogen auf Quelle, Artikel, Text,
Lehrmittel oder das Lesen. Ersatz: «notieren Sie die Absatznummer / die Stelle»,
«schreiben Sie das Stichwort heraus», «halten Sie die Seite fest». **Erlaubt** bleibt das
Markieren im **eigenen** Produkt (Einträge der Landkarte mit Symbol, Posten im eigenen
Budget, Zielkonflikt in der eigenen Übersicht). Karten der Kartei, die auch andere
Formate speisen, werden nicht umgeschrieben: Die Kurzform trägt die Heft-12-Fassung
(`kurz.schritte`, `kurz.beispiel`) und optional `kurz.merk` bzw. `kurz.lesen` statt
`merk` bzw. `lesen`; das Beispiel der Einheit (`kurz_beispiel`, `methoden_ref_rezeption.beispiel`)
gilt ebenfalls. Prüfung: `check-v42` (`ERR_V42_MARKIEREN`, Wortliste markier / unterstreich /
anstreich / hervorheb im selben Satz wie Quelle, Artikel, Text, Lehrmittel, lesen, Beitrag,
Absatz, Abschnitt, Kapitel, Stelle, Seite; Sätze, die das eigene Produkt nennen — Zielkonflikt,
Landkarte, Budget, Übersicht, Eintrag, Posten, Legende, Symbol, Plakat, Skizze, «eigen» — gelten
nicht als Verstoss).

**Kasten «Stimmen aus der Klasse» (optional, Pilot, Entscheid Pietro 03.12.2026; seit
03.12.2026 an jeder Leitfrage und Teilfrage).**
Ein Feld `stimmen` an LF1, LF2, LF4 oder an LF3 (= Frage c) bzw. `fragen_stimmen[i]` (Frage a), b))
setzt unter die Hilfen (S. 2–6) zwei bis drei kurze Aussagen Gleichaltriger, je mit «stimmt» / «stimmt nicht» und «weil …» —
Edutainment, Vorwissen aktivieren, Mehrdeutigkeit (SK11). Form `chat` (Gruppenchat) oder
`sprechblasen`; die Lösung steht je Aussage als `loesung { stimmt, warum }` und erscheint nur
in den Lösungen der Lehrperson. Felder, Budgets, Platzbedarf: `references/datenvertrag.md` §13.8.
Wann der Kasten gesetzt wird:

- **Nur, wo `messen-v42` Reserve zeigt** (das Panel samt Kasten darf die Seite nicht über die Karte hinaus füllen: der Kasten misst 43 mm mit zwei, 65–94 mm mit drei Aussagen); er ersetzt nie eine Hilfe und verdrängt nie die Karte. Nach dem Setzen messen: kein Überlauf, 11 Seiten.
- **Eine Fehlvorstellung pro Kasten**: eine typische Verwechslung zum Inhalt der Seite bzw. der Teilfrage (nicht «Falle» ohne Bezug), die anderen Aussagen stimmen. Die Fehlvorstellung steht nicht zuerst. Bei Teilfragen a), b), c) gilt das je Kasten.
- **Keine Vorwegnahme** (Gegenleser 03.12.2026): Stimmen nehmen die Antwort der Frage nicht vorweg; Aussage zur Frage, nicht eine ihrer Antworten. «Fertig, wenn» deckt a)/b)/c) ab, nicht nur den Haupttext.
- **Fachlich gedeckt**: jede Aussage und ihr `warum` lassen sich am Kapitel bzw. an der Quelle der Einheit belegen (Seite, Absatz, Zeitmarke in der Lösung der Frage); keine erfundenen Fakten, keine Zahlen, die weder im Lehrmittel noch in der Quelle stehen.
- **Gleichaltrige, B1**: Vorname oder Kürzel einer erfundenen Person, kein echter Name von Lernenden, Aussage ≤ 80 Zeichen, Alltagssprache der Altersgruppe; die Anweisung des Renderers steht in der Sie-Form.
- Die Aussage prüft das Wissen **dieser Seite**, die Lösung (`warum`) nennt, was gilt, ohne den Lehrmittel-Text zu kopieren. Höchstens ein Kasten je Panel; die Zahl der Kästen je Heft richtet sich nach dem leeren Platz der Panels (nächster Absatz).

**Leerraum im Hilfen-Panel füllen** (Entscheid Pietro 03.12.2026). Das Panel streckt sich mit dem Schreibfeld; unten bleibt grauer Platz, wo wenig Hilfen stehen. Ziel: **kein Panel mit mehr als etwa 25 mm leerer Fläche unten.** Reihenfolge: (a) wo inhaltlich sinnvoll, «Stimmen aus der Klasse» an der Leitfrage bzw. Teilfrage ergänzen; (b) sonst den Baustein **«Fertig, wenn …»** (`fertig_wenn`, `fragen_fertig_wenn[i]`): zwei bis drei prüfbare Häkchen-Punkte zur Antwort («drei Wege genannt», «je eine Absatznummer»), ≤ 60 Zeichen, ganz unten im Panel. Wörter zur Quelle (S. 4) stehen im Panel von Frage a), nicht mehr als eigener Kasten darüber. Messen mit `messen-v42` (Überlauf) und dem freien Platz je Panel (Unterkante des letzten Panelinhalts bis Panelende); Panels unter 25 mm brauchen nichts.

**Layout der Leitfrage und der Karte (Entscheid Pietro 03.12.2026).** Auf S. 2–6 steht die Frage
(LF-Nummer bzw. a)/b)/c), Fundzeile) **über die volle Breite**; darunter eine Zeile mit zwei gleich
hohen Spalten: links das Schreibfeld (Karo oder Fundzeilen, auf S. 6 mit der Denkhilfe in Fundzeilen darüber),
rechts das **Hilfen-Panel** (helle neutrale Fläche mit Kontur, 80 mm bzw. 46 %, mit allen Hilfen der
Frage inkl. «Stimmen aus der Klasse» und «Fertig, wenn …»). Das Panel bestimmt die Höhe, das Feld streckt sich mit. Die
**Methodenkarte** unten zeigt mehr aus der Kartei, Auswahl in `karteInhalt` (`v42-profil.ts`), Umfang je
Seite in `KARTE_UMFANG` (S. 2, 4, 6 `knapp`, S. 3 `mittel`, S. 8 `voll`, mit `messen-v42` gemessen; die Schlüssel im Code tragen noch die Zählung vor Fassung 5: 3, 5, 7 · 4 · 9):
Schritte mit Erklärung, Beispiel, typischer Fehler (`fehler`), Merksatz (`merk`), bei Lehrmittel-Karten
`lesen`, dazu `tun`. **Eine Karte braucht dafür** `kurz` (Pflicht), und je vollständiger sie ist, desto
mehr zeigt sie: `hko-…`-Karten haben alles; Lehrmittel-Karten (`lm-…`) haben meist nur `kurz`, `lesen`
und `merk` — ein fehlendes Feld bleibt einfach weg (kein Fehlercode). Die Kartei schreibt nur der Orchestrator.

**Kein «Vorgriff auf den KN».** Die Hefte bereiten auf den KN vor, legen aber
keine Lehrperson auf unseren KN fest: Die Feedback-Kriterien eines Hefts
(`stufen`, `indikator_produkt`) nennen nur Begriffe, die das Heft selbst übt
(R-KN3, `ERR_KOH_KN3`). Bestehende Einheiten umbauen:
[references/umbau.md](references/umbau.md) (8→12 und Altbestand→12).

**Inhalte aus Chats und Feeds der Lernenden nur ohne Namen von Personen** (Entscheid Pietro
03.12.2026). Wo ein Heft Lernende auffordert, Inhalte aus ihrem Feed oder Chat zu übernehmen (Protokoll,
Liste, Tabelle), steht in der Aufgabe oder der Hilfe «ohne Namen von Personen»; Beispiele, Beispielbild
und Lösungsbild nennen die Herkunft nur als «Gruppenchat», «Konto, dem ich folge» o. ä., nie als Namen.
Aussagen im Kasten «Stimmen aus der Klasse» tragen erfundene Vornamen, nie echte.

Das **8-Seiten-Heft** bleibt beschrieben — für den Bestand ohne `heft_form`
und als Abgrenzung — und ist für **EBA immer** die Form. Wo die References
Seiten nennen, steht der Plan von Heft 12 vorn und der Bestand in Klammern.

**Fünf Regeln aus der Kohärenzprüfung** (PROJEKT.md §7), Teil jedes Laufs:

| Regel | Inhalt | Wo |
|---|---|---|
| R-KN1 Abdeckung | Jeder Inhalt, jede Rechnung und Form, die der KN verlangt, hat eine Leitfrage oder einen Schritt in A oder B; `kn_aktivierung` behauptet keine Übung, die fehlt | Bauplan-Tabelle «KN-Anforderung → Ort in A/B» (`phase-1-bauplan.md` §3.15), `phase-2-3-prinzip-kn.md`, Gegenleser §4.5 |
| R-KN2 Fachgespräch | Bietet der KN ein Fachgespräch an, übt mindestens ein Heft das Antworten auf Rückfragen | `phase-4-heft-kern.md` §6, Gegenleser §4.5 |
| R-KN3 Begriffe | Die Feedback-Kriterien des Hefts messen das Heft-Produkt mit Heft-Begriffen: jeder Stufenbegriff kommt im Heft vor. Kein «Vorgriff auf den KN»; der KN bleibt eigenständig, Lehrpersonen können eigene KN machen | `phase-4-heft-kern.md` §7, Tor: `ERR_KOH_KN3` |
| R-INT Rollen | Jede Interaktion mündlich gibt beiden Rollen einen Auftrag | `phase-4-heft-kern.md` §6, `phase-5-spuren.md` §14, Gegenleser §4.5 |
| R-SPF Spannungsfeld | Spannungsfeld auf `prinzip.mindmap_zentrum_kurz` zurückführbar und im Heft sichtbar verbunden; Stufen bewerten nur, was das Produkt verlangt | `phase-1-bauplan.md` §3.16, `phase-4-heft-kern.md` §4, Tor: `ERR_KOH_SPF`, Gegenleser §4.5 (Sinn) |

**Drei Regeln zum Fallbezug** (Entscheid Pietro 05.12.2026, Audit «Leitfragen gegen Situation»), für neue Einheiten **und** jede Anpassung:

| Regel | Inhalt | Wo |
|---|---|---|
| R-FALL Fallbezug | «Eigener Fall» = Fall von S. 1 (sofern nicht ausdrücklich «aus Ihrem Alltag»). Was nur S. 1 kennt, heisst «auf S. 1», «im Fall», «die Person im Fall» — nie «Ihr/Ihre <Fall-Ding>»; echte eigene Beispiele tragen eine Marke | `phase-4-heft-kern.md` §4.1, `phase-5-spuren.md` §5/§7, Warnung `WARN_FALL_POSSESSIV` |
| R-INVENTAR Inventar | Zahlen, Namen, Dokumente und Werkzeuge in Frage und Lösung stehen in S. 1, Lehrmittel-Abschnitt, Quellenausschnitt oder früherer LF; Annahmen «Annahme:»; kein Dokument, das das Heft nicht druckt; Werkzeug nur mit Zulassungs-/Ersatzhinweis; optional `braucht[]` je LF | `phase-1-bauplan.md` §3.17, `phase-4-heft-kern.md` §4.1, `datenvertrag.md` §2.3, Warnungen `WARN_FALL_ZAHL_FREMD`, `WARN_FALL_DOKUMENT_FEHLT`, `WARN_LF_WERKZEUG`, `WARN_LF_BRAUCHT_FORM` (`scripts/lib/fallbezug.mjs`; Liste `node scripts/fallbezug-warnungen.mjs`) |
| R-PROBE-FRAGE Probe | Fragen-Probe je Heft und Spur: «lösbar / braucht Zusatz / Fall fehlt», Transplantationstest, jede Hälfte der Leitfrage hat eine LF, O3 (a) neben die Lösungszeile) | `gegenleser.md` §4.6, `phase-9-tor.md` §0 |

## EBA-Profil — vor Phase 0 lesen

Bei `EBA_2J` gilt [references/eba-profil.md](references/eba-profil.md) für
alle Phasen, Datenvertrag, Audits und Vorlagen. Es ersetzt die dort benannten
EFZ-Regeln zu vier Leitfragen, zwei Spuren, Lehrmittel, Netz und Arbeitsfläche.
EBA nutzt `assets/eba-*-template.*` und erzeugt zusätzlich `dossier.json`.
Formreferenz: `src/data/einheiten/1.1.1_lehrvertrag_orientieren_v42/`.
Inhalte nie kopieren. EBA bleibt beim 8-Seiten-Heft; Heft 12 gilt nicht. Die alte EBA-Skill ist veraltet und wird nicht ausgeführt.

## 0. Leitprinzip — einheitlich im Gerüst, frei in Modus, Kompetenz und Produkt

Jede Einheit hat **dasselbe Gerüst** (zwei Hefte mit elf Seiten — EBA und
Bestand: acht —, Kern und Spuren, vier Leitfragen mit fester Funktion, Kriterien im Wortlaut des KN,
Begriffsnetz aus dem Glossar, gemeinsamer Auftrag, KN, Begleiter, Lösungen,
Benennung, Sprache). **Hergeleitet** wird je Einheit aus Lehrplan und Prinzip:
die **Sprachmodi** je Heft und des Auftrags (auch Interaktion, mündlich,
audiovisuell), die **Schlüsselkompetenzen** und ihre Verteilung, **Typ und
Format der Handlungsprodukte** — dazu Quellentyp, Fragen a) und b) von LF3,
Karten je Leitfrage, Pol-Typ, Lebensbereiche, Sozialform.

Was fest ist und was woraus hergeleitet wird, steht Zeile für Zeile in
`references/kohaerenz.md`. Kein hergeleiteter Wert kommt aus der Gold-Einheit
oder aus einem Skelett. Eine Einheit, die wieder Karte, Budget,
Entscheidungsblatt und Sprachnachricht liefert, obwohl ihre Kompetenzen etwas
anderes verlangen, ist falsch — auch wenn das Tor grün ist.

## 1. Was gilt, wenn zwei Vorgaben sich widersprechen

1. `docs/upgrade-v4.2/ENTSCHEIDE.md` (E1 ff.)
2. die Skripte `scripts/check-v42.mjs`, `scripts/check-all.mjs`,
   `scripts/check-einheiten.mjs`, `scripts/check-lf-loesung.mjs` — was sie
   verlangen, gilt, auch gegen Prosa
3. `src/lib/einheiten/types.ts` (Feldnamen) und die Form der Gold-Einheit
4. diese Skill und ihre References
5. `docs/upgrade-v4.2/01_Leitfaden_v4.2.md` (Didaktik; an mehreren Stellen von
   E16–E19 überholt — siehe `references/datenvertrag.md`)

Die Templates unter `assets/` sind **Skelette**, keine Wahrheit: Steht im
Template etwas anderes als im Datenvertrag, gilt der Datenvertrag.

**Jede neue E-Nummer wird in derselben Session in die Skill eingearbeitet.**
ENTSCHEIDE bleibt oben. Aber «gilt vor dem Text der Skill, noch nicht
nachgeführt» ist kein zulässiger Zustand mehr: Wer einen Entscheid einträgt,
der eine Regel der Skill ändert, ändert im selben Zug `SKILL.md` und die
betroffenen References und nennt sie im Eintrag. Findet ein Lauf trotzdem
einen Widerspruch zwischen ENTSCHEIDE und Skill, gilt ENTSCHEIDE, und der
Widerspruch steht im Bericht unter «Offen» (Kürzel S).

**Ein Prompt trägt keine Regeln.** Er nennt, welcher Bauplan an der Reihe ist;
wie gearbeitet wird, steht hier. Steht in einem Prompt etwas anderes als in
der Skill, gilt die Skill.

(Herkunft: E30 stand vom 04. bis 07.10.2026 «noch nicht nachgeführt» in
ENTSCHEIDE, und ein Lauf ohne den Schleifen-Prompt arbeitete nach altem Stand —
Rückblick `docs/upgrade-v4.2/RUECKBLICK-produktion-2026-10-06.md` §3 Nr. 3;
ENTSCHEIDE E34.)

## 2. Dateien, die entstehen

```
src/data/einheiten/<ordner>/
  prinzip.json  kn.json  herausforderung_A.json  herausforderung_B.json
  set.json      begleiter.md
src/data/quellen/q-<n><a|b>-{pflicht,pflicht-ersatz,vertiefung-1,vertiefung-2}.json   (nur Medien-Spur)
src/data/methoden/<id>.json            (nur wenn eine neue Karte nötig ist — selten)
docs/cloud-run/bauplaene/<ordner>.md   (der Bauplan)
docs/cloud-run/laeufe/<JJJJ-MM-TT>-<ordner>[-<k>]/   (BERICHT.md, check-all.txt, messung.txt, fünf Protokolle *-check.txt)
D:\OS\_lab\quellen-archiv\bbw-hko\<quellen-id>\   (Volltexte — NIE im Repo)
D:\OS\_lab\quellen-archiv\bbw-hko\_pruefung\<ordner>\   (Beleg-Dateien der Audits: belege.json, fakten.json, fall.json, probe.json — NIE im Repo)
```

Der Laufordner trägt den vollen Ordnernamen; ein weiterer Lauf derselben
Einheit am selben Tag bekommt `-2`, `-3` (`<k>`). Den Namen nennt
`node scripts/check-namen.mjs --vor <ordner>` (`references/ableitungsregeln.md`
§10.1; ENTSCHEIDE E35).

Sonst wird nichts geschrieben. `src/data/einheiten.index.json` schreibt
`npm run build:einheiten-index`, nie die Skill von Hand.

## 3. Start und Betriebsarten

### Drei Starts, ein Ablauf

| Start | Auslöser | |
|---|---|---|
| **Einzelstart** | ein Satz im Gespräch: «Erzeuge mit der Skill die Einheit aus Bauplan `<ordner>`» — oder Lehrgang und Kompetenz, wenn es noch keinen Bauplan gibt | am Schluss Dev-Server und Stopp vor der Freigabe |
| **Schleife** | `docs/cloud-run/prompts/alle-bauplaene-seriell.md` — wählt den nächsten freigegebenen Bauplan | eine Einheit je Durchgang; kein Dev-Server, kein Warten |
| **Abschluss** | der Aufruf nennt einen vorhandenen Ordner mit `"entwurf"`, der bis zur Freigabe gebracht werden soll | beginnt beim Bestand, dann ab dem Tor |
| **Umbau auf Heft 12** | der Aufruf nennt einen vorhandenen EFZ-Ordner, der auf elf Seiten umgestellt wird | `references/umbau.md`: Weg 1 (8→12) baut die genannten Felder um, Weg 2 (Altbestand→12) ist ein Neubau über den normalen Lauf |

Jeder Start führt **denselben Ablauf mit denselben Rollen** aus:
`references/lauf.md`. Lies sie, sobald ein freigegebener Bauplan vorliegt —
vor Phase 2 und bevor ein Subagent startet. Kein Start lässt die Messung in
der Schreibphase, das Fakten-Audit oder Phase 10 aus, und jeder endet mit
demselben Commit-Umfang (der Bauplan gehört dazu). (Herkunft: Rückblick §3
Nr. 3; ENTSCHEIDE E34.)

### Zwei Betriebsarten

| | **Mit Bauplan-Stopp** (lokal mit Pietro, es gibt noch keinen freigegebenen Bauplan) | **Auto** (der Bauplan ist freigegeben) |
|---|---|---|
| Auslöser | Pietro nennt Lehrgang und Kompetenz, es gibt keinen freigegebenen Bauplan | `docs/cloud-run/bauplaene/<ordner>.md` trägt «Freigabe: freigegeben am …», oder der Aufruf kommt aus `docs/cloud-run/RUN.md` |
| Stopp vor der Erzeugung | **genau einer**: der fertige Bauplan (mit Quellen und Fakten) wird vorgelegt; weiter erst auf «ok» oder Korrektur | **keiner** |
| Quellensuche (Phase Q) | ja, lokal mit Netz | nein — es gilt, was der Bauplan in §7 nennt und was als Karte **und** Archivtext vorliegt |
| fehlt etwas | nachfragen ist erlaubt, aber nur gebündelt im Bauplan-Stopp | Regel aus `references/auto-modus.md`; Entscheid in den Bericht |
| Stopp vor der Freigabe (Phase 10) | ja | Einzelstart und Abschluss: ja · Schleife: die Vorlage steht im Bericht, es wird nicht gewartet |

Nach der Freigabe des Bauplans gilt immer der Auto-Modus, auch wenn Pietro im
Gespräch ist. Ausserhalb der zwei Stopps — Bauplan und Freigabe — wird nie
gefragt. Was früher ein Stopp war
(Versprechen wählen, Herausforderungen wählen, Hybrid-Fall freigeben,
`knoten_ref` über drei Seiten, Sekundär-Kompetenzen), ist ein Abschnitt des
Bauplans mit **einer** empfohlenen Variante und höchstens zwei genannten
Alternativen.

**Eingabe, bevor irgendetwas beginnt:** Lehrgang (`EBA_2J`, `EFZ_3J` oder `EFZ_4J`) und
Kompetenznummer. Fehlt der Lehrgang, ist das die einzige Rückfrage vor Phase 0
— eine Nummer `X.Y.Z` bedeutet in 3J und 4J nicht dasselbe.

## 4. Phasen

Jede Phase hat eine Reference. **Lies die Reference der Phase, bevor du sie
ausführst, und `references/datenvertrag.md` vor der ersten Datei.** Die
Reihenfolge ist eine Abhängigkeitsfolge und wird nicht umgestellt.

| # | Phase | Ergebnis | Reference | Skelett |
|---|---|---|---|---|
| 0 | **Verortung** | Kompetenz, Lebensbezug, Kapitel am Text geprüft, zulässige Spuren je Heft, Ordnername und IDs | `references/phase-0-verortung.md` | — |
| 1 | **Bauplan** | `docs/cloud-run/bauplaene/<ordner>.md`, alle Entscheide mit Empfehlung; Pflichttabelle «KN-Anforderung → Ort in A/B» (R-KN1, R-KN2); §10 «Fakten»: jede Rechts- und Sachaussage mit Primärquelle | `references/phase-1-bauplan.md` | `docs/cloud-run/bauplaene/_VORLAGE.md` |
| Q | **Quellen** (nur lokal, nur für Hefte mit Medien-Spur) | Karten in `src/data/quellen/`, Volltexte im Archiv, Bauplan §7 gefüllt | `references/phase-q-quellen.md` | `assets/quelle-template.json` |
| — | **STOPP: Freigabe des Bauplans** (entfällt im Auto-Modus) | | | |
| 2 | **Prinzip** | `prinzip.json` | `references/phase-2-3-prinzip-kn.md` | `assets/prinzip-template.json` |
| 3 | **KN** | `kn.json` — vor den Heften, weil `rubrik_shared` die Feedback-Kriterien liefert; jede Aufgabe nur mit Gegenstück im Heft | `references/phase-2-3-prinzip-kn.md` | `assets/kn-template.json` |
| 4 | **Heft-Kern** je Heft | `heft_form`, Situation, Spannungsfeld mit Bezug zum Zentrum, LF1 mit Wörtern, LF2 mit Lösung, Produkt, Schritte mit Fundstelle, Kriterien, Karten zu LF1, LF2 und Produkt, `methoden` | `references/phase-4-heft-kern.md` | `assets/herausforderung-template.json` |
| 5 | **Spuren** je Heft | LF3 (Fragen a)–c), kein Raster) und LF4 je Spur **mit** Lösung an der Quelle, Kasten S. 6, Quellenbindung bzw. Lehrmittel-Abschnitt, Wörter zur Quelle (mit Medien), Brücke, Karten zu LF3 und LF4 | `references/phase-5-spuren.md` | (im Heft-Skelett) |
| 6 | **Abschluss und Bilder** je Heft | Begriffsnetz, Abschluss mit Lösung, Checkliste, Übersicht, Beispielbild, Lösungsbild | `references/phase-6-abschluss.md` | (im Heft-Skelett) |
| 7 | **Set** | `set.json`: Glossar, gemeinsamer Auftrag mit `heft_bezug`, Wochenplan, `status: "entwurf"` | `references/phase-7-set.md` | `assets/set-template.json` |
| 8 | **Begleiter** | `begleiter.md`; die Marker füllt `scripts/begleiter-marker.mjs` der Skill, nie die Hand | `references/phase-8-begleiter.md` | `assets/begleiter-template.md` |
| 9 | **Tor und Bericht** | Tor im ersten Durchgang grün, Messung aller Dokumente ohne Überlauf; danach Gegenleser und die drei Audits — Lösungs-Audit (blind, `belege.json`), Fakten-Audit (`fakten.json`), Lösbarkeitsprobe (`probe.json`); Bericht begonnen | `references/phase-9-tor.md`, `references/gegenleser.md`, `references/audits.md` | `assets/bericht-template.md` |
| 10 | **Abschluss vor der Freigabe** | offene Befunde abgearbeitet, Fakten-Audit abgeschlossen, Zahlen geprüft, erneut gelesen und erneut auditiert nach der letzten Änderung, Tor im zweiten Durchgang GRUEN (mit Belegen, Fakten, Probe), Gegenhör-Liste für Pietro erzeugt, **ein Commit** — dann **STOPP: Vorlage zur Freigabe**; freigegeben wird nur auf Pietros «ok» | `references/phase-10-abschluss.md` | (im Bericht-Gerüst) |

Querschnitt, für jede Phase: `references/kohaerenz.md` (fest gegen hergeleitet,
Abdeckungstabelle, Vergleich mit Gold), `references/datenvertrag.md` (jedes
Feld, Budget, Regel), `references/sprache.md` (Anrede, Umlaute, Fall-Begriffe),
`references/nrlp-lehrmittel-crosswalk.md`, `references/sprachmodus-ids.md`,
`references/ableitungsregeln.md` (Ordner, IDs, Kurzlink, Quellen-IDs — E21),
`references/auto-modus.md` (Regel für jeden früheren Stopp, Verhalten bei
fehlender Voraussetzung — E23), `references/lauf.md` (Start, Rollen und
Modelle, Vorprüfung, Reihenfolge, Messung, Abbruch, Commit — E34),
`references/karten.md` (Methoden- und Quellenkarten: ändern oder neu anlegen,
`scripts/karten.mjs`, Vermerk — E36; Karte je Leitfrage und Kurzform `kurz`
im Heft 12 — §7), `references/umbau.md` (bestehende EFZ-Einheiten auf Heft 12
umstellen: 8→12 und Altbestand→12), `references/belege.md` (Beleg-Dateien
ausserhalb des Repos: Ort, Form, Lösungsfelder und Hash, die Skripte, die sie
prüfen — E38), `references/audits.md` (Lösungs-Audit, Fakten-Audit,
Lösbarkeitsprobe als Auftragsvorlagen; `scripts/audit-paket.mjs`; Karten-Audit
— E38). Gegen Vererbung (E38, Stufe D): `scripts/check-skelette.mjs` prüft die
Vorlagen unter `assets/` und die Auftragsvorlagen im Tor (Zeile «Skelette»),
`scripts/gleiche-stelle.mjs` sucht eine gefundene Fehlerform in allen
Einheiten (`references/phase-9-tor.md` §5), `herkunft.json` hält fest, woraus
eine Einheit abgeleitet ist (`references/belege.md` §8), und der Start-Riegel
steht in `references/lauf.md` §3 Zeile 9.

### Wer was tut

Ab Phase 2 arbeitet die Skill mit Rollen; vollständig in
`references/lauf.md` §2–§5. In Kürze:

| Rolle | Modell | Aufgabe |
|---|---|---|
| Orchestrator | Opus | Vorprüfung, Phasen 2–3, eine vom Bauplan verlangte neue Methodenkarte, alle Aufträge, Index, Marker-Skript nach Phase 8, Tor, Bericht, Commit — nur er |
| Executor A ∥ Executor B | Opus | je ein Heft (Phasen 4–6), gleichzeitig; **jeder misst sein Heft selbst, bevor er abgibt**, und schreibt die erfundenen Fallzahlen seines Hefts als `fall.<A\|B>.json` |
| Executor Set → Executor Begleiter | Opus | Phase 7 (mit `fall.auftrag.json`), dann Phase 8, nacheinander; der Executor Begleiter füllt am Ende einmal die Marker mit dem Skript |
| Gegenleser | Sonnet | Lernende, Bogen-Leser, Sweep — alle gleichzeitig, nur lesend; die Lernenden geben ihr Produkt als Datei ab |
| Lösungs-Audit | Opus | je Heft und Spur und für den Auftrag: **blind lösen, dann vergleichen**, Ergebnis `belege.json` (`references/audits.md` §2) |
| Fakten-Audit | Opus, mit Netz | jede Rechts- und Sachaussage an Gesetz und Amt, Ergebnis `fakten.json` (`references/audits.md` §3) |
| Lösbarkeitsprobe | Sonnet | bewertet das Produkt eines Lernenden-Gegenlesers mit Kriterien und Lösungsbild, Ergebnis `probe.json` (`references/audits.md` §4) |

Die Audits beginnen nach dem ersten grünen Tor; jede Änderung einer Lösung
macht ihre Belegzeile ungültig (Hash), und nur dieses Feld wird neu geprüft.
Die Beleg-Dateien liegen ausserhalb des Repos; im Repo liegt nur das Protokoll
der Prüfskripte. (Herkunft: Rückblick §5.1–§5.3; ENTSCHEIDE E38.)

Eine Session je Arbeitsbaum, eine Einheit je Session-Durchgang, kein
`git worktree`, kein `npm ci`, kein Branchwechsel.

### Prüfen während des Schreibens

Budgets gelten hart: `.a4-page` schneidet still ab. Darum nach **jeder**
geschriebenen oder geänderten Datei ab Phase 4:

```
node scripts/check-v42.mjs <ordner>
```

Solange Dateien und spätere Phasen noch fehlen, meldet das Skript dafür
Befunde, die erwartet sind (`ERR_V42_DATEI`, und bis Phase 6 bzw. 7 die
Regeln zu Spuren, Begriffsnetz, Produktbild, Lösungen und Glossar — die Liste
steht in `references/phase-4-heft-kern.md`). Jeder Befund zu einem Feld, das
die laufende Phase schon geschrieben hat, wird sofort behoben, nicht gesammelt.
Bis `set.json` steht, zählt bei `check-einheiten` die Befundliste, nicht der
Exit-Code. Zeichen zählen, nicht schätzen.

**Zeichenbudget ist nicht Seitenhöhe.** In 11 von 13 Läufen lief eine Seite
über, obwohl `check-all` grün war. Darum misst jeder Executor sein Heft und
sein Dokument «Lösungen» selbst, bevor er abgibt, in einem eigenen
Temp-Ordner:

```
node scripts/export-v42.mjs <ordner> --out <eigener-temp-ordner>
node scripts/messen-v42.mjs <eigener-temp-ordner>
```

Einzelheiten und der Weg, wenn der Export nicht läuft:
`references/lauf.md` §6. (Herkunft: Rückblick §4 Zeile 1, §5.2.)

## 5. Regeln, die in jeder Phase gelten

1. **Kein Push, kein Deploy, kein Merge nach `main`.** Kein `status`-Wechsel.
   `set.json` trägt exakt `"status": "entwurf"` — bis zum Freigabeschritt
   (`references/phase-10-abschluss.md` §8), und der läuft nur auf Pietros
   ausdrückliches «ok» (E32).
2. **Das Repo ist öffentlich.** Kein Lehrmitteltext, kein Transkript, kein
   Artikeltext in irgendeiner Datei des Repos — auch nicht im Bauplan, im
   Bericht oder als Beispiel. Eigene Formulierung plus Kapitel und Seite als
   Verweis. Volltexte liegen nur im Archiv ausserhalb des Repos.
3. **Nur belegte Aussagen.** Fachaussagen, Zahlen, Seiten und Rechtsstände nur
   aus dem Lehrmittelkapitel (`material/_lehrmittel/`), dem nRLP-Datensatz des
   Lehrgangs und dem Archivtext einer Quelle, deren Karte vorliegt. Nichts aus
   dem Gedächtnis. Was sich nicht belegen lässt, entfällt und steht im Bericht.
   **Rechts- und Sachaussagen über die Welt** (Artikelnummer, Frist, Betrag,
   Datum, «Stand …») brauchen zusätzlich eine Primärquelle — Gesetz oder Amt —
   mit URL und Abrufdatum: vor dem Schreiben im Bauplan §10, nach dem Schreiben
   im Fakten-Audit (Phase 10). Die Erzeugung zitiert nur aus §10 (Rückblick
   §4, §5.2). Übergang: Trägt ein Bauplan keinen §10 (freigegeben vor dem
   07.10.2026), wird nur aus Lehrmittel, Datensatz und Archivtext geschrieben,
   und das Fakten-Audit beginnt bei null (`references/lauf.md` §3).
   Zahlen einer Situation (Lohn, Preis) sind erfundene Fallzahlen und als
   solche erlaubt; Zahlen über die Welt nicht.
4. **Keine erfundene Quelle.** Medien-Spur nur mit Karte **und** Volltext im
   Archiv. Fehlt eines: nur `ohne_medien` für dieses Heft, Meldung im Bericht.
5. **Lösung mit der Frage.** Jede Leitfrage, jede Frage a) und b) von LF3
   (Bestand: jede Rasterzeile und jeder Befund) und jede Vertiefung bekommt
   ihre Lösung in derselben Phase, mit Fundstelle
   (Seite, Absatz, Zeitmarke). Lässt sich kein Erwartungshorizont mit
   Fundstelle schreiben, ist die Frage falsch gestellt und wird umformuliert.
   Was eine Lösung selbst folgert — was weder in der Quelle noch im Lehrmittel
   steht —, kennzeichnet sie im selben Feld als Fallüberlegung oder Deutung
   (Wortliste: `references/sprache.md` §7.4); das Lösungs-Audit und
   `check-belege` prüfen es (Rückblick §4, §5.3 Nr. 4; E38).
6. **Quelle vor Frage.** LF3, LF4 und die Vertiefungsfragen der Medien-Spur
   werden erst formuliert, wenn die Quelle gewählt und gelesen ist; LF3 ohne
   Medien erst, wenn am Kapiteltext geprüft ist, was auf den Seiten steht.
7. **Kern einmal, Spuren nur das Abweichende.** Situation, LF1, LF2, Produkt,
   Kriterien, Begriffsnetz und Abschluss stehen genau einmal. `spuren.*` trägt
   LF3, LF4, `quellen`, `kasten_s4`, `methoden_ref_rezeption`, `scaffold_90`,
   im Heft 12 dazu `karten` (`lf3`, `lf4`), `bruecke`, `fundstellen` und (nur
   mit Medien) `woerter_quelle`.
   Der Kern darf nichts voraussetzen, was nur eine Spur liefert.
7a. **Herleiten und Abdeckung prüfen.** Jede Phase, die Sprachmodi, SK oder ein
   Produkt festlegt, nennt die Herleitung und füllt ihre Zeile der
   Abdeckungstabelle (`references/kohaerenz.md` §3). Der gemeinsame Auftrag
   trägt immer `produkte` (zwei Einträge, Form `flaeche` oder `spur` —
   ENTSCHEIDE E25); das Produktbild nimmt die Blockart, die zum Produkttyp
   passt: Liste, Tabelle, Fliesstext oder Wechselrede (E26) — oder eine der
   grafischen Arten Landkarte (`netz`), Balken (`balken`), Waage (`waage`),
   Ablauf (`ablauf`), die der Renderer selbst zeichnet. Welche Art zu welchem
   Produkt passt, Datenformat und Regeln: `references/produktbild.md`.
8. **KN-Wortlaut.** `feedback_kriterien` (Hefte: je 2 = 1 SuK + 1 Ges; Auftrag:
   alle 4) tragen Name, Dimension und die vier Stufen zeichengenau aus
   `kn.rubrik_shared`. Eigener Text ist nur `indikator_produkt`.
9. **Der Fall des KN bleibt dem KN.** Gegenstand, Beteiligte und Lebensbereich
   der Hybrid-Situation kommen in keinem Heft, keiner Quelle (im genannten
   Ausschnitt), im Auftrag und im Glossar vor. Lebensbereiche von A, B,
   Auftrag und KN sind paarweise verschieden.
10. **Unumkehrbares nach Regel.** Ordnername, IDs, Kurzlink und Quellen-IDs
    nach `references/ableitungsregeln.md` — ableiten, nicht fragen, nie eine
    vorhandene Einheit oder bestehende Karte überschreiben (an einer eigenen
    Quellenkarte sind einzelne Felder korrigierbar: `references/lauf.md` §10).
11. **Sprache.** Schweizer Hochdeutsch, kein «ß», echte Umlaute. Situationen in
    Ich-Form, Aufträge an Lernende in Sie-Form, Begleiter in Du-Form, neutrale
    Persona (wörtlich wie im Skelett). Im Heft keine Woche, keine Lektion,
    keine Unterrichtszeit in Minuten (die Dauer eines Produkts — «Statement
    von zwei Minuten» — ist erlaubt), kein Wort «Spur», «Pflichtquelle»
    heisst «Quelle»; im Heft 12 kein «Raster», keine «Beispielzeile», ohne
    Medien «Lehrmittel» statt «Buch»; auf dem
    Auftragsbogen keine Vorgabe an die Lehrperson. Einzelheiten:
    `references/sprache.md`.
12. **Scope.** Nicht anfassen: `src/lib/`, `src/components/`, `src/styles/`,
    `src/pages/`, `scripts/`, jede bestehende Einheit, bestehende Methoden- und
    Quellenkarten (eigen ist nur die Quellenkarte, die allein diese noch nicht
    publizierte Einheit führt — `references/lauf.md` §10), andere Skills, `public/`, `supabase/`, `CLAUDE.md`. Zeigt
    sich ein Fehler in Renderer oder Skript: nicht reparieren, nicht umgehen
    (`--baseline` ist verboten) — in den Bericht, Einheit als nicht erzeugbar
    melden, wenn das Tor sonst nicht grün wird.
    **Karten — ändern oder neu:** Vor jeder Änderung an einer Methoden- oder
    Quellenkarte läuft `node scripts/karten.mjs darf <karten-id>`; Entscheid
    und Fall stehen im Bericht. Eine Karte, die eine publizierte oder
    archivierte Einheit führt, ändert gedruckte Hefte: Passt sie nicht,
    überschreibt die Einheit oder bekommt eine neue Karte; ein Fehler in der
    Karte wird nur mit Vermerk behoben — und nie im Auto-Modus, dort geht er
    in den Bericht («Offen», Kürzel S). Regel, Vermerk und Befehle:
    `references/karten.md` (ENTSCHEIDE E31 Nr. 3, E36). Das Tor prüft es mit
    (`check-all`, Zeile «Karten»).

## 6. Wenn eine Voraussetzung fehlt

Kurzfassung; vollständig in `references/auto-modus.md`.

| Es fehlt | Die Skill |
|---|---|
| Kapiteldatei unter `material/_lehrmittel/` | schreibt nichts, meldet «nicht erzeugbar» |
| Karte oder Archivtext für die Quelle eines Hefts | nur `ohne_medien` für dieses Heft |
| `ohne_medien` ist unzulässig (Kompetenz des Hefts verlangt Rezeption mündlich oder audiovisuell) **und** die Quelle fehlt | lokal: Phase Q zuerst; Auto: «nicht erzeugbar» |
| Transkript eines Audio- oder Videobeitrags | nicht als Quelle von LF3 verwendbar (Bestand: nicht als Quelle mit Raster) |
| Karte mit Kurzform `kurz` für eine Leitfrage (Heft 12) | eine vorhandene Karte mit `kurz` zuteilen; Vorschlag für Kurzform oder neue Karte in den Bericht («Offen», Kürzel S) — die Kartei schreibt nur der Orchestrator |
| Tor nach drei Reparaturrunden rot | Ordner und neue Karten nach `docs/cloud-run/laeufe/…/abgebrochen/` verschieben, nicht löschen (`references/lauf.md` §7); Grund in den Bericht |

## 7. Fertig ist die Einheit, wenn

1. `references/phase-9-tor.md` durchgelaufen ist: `check-all` im zweiten
   Durchgang GRUEN — darin `check-belege` (jedes Lösungsfeld mit gültiger
   Belegzeile, kein offener Befund der Lösbarkeitsprobe) und `check-fakten`
   (jede Aussage über die Welt belegt) —, Export und
   Messung ohne Überlauf und mit der richtigen Seitenzahl (Heft 12: 11 je Heft
   und Spur; bis 2 px auf der Seite mit Beispielbild hingenommen und gemeldet — E28),
   im Heft 12 dazu R-KN3 und R-SPF im Tor und der Kohärenz-Leser ohne offenen
   Befund (`references/phase-9-tor.md` §0),
   Bestand unverändert, Build Exit 0, Gegenleser nach der
   letzten Änderung. Bleibt nach drei Reparaturrunden nur ein Überlauf über
   2 px, ist das kein Abbruch: Die Einheit bleibt `"entwurf"`, der Punkt steht
   unter «Offen» (Kürzel E), und die Vorlage sagt «freigabereif: nein»
   (`references/phase-9-tor.md` §2);
2. `references/phase-10-abschluss.md` Schritte 1 bis 6 durchgelaufen sind:
   offene Befunde abgearbeitet, Fakten-Audit abgeschlossen, Zahlen geprüft,
   erneut gelesen und erneut auditiert, Tor und Messung nach der letzten
   Änderung, Gegenhör-Liste (`scripts/gegenhoeren.mjs`);
3. der Bericht im Laufordner liegt (`assets/bericht-template.md`) und nennt:
   Ordner, Tor-Ausgabe, Kapitel und Seiten, jede Quelle mit Prüfdatum, alle
   Entscheide, die sonst ein Mensch getroffen hätte, den Stand der drei Audits
   mit jeder Zeile, die nicht «stimmt» bzw. «belegt» heisst, und
   unter «Offen» alles, was nicht belegt, nicht geprüft oder nicht entschieden
   ist;
4. **ein Commit** «Einheit `<ordner>` (bbw-hko-heft-v42)» steht, mit Einheit,
   Quellenkarten, neuer Methodenkarte (falls Bauplan §9 sie verlangt hat),
   **Bauplan**, Laufordner und den zwei Index-Dateien — nach
   `node scripts/check-leck.mjs --staged` ohne Fehler und ohne Warnung
   (`references/lauf.md` §8). Kein Push.

Fertig heisst nicht freigegeben: Die Einheit bleibt `"entwurf"`, bis Pietro
auf die Vorlage zur Freigabe «ok» sagt (`references/phase-10-abschluss.md`
§7–§8).
