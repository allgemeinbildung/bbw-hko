# Phase 9 — Tor und Bericht

**EBA_2J:** Zuerst [eba-profil.md](eba-profil.md) lesen; dessen Abweichungen ersetzen die entsprechenden EFZ-Regeln dieser Reference.


Das Tor führt nur der Orchestrator aus, nie zwei Tore gleichzeitig im selben
Arbeitsbaum (`references/lauf.md` §5). Auf Phase 9 folgt in jedem Lauf
Phase 10 (`references/phase-10-abschluss.md`).

Eine Einheit ist erst fertig, wenn alles hier durchgelaufen ist. Befunde werden
**in den Daten** behoben — nie im Skript, nie über `--baseline`, nie durch
Weglassen eines Gates.

## 0. Heft 12 im Tor — was zusätzlich grün sein muss

Für jede Einheit mit `heft_form: "12"` (`references/datenvertrag.md` §13)
gelten im selben Tor diese Prüfungen; ohne sie ist die Einheit nicht fertig.
Sie laufen in `check-all` mit (Zeilen «Heft v4.x», «Zeiger», «Kohaerenz») und
in Schritt 6–7 unten.

| Regel | Prüfung | Code |
|---|---|---|
| **R-KN3** Begriffe | Ein Stufenbegriff aus `feedback_kriterien[].stufen`, der im Text des Hefts sonst nicht vorkommt, ist ein Befund: Heft-Kriterien nennen nur Begriffe, die das Heft übt (kein «Vorgriff auf den KN») | `ERR_KOH_KN3` (`check-kohaerenz`) |
| **R-SPF** Spannungsfeld | `mehrdeutigkeit.trade_off` oder `hint` teilt mindestens ein Inhaltswort mit `prinzip.mindmap_zentrum_kurz` | `ERR_KOH_SPF` (`check-kohaerenz`) |
| Kein Rasterrest (O10) | kein `raster`-Feld (auch leer), kein `raster_zeilen`, kein `befund`, kein «Raster»/«Beispielzeile» in LF3-Auftrag, Quellen-Auftrag oder `scaffold_90`, keine `hko-quelle-raster` in `methoden` oder `karten` — in beiden Spuren | `ERR_V42_RASTERREST` |
| Keine Tabelle als Antwortfeld (Entscheid 03.12.2026) | Heft 12: kein `fragen_leitfaden` (Ersatz `fragen_fundzeilen`), kein `raster`; die Denkhilfe wird als Fundzeilen gerendert | `ERR_V42_TABELLE`, `ERR_V42_RASTERREST` |
| `fragen_separat` («Auf einem separaten Blatt», Entscheid 03.12.2026) | Form, ≤ 2 Sätze, kein «markieren», nie zusammen mit `fragen_fundzeilen` derselben Frage; Warnung bei Fundzeilen > 3 × 3 | `ERR_V42_R1`, `WARN_V42_HILFE_ZUORDNUNG` |
| Kein Markieren von Quellen (Entscheid 03.12.2026) | Heft 12: kein «markieren / unterstreichen / anstreichen / hervorheben» im Satz mit Quelle, Artikel, Text, Lehrmittel, lesen … (Daten und angezeigte Kartenfassung); Markieren im eigenen Produkt bleibt erlaubt | `ERR_V42_MARKIEREN` |
| Heftform | `heft_form` in A und B gleich | `ERR_V42_HEFTFORM` |
| LF3 in Fragenform | `antwortform: "fragen"`, `anlass`, genau 2 `fragen`; ohne Medien `knoten_ref`, `abschnitt.{kap,seiten,thema}`, `auftrag`, kein `woerter_quelle`, keine Quellen | `ERR_V42_R1`, `ERR_V42_R3` |
| Lösung LF3 | Zeilen `a)`, `b)`, `c) Beispiel`, `Gut, wenn` | `ERR_V42_LOESUNG` |
| Karten | `lf1`, `lf2`, `produkt` im Kern, `lf3`, `lf4` je Spur; jede mit `kurz`, ≤ 50 Wörter | `ERR_V42_KARTE`, `ERR_V42_KARTE_KURZ` |
| Wörter | `woerter_lf1` 3–4, keines steht in LF1; `woerter_quelle` (mit Medien) 3–4; `bruecke` 2–3; LF3-`auftrag` und jede Frage ≤ 220 | `ERR_V42_WOERTER_LF1`, `ERR_V42_BUDGET` |
| Fundstellen | «→ S. n» der Schritte zeigt auf die Seite, die den Baustein trägt; 11 Seiten; der letzte Schritt, wenn er die «Kriterien» nennt, braucht keine | `check-zeiger` |
| Seiten | 11 Seiten je Heft und Spur, kein Überlauf | `messen-v42` |

**R-FALL und R-INVENTAR** (`references/phase-4-heft-kern.md` §4.1) laufen in `check-v42`
als Warnungen mit (`WARN_FALL_POSSESSIV`, `WARN_FALL_ZAHL_FREMD`, `WARN_FALL_DOKUMENT_FEHLT`,
`WARN_LF_WERKZEUG`, `WARN_LF_BRAUCHT_FORM`): kein Befund, das Tor bleibt grün — aber jede Warnung
wird vor dem Bericht bereinigt oder im Bericht unter «Offen» begründet. **R-PROBE-FRAGE** und die
Probe O3 je Spur sind feste Gegenleser-Aufgaben (`references/gegenleser.md` §4.6); ein bestätigter
Befund dort hält das Tor wie R-KN1.

**R-KN1, R-KN2 und R-INT** prüft kein Skript; sie sind feste Fragen des
Gegenlesers (`references/gegenleser.md` §4.5). Ein offener Befund dort lässt
das Tor nicht grün werden: Die Einheit bleibt «freigabereif: nein», bis er
behoben oder begründet offen im Bericht steht.

Im Worktree ohne Lehrmittel jedes Skript mit
`LEHRMITTEL=<Pfad zu material/_lehrmittel>` aufrufen; sonst meldet `check-all`
«nicht geprüft» — das ist nie grün.

## 1. Reihenfolge

Aus dem Repo-Root, `<ordner>` = Ordnername der Einheit, `<tmp>` = ein
Temp-Ordner ausserhalb des Repos, `<laufordner>` =
`docs/cloud-run/laeufe/<JJJJ-MM-TT>-<ordnername>[-<k>]`:

```
 1  npm run build:einheiten-index
 2  node .claude/skills/bbw-hko-heft-v42/scripts/begleiter-marker.mjs <ordner> --check
 3  node scripts/audit-paket.mjs <ordner> --zusammenfuehren
 4  node scripts/check-all.mjs <ordner> --vor-audit        ← erster Durchgang
    node scripts/check-all.mjs <ordner>                    ← zweiter Durchgang
 5  node scripts/export-v42.mjs <ordner> --out <tmp>
 6  node scripts/messen-v42.mjs <tmp>
 7  node scripts/check-zeiger.mjs    <ordner> --export <tmp> --protokoll <laufordner>/zeiger-check.txt
    node scripts/check-kohaerenz.mjs <ordner> --export <tmp> --protokoll <laufordner>/kohaerenz-check.txt
    node scripts/check-belege.mjs    <ordner> --protokoll <laufordner>/belege-check.txt
    node scripts/check-fakten.mjs    <ordner> --protokoll <laufordner>/fakten-check.txt
    node scripts/check-zahlen.mjs    <ordner> --protokoll <laufordner>/zahlen-check.txt
 8  node scripts/bestand-v42.mjs --pruefen
 9  npm run build
10  git status --short
```

(Herkunft der Reihenfolge: ENTSCHEIDE E38, Stufen B bis D; Auftrag 10,
Abschluss. Die Schritte 3 und 7 stammen aus den Stufen B und C, der Schalter
`--vor-audit` und die Zeile «Skelette» aus Stufe D; die Zeilen «Namen» und
«Karten» in Schritt 4 aus E35 und E36.)

**Das Tor läuft in jedem Lauf zweimal, mit zwei Massstäben** — die Audits
beginnen erst nach dem ersten Durchgang (`references/lauf.md` §4, §4.1):

| | Wann | Schritt 4 | Grün heisst |
|---|---|---|---|
| **Erster Durchgang** | nach Phase 8, vor Gegenlesern und Audits | `check-all <ordner> --vor-audit` | letzte Zeile «VOR AUDIT — keine Fehler, aber 2 Beleg-Datei(en) stehen aus …», Exit 0. Unter «Belege» und «Fakten» steht je `HINWEIS_AUDIT_STEHT_AUS`; jede andere Zeile ist `ok`, `fall.json` steht (kein `ERR_FALL_FEHLT`). Alle übrigen Schritte wie in der Tabelle; in Schritt 7 bekommen `check-belege` und `check-fakten` denselben Schalter |
| **Zweiter Durchgang** | nach der letzten Korrektur und dem letzten Audit (Phase 10 Schritt 5) | `check-all <ordner>` — **ohne** Schalter | letzte Zeile «GRUEN — keine Fehler.» — mit Belegen, Fakten und Probe |

`--vor-audit` ändert genau eines: Fehlt `belege.json` bzw. `fakten.json` noch,
ist das ein Hinweis «Audit steht aus» statt `ERR_BELEGE_FEHLT` bzw.
`ERR_FAKTEN_FEHLT`. Liegt die Datei schon vor, wird sie voll geprüft; alle
anderen Prüfungen bleiben, wie sie sind. Die Schlusszeile heisst mit dem
Schalter nie «GRUEN», solange eine Datei aussteht — ein Lauf, der mit «VOR
AUDIT» endet, ist nicht fertig. Im Bericht steht die Ausgabe des zweiten
Durchgangs. (Herkunft: E38 Stufe C «offen für Pietro» Nr. 4; entschieden vom
Orchestrator, E38 Stufe D.)

Erst **nach dem Bericht** und vor `git add` läuft dazu
`node scripts/check-leck.mjs docs/cloud-run/bauplaene/<ordner>.md <laufordner>`
(Tabellenzeile unten; `references/lauf.md` §4 Schritt 11, §8) — vorher gibt es
den Bericht nicht, den sie prüfen soll.

Lokale Läufe — Einzelstart, Schleife, Abschluss — rufen `check-all <ordner>`
**ohne** `--cloud`. Das Lehrmittel muss trotzdem lokal da sein; das stellt die
Vorprüfung fest (`references/lauf.md` §3 Zeile 7), denn ohne `--cloud` meldet
`check-all` ein fehlendes Lehrmittel nur als Hinweis. `--cloud` gilt allein für
den Cloud-Weg über `docs/cloud-run/RUN.md`: Dort heisst Schritt 4
`node scripts/check-all.mjs <ordner> --cloud` (das Lehrmittel **muss** dann da
sein, `status` **muss** `"entwurf"` sein). (Herkunft: ENTSCHEIDE E34, Entscheid
des Orchestrators nach dem Trockenlauf.)

| Befehl | Soll | Wenn nicht |
|---|---|---|
| `build:einheiten-index` | läuft durch; schreibt `src/data/einheiten.index.json` und die Kopie unter `public/nrlp/` | JSON-Fehler in der Einheit beheben. Den Index nie von Hand ändern. |
| `begleiter-marker --check` | «0 abweichend · 0 unaufloesbar», Exit 0 | ohne `--check` laufen lassen (füllt die Marker); bei `UNAUFLOESBAR` den Pfad im Begleiter korrigieren (`references/phase-8-begleiter.md` §3.1) |
| `audit-paket --zusammenfuehren` | je Datei eine Zeile: `fall.json` aus `fall.A.json`, `fall.B.json` (und `fall.auftrag.json`); nach den Audits `belege.json` mit **allen** Lösungsfeldern und 0 «mit altem Hash», `probe.json` mit den Läufen. Exit 0 | Exit 1: eine Teildatei ist ungültig — an ihren Schreiber zurück (`references/audits.md` §1.4). Exit 2 «kein Ordner»: Kein Executor hat `fall.<…>.json` abgegeben (`references/belege.md` §6). «NICHT geschrieben: Es fehlt der Block …»: derselbe Fall für ein Heft |
| `check-all` | zweiter Durchgang: letzte Zeile «GRUEN — keine Fehler.», Exit 0 (erster Durchgang: Tabelle oben). **Einmal je Aufruf:** «Lehrmittel», «nRLP-Datensaetze», «Namen», «Karten», «Skelette». **Je Einheit:** «Struktur · Status · Methoden · Sprache · Leck», «nRLP-Abgleich», «Kopplung · Autarkie · Begleiter-Marker», «Leitfragen-Loesungen», «Heft v4.x», dazu die fünf Beleg-Prüfungen «Belege», «Fakten», «Zeiger», «Zahlen», «Kohaerenz» (Codes im Kopf jedes Skripts, `references/belege.md` §11, §13). **«Namen»:** `check-namen.mjs <ordner>` prüft Ordner, IDs, Verweise, Quellenkarten, `archiv_ref` und Laufordner (`references/ableitungsregeln.md` §10). **«Karten»:** `karten.mjs geaendert` — keine bestehende Karte berührt, und keine Karte, deren Belege durch eine Änderung veraltet sind (`references/karten.md`). **«Skelette»:** `check-skelette.mjs` — die Vorlagen unter `assets/` und die Auftragsvorlagen verletzen selbst keine Regel; rot heisst: Der Fehler steht in der Skill, nicht in der Einheit — nicht beginnen bzw. nicht weiterschreiben, melden (Kürzel S). Warnungen an publizierten Einheiten stehen darunter und sind nur zu melden. «UNVOLLSTAENDIG» bzw. ein Hinweis «nicht geprueft — Quellenarchiv oder Lehrmittel fehlt lokal» heisst: Diese Prüfung ist **nicht gelaufen** — im Bericht als «nicht geprüft» führen, nie als grün; die Einheit ist dann nicht freigabereif | Abschnitt 2. `ERR_AUDIT_VERALTET`, `ERR_FAKT_ZEILE_VERWAIST`, `ERR_FAKT_OHNE_ZEILE` nach einer Korrektur: nicht die Daten ändern, sondern die betroffenen Felder neu auditieren (`references/lauf.md` §4.1). `ERR_PROBE_OFFEN`: den Befund entscheiden (`references/audits.md` §4.3). Nur bei einer abgeleiteten Einheit (`herkunft.json`, `references/belege.md` §8): `ERR_BELEG_KOPIERT`, `ERR_FAKT_KOPIERT` — die Zeile stammt aus der Vorlage, das Feld selbst auditieren; `ERR_VORLAGE_GEAENDERT` — die genannten Felder an der Abgeleiteten neu prüfen, danach `stand_commit` nachführen; «nicht geprueft» wegen `HINWEIS_HERKUNFT_NICHT_PRUEFBAR` — Git oder der Commit fehlt |
| `export-v42` | schreibt je vorhandener Spur und Heft `heft-<a\|b>-<spur>.html/.docx`, `loesungen-<a\|b>-<spur>.html/.docx`, dazu `auftragsbogen.*` und `begleiter.docx` | Fehlermeldung lesen: meist ein Feld, das der Renderer erwartet und das fehlt. Kein Workaround im Skript. |
| `messen-v42` | Exit 0: keine Seite läuft über und die Seitenzahl stimmt. Erwartet: 11 Seiten je Heft mit `heft_form: "12"` (8 im Bestand und bei EBA), 4 im Auftragsbogen, 5 je Dokument «Lösungen» | Exit 1: das Feld kürzen, das auf der gemeldeten Seite steht, auch wenn das Zeichenbudget eingehalten ist (die Budgets sind an einer Einheit gemessen). Exit 2: kein Browser — im Bericht als «nicht gemessen» führen; die Messung holt die lokale Abnahme nach. |
| die fünf mit `--protokoll` (Schritt 7) | dieselben Prüfungen wie in `check-all`, dazu: `check-zeiger` und `check-kohaerenz` lesen mit `--export <tmp>` den **gedruckten** Seitentext (trägt die genannte Seite das genannte Element? steht ein Lösungssatz oder ein gesperrtes Wort im gedruckten Heft?). Jedes schreibt sein Protokoll in den Laufordner — Feld, Code, Fundstelle, **ohne Anker und ohne Textauszug**. Exit wie in Schritt 4 | wie `check-all`. `HINWEIS_EXPORT_UNPASSEND`: `<tmp>` ist nicht der Export dieser Einheit |
| `node scripts/check-leck.mjs docs/cloud-run/bauplaene/<ordner>.md <laufordner>` — **nach dem Bericht, vor `git add`** (Bauplan und Bericht — `check-all` liest nur den Ordner der Einheit) | letzte Zeile «GRUEN — keine woertliche Uebernahme ab 14 Woertern.», Exit 0 | Exit 1: die gemeldete Stelle im Dokument umformulieren (eigene Worte plus Kapitel/Seite bzw. Karten-ID), auch bei einer Warnung. Exit 2: Lehrmittel oder Archiv fehlt — nicht geprüft, Bauplan und Bericht nicht committen. |
| `bestand-v42 --pruefen` | «OK — … Dokumente unverändert.» | Die Skill hat etwas ausserhalb ihres Ordners verändert. Rückgängig machen (`git checkout -- <datei>`), Ursache in den Bericht. |
| `npm run build` | Exit 0 | wie oben; die Warnung «chunks larger than 500 kB» ist bekannt und kein Befund |
| `git status --short` | neu oder geändert **durch diesen Lauf** nur: der Ordner der Einheit, neue Karten in `src/data/quellen/` (und allenfalls `src/data/methoden/`), der Bauplan, der Laufordner, die zwei Index-Dateien | was dieser Lauf sonst geändert hat, zurücksetzen; Fremdes nicht anfassen und nie mitcommitten |

**Messung.** Die Executor haben ihr Heft schon in der Schreibphase gemessen
(`references/lauf.md` §6); das Tor misst **alle** Dokumente, auch die Netz-Seite
der Hefte (Heft 12: S. 10; Bestand: S. 8) und den Auftragsbogen. Die Messung verwendet die eingebetteten Produktionsschriften
IBM Plex, HKO Hand und HKO Symbole; Segoe Print ist nur Fallback. Ein Überlauf bis 2 px auf der Seite mit Beispielbild (Heft 12: S. 7;
Bestand: S. 6) ist hingenommen und wird nur gemeldet; alles darüber wird in den Daten
behoben. (Herkunft: ENTSCHEIDE E28 Nr. 2; Prompt
`einheit-aus-bauplan-lokal.md`, Fassung bis 07.10.2026.)

**Bestand der anderen.** Einmal je Lauf:
`node scripts/check-all.mjs 1.3.1_konsum_verantworten_v42 2.3.1_anliegen_vertreten 2.1.1_informationen_hinterfragen`
— bleibt grün. (Herkunft: derselbe Prompt.)

**Nach jeder Korrektur an Heft, Set oder KN** läuft das Marker-Skript ohne
`--check` neu, dann das Tor von vorn (`references/lauf.md` §4).

`node scripts/lauf.mjs <ordner>` (sobald vorhanden) führt diese Folge in einem
Befehl aus und schreibt die Ausgaben in den Laufordner. Bis dahin: die Befehle
einzeln, die Ausgaben von `check-all` und `messen-v42` ganz nach
`check-all.txt` und `messung.txt` (`references/lauf.md` §8); die fünf
Protokolle schreibt Schritt 7 selbst.

**Nicht im Tor:** `node scripts/check-links.mjs <ordner>` bzw. `--alle` (mit
Netz — Status und Weiterleitung jeder URL der Karten und Hefte; Protokoll nach
`docs/cloud-run/laeufe/links-<datum>.txt`). Gedacht für einen wöchentlichen
Lauf über den Bestand; eingeplant ist nichts. (Herkunft: Rückblick §5.2, Zeile
«URL tot oder umgeleitet»; Auftrag 10, Stufe B Nr. 6; E38.)

`npm run build` führt im `prebuild` `sync:einheiten-nrlp` aus: Das Skript
schreibt Kompetenz- und Lebensbezugstexte aus dem Datensatz in die Einheiten.
Ändert es dabei eine Datei der neuen Einheit, war ein Text nicht wörtlich
übernommen — die Änderung ist richtig und bleibt. Ändert es eine **andere**
Einheit, ist das nicht dein Befund: zurücksetzen und im Bericht nennen.

## 2. Reparaturrunden

Eine Runde = `check-all` **und** Messung laufen lassen, alle Befunde lesen —
ein Überlauf ist ein Befund der Runde —, in den Daten beheben, neu prüfen.
Höchstens **drei** Runden.

Nach der dritten Runde: Ist `check-all` rot → Abbruch (unten). Ist `check-all`
grün und bleibt nur ein Überlauf über 2 px → **kein** Abbruch: Die Einheit
bleibt `"entwurf"`, der Überlauf steht im Bericht unter «Offen» (Kürzel E, mit
Seite und Pixeln), und die Vorlage zur Freigabe sagt «freigabereif: nein». Bis
2 px auf Seite 6 ist hingenommen und wird nur gemeldet. (Herkunft: ENTSCHEIDE
E28 Nr. 2; Rückblick §4 Zeile 1; Entscheid des Orchestrators, E34.)

- Ein Befund wird an der **Quelle** behoben: Ist eine Leitfrage zu lang, wird
  die Frage neu formuliert und danach geprüft, ob Lösung, Satzanfänge und der
  Schritt, der auf sie verweist, noch stimmen. Kürzen durch Abschneiden ist
  keine Reparatur.
- `ERR_V42_R6` (Wortlaut der Kriterien): immer aus `kn.json` neu kopieren, nie
  den KN an das Heft angleichen.
- `ERR_V42_R9_FALL` (Fall-Ausschluss): das Wort im Heft, Auftrag oder Glossar
  ersetzen. Trifft es einen Kernbegriff der Hefte, ist der Fall-Begriff im
  Prinzip falsch gewählt — das ist ein Entscheid des Bauplans: im Auto-Modus
  nicht ändern, sondern melden.
- `ERR_LEHRMITTEL_WOERTLICH` und `WARN_LEHRMITTEL_NAH` (Leck): umformulieren,
  bis keine Wortfolge ab 14 Wörtern mit Lehrmittel oder Archivtext
  übereinstimmt. Auch die Warnung wird behoben.
- Warnungen von `check-einheiten` zählen als Fehler (Exit 1).

Ist `check-all` nach der dritten Runde rot: Ordner der Einheit und die in diesem
Lauf neu angelegten Karten nach
`docs/cloud-run/laeufe/<datum>-<ordnername>[-<k>]/abgebrochen/` **verschieben, nicht
löschen**, Index neu bauen, Grund und letzte Tor-Ausgabe in den Bericht
(`references/lauf.md` §7). Eine halbe Einheit bleibt nie unter
`src/data/einheiten/` liegen.

## 3. Was kein Befehl prüft — vor dem Bericht von Hand

Die Nummern bleiben, wie sie waren: Andere Stellen der Skill und die Berichte
verweisen darauf. **Nr. 2 bis 5 sind seit E38 keine Handprüfung mehr** — sie
laufen im Tor (`check-kohaerenz`, in Schritt 7 auch am gedruckten Text):

| Früher von Hand | Heute | Code |
|---|---|---|
| Nr. 2 — Prinzip, Hefte und Set tragen dieselben Werte | `check-kohaerenz`, WERTE | `ERR_KOH_KRITERIEN`, `ERR_KOH_POLTYP`, `ERR_KOH_ZENTRUM`, `ERR_KOH_LEBENSBEREICH`, `ERR_KOH_MODI` |
| Nr. 3 — Lösungen nirgends bei den Lernenden | `check-kohaerenz`, LÖSUNG (acht Wörter am Stück; mit `--export` im gedruckten Heft und Bogen) | `ERR_KOH_LOESUNG_SICHTBAR` |
| Nr. 4 — «Spur», «Pflichtquelle», «Lektion», «Woche», «Minute»; Du-Anrede | `check-kohaerenz`, WÖRTER | `ERR_KOH_GESPERRT`, `ERR_KOH_ANREDE_DU`; `WARN_KOH_WOCHE_MINUTE` — **die Warnung ansehen**: Unterrichtszeit oder Inhalt? |
| Nr. 5 — Umlaute | `check-kohaerenz`, UMLAUTE | `ERR_KOH_TRANSLIT` |

Ebenfalls im Tor und darum nicht mehr von Hand: Zeiger (Seite, Absatz,
Zeitmarke, Wortzahl — `check-zeiger`), Rechnungen und Fallzahlen
(`check-zahlen`), Anzahl und Bezeichner des Produkts (`check-kohaerenz`,
ANZAHL und BEZEICHNER). Was die Skripte als `WARN_…` melden, entscheidet ein
Mensch: `WARN_KOH_ANZAHL`, `WARN_KOH_KURZBESCHRIEB` (verrät der Kurzbeschrieb
die Lösung?) — ansehen, im Bericht nennen. (Herkunft: Rückblick §5.2, Zeile
«Handprüfungen `phase-9` §3 Nr. 2–5»; Auftrag 10, Stufe B Nr. 5 und Abschluss;
E38.)

Von Hand bleibt, was Sinn verlangt:

1. **Abdeckung und Kohärenz:** Tabellen aus `references/kohaerenz.md`
   (Abschnitt 3 und 4) ausfüllen.
6. **Der Fall des KN** kommt in Heften, Auftrag, Glossar und im genannten
   Ausschnitt der Quellen nicht vor (über die Fall-Begriffe hinaus: gleicher
   Gegenstand unter anderem Wort).
7. **Es liest sich wie eine Einheit:** LF1 → LF2 → LF3 → LF4 → Produkt ist in
   jedem Heft und jeder Spur ein Weg; A und B führen zum selben Zentrum; der
   Auftrag braucht beide Hefte wirklich.
8. **Kein hergeleiteter Wert stammt aus einem Skelett oder aus
   `references/kohaerenz.md` §4.** Einzige Vergleichsgrundlage ist die
   Gold-Kurzliste dort (Modi A und B, Modi des Auftrags, SK, Produkte): Jeden
   dieser Werte der neuen Einheit daneben stellen und die Herleitung nennen.
   Die Gold-Dateien werden dafür nicht gelesen.

9. **Sinnprobe am exportierten Text, nach der letzten Änderung.** Die Skripte
   prüfen Längen und Struktur, nicht Sinn. Darum wird der exportierte Text jedes
   Hefts und jeder Spur **nach der letzten Reparatur- oder Kürzungsrunde** noch
   einmal als Lernende/r gelesen — Besetzung, Paket und Aufträge stehen in
   `references/gegenleser.md`. Ein Gegenlesen **vor** den Korrekturen ersetzt
   das nicht. Sechs Fragen, je mit Ja oder mit Seite und Wortlaut:
   1. LF2 verlangt nichts, was erst die Quelle bei LF3 zeigt (Heft 12: S. 4;
      Bestand: S. 3; phase-4 §5).
   2. Jeder Teil von a) ist aus Quelle bzw. Lehrmittel-Abschnitt beantwortbar,
      b) sagt, wenn etwas nicht dort steht (phase-5 §3, O3).
   3. Heft 12: Auftrag, Fragen, Karte auf S. 4 und Checkliste auf S. 9 sagen
      dasselbe über LF3 und nennen kein Raster (O9). (Bestand: Der Auftrag über
      dem Raster nennt nur Spaltenköpfe; Auftrag, Karte auf S. 6 und
      Checkliste auf S. 8 sagen dasselbe über den Begriff.)
   4. LF4 lässt zwei Möglichkeiten offen und verrät keine davon (phase-5 §7).
   5. Das Beispielbild (Heft 12: S. 7; Bestand: S. 6) stimmt mit sich selbst,
      mit den Definitionen des Hefts und mit «Das geben Sie ab» überein
      (phase-6 §5).
   6. Jede Quer-Check-Frage hat eine Stelle im Heft, an der ihre Antwort
      entsteht (phase-6, Quer-Check).
   Herkunft: `docs/upgrade-v4.2/REVIEW-lernende-t2.md`, Abschnitt 8.

## 4. Bericht

Immer als Datei: `docs/cloud-run/laeufe/<JJJJ-MM-TT>-<ordnername>[-<k>]/BERICHT.md`
nach dem Gerüst `assets/bericht-template.md` (`references/lauf.md` §8) — bei
jedem Start, auch im Gespräch mit Pietro. Die Antwort im Gespräch fasst ihn
zusammen, ersetzt ihn nicht. Was der Bericht enthält:

- Ordner, Lehrgang, Kompetenzen je Heft, Kapitel und Seiten
- letzte Ausgabe von `check-all`; Ergebnis von Messung, Bestand, Build
- vorhandene Spuren je Heft, und warum eine fehlt
- jede Quelle: ID, Titel, Herausgeber, Datum, Ausschnitt, Prüfdatum, Zugeständnis
- die Abdeckungstabelle und der Vergleich mit Gold (`references/kohaerenz.md`)
- alle Entscheide, die sonst ein Mensch getroffen hätte, mit Grund und
  verworfener Alternative
- die Gegenleser (`references/gegenleser.md` §6): Befunde je Leser, was
  übernommen wurde, was wegfiel, in welcher Runde zuletzt gelesen wurde
- die Audits (`references/audits.md` §5): je Rolle Modell, Zahl der Agenten,
  Zahl der Felder bzw. Aussagen je Urteil, jede Zeile mit einem Urteil ausser
  «stimmt» bzw. «belegt», jeder Befund der Lösbarkeitsprobe mit seinem Stand
- was nicht belegt, nicht geprüft oder nicht erzeugbar war
- Fehler in Skill, Skripten oder Renderer, die aufgefallen sind (nicht
  repariert) — als Zeilen der Liste «Offen», Kürzel S oder R
- zu jedem solchen Punkt das Ergebnis der Suche nach derselben Stelle
  (Abschnitt 5)

Nach Phase 9 ist der Bericht nicht fertig: Phase 10 schreibt in derselben
Datei weiter (Stand der Audits, Gegenhör-Liste, Vorlage zur Freigabe). Eine Datei
`NACHTRAG.md` gibt es nicht mehr.

**Commit erst nach Phase 10 Schritt 6**, einer je Einheit, Umfang und
Leck-Prüfung nach `references/lauf.md` §8 — der Bauplan gehört dazu. **Kein
Push.**

## 5. Rückweg — dieselbe Stelle in den anderen Einheiten

Stammt ein Fehler nicht aus dieser Einheit, sondern aus einer Regel der Skill,
einem Skelett, einer Karte oder dem Renderer (Kürzel **S** oder **R** nach
`references/gegenleser.md` §5; in `docs/cloud-run/OFFEN.md` die Arten S, K und
R), steht er wahrscheinlich auch in anderen Einheiten. **Bevor der Lauf endet**
— vor dem Bericht, also vor Schritt 10 in `references/lauf.md` §4 — läuft je
solchem Punkt:

```
node scripts/gleiche-stelle.mjs "<feldpfad>" "<muster>" --ohne <ordner>
```

- `<feldpfad>` ist das Feld, in dem der Fehler stand, mit Platzhaltern für
  Heft, Spur und Index (`spuren.*.kasten_s4.**`, `handlungsprodukt.schritte[*].hint`,
  `**` für jedes Feld); `<muster>` ein regulärer Ausdruck für die Fehlerform.
  Platzhalter und Schalter: Kopf des Skripts.
- Gesucht wird in **allen** Einheiten und in den Karten; `--v42` beschränkt auf
  das Format v4.2. Exit 1 heisst «Treffer», nicht «Fehler des Laufs».
- **Geändert wird nichts** — nicht in den anderen Einheiten, nicht in der
  Karte, nicht in der Skill (`references/lauf.md` §10).
- **Ins Ergebnis gehört:** Feldpfad und Muster, die Zahl der Treffer je Einheit
  (die Ausgabe mit `--zaehlen`) und ein Satz, ob die Treffer derselbe Fehler
  sind — das entscheidet der Orchestrator am Text, nicht das Skript. Es steht
  im Bericht, Abschnitt 10 «Offen», unter der Tabelle, und in der Zeile des
  Punkts in `docs/cloud-run/OFFEN.md` (sobald vorhanden; Spalte «Fundstelle»).
- Lässt sich die Fehlerform nicht als Muster fassen (ein Sinnfehler ohne festes
  Wort), steht das statt der Trefferzahl da: «nicht als Muster fassbar».

(Herkunft: Rückblick §5.4 «Rückweg» — 3.1.1 hat Fehler der Gold-Einheit
geerbt, 17 Kartenänderungen trafen bis 18 Verbraucher; Auftrag 10, Stufe D
Nr. 4; ENTSCHEIDE E38, Stufe D.)
