# Phase 5 — Spuren je Heft

**EBA_2J:** Zuerst [eba-profil.md](eba-profil.md) lesen; dessen Abweichungen ersetzen die entsprechenden EFZ-Regeln dieser Reference. EBA bleibt beim 8-Seiten-Heft.

**Heftform.** Neue EFZ-Hefte entstehen als **Heft 12** (`heft_form: "12"`,
elf Seiten, Seitenplan Fassung 5, `references/datenvertrag.md` §13). Diese Reference
beschreibt Heft 12. Was nur für den 8-Seiten-Bestand gilt (LF3 als Raster),
steht gesammelt in Abschnitt 16 und wird nur beim Abschluss eines alten
Entwurfs gebraucht; den Weg vom 8-Seiter zum Heft 12 beschreibt
`references/umbau.md`.

Ergebnis: `spuren.ohne_medien` und/oder `spuren.mit_medien` in
`herausforderung_A.json` und `herausforderung_B.json` — LF3 (Fragen a) bis c))
und LF4 je Spur **mit** Lösung, Kasten S. 6, Quellenbindung bzw.
Lehrmittel-Abschnitt, Karten zu LF3 und LF4, Wörter zur Quelle (nur mit
Medien), Brücke, Fundstellen, `scaffold_90`.

Voraussetzung: Phase 4 ist für das Heft abgeschlossen; für die Medien-Spur
liegen Karte **und** Archivtext vor (`references/phase-q-quellen.md`). Form:
die Gold-Hefte `1.3.1_konsum_verantworten_v42` A und B — beide mit beiden
Spuren, Form übernehmen, Inhalt nie. Ein Feld, das hier nicht genannt ist, gibt
es unter `spuren` nicht. Beispiele in dieser Datei sind erfunden.
Grundlagen: `docs/heft-12/PROJEKT.md` (§1 Seitenplan, §2 O1–O10, §7),
`docs/upgrade-v4.2/ENTSCHEIDE.md` (E3, E7, E14–E17, E19, E23),
`docs/upgrade-v4.2/01_Leitfaden_v4.2.md` (§4, §6.1, §11.5) und die Prüfskripte
`scripts/check-v42.mjs`, `scripts/check-einheiten.mjs`,
`scripts/check-lf-loesung.mjs`, `scripts/check-zeiger.mjs`,
`scripts/check-all.mjs`.

## 1. Was je Heft herzuleiten ist

| Was | Woraus | Abdeckung prüfen |
|---|---|---|
| welche Spuren das Heft hat | Phase 0: Rezeptionsmodi des Hefts (`nrlp.sprachmodi`, `prinzip.modi_pro_heft`) | verlangt das Heft «Rezeption mündlich» oder «Rezeption audiovisuell», gibt es `ohne_medien` nicht (`ERR_V42_R4`) |
| Typ der Quelle | `typ` und `sprachmodus` der Karte (in Phase Q hergeleitet: Rezeptionsmodus der Kompetenz, sonst des Themas) | **nur wenn das Heft einen Rezeptionsmodus führt:** der `sprachmodus` der Karte ist dieser geführte Modus. Führt das Heft keinen (die Rezeption auf S. 4 ist «geübt, nicht geführt», ENTSCHEIDE E27), muss die Karte keinen geführten Modus tragen |
| Lehrmittel-Abschnitt (ohne Medien) | Kapitel des Bauplans, am Text der Kapiteldatei geprüft | die genannten Seiten beantworten a) ganz (O3); `ohne_medien` deckt nur «Rezeption schriftlich und bildlich» |
| Fragen a) und b) | Gelesenes der Spur und Situation | a) aus der Quelle bzw. den Seiten, b) am eigenen Fall (= Fall von S. 1, R-FALL `phase-4-heft-kern.md` §4.1); c) liefert den Baustein für Schritt 03 |
| Pol-Typ von LF4 | `prinzip.pol_typ_verteilung` (je Heft und Spur) | Abschnitt 7 |
| Karten zu LF3 und LF4 | Abschnitt 10, nach Typ der Grundlage; ohne Medien je Einheit gewählt (O8) | Karte existiert in `src/data/methoden/` und trägt `kurz` |

## 2. Form einer Spur

| Schlüssel unter `spuren` | Felder |
|---|---|
| `ohne_medien` | `leitfragen` (LF3, LF4), `kasten_s4` (Denkhilfe), `karten` (`lf3`, `lf4`), `bruecke`, optional `fundstellen`, `methoden_ref_rezeption`, `scaffold_90` |
| `mit_medien` | `leitfragen` (LF3, LF4), `quellen` (1 Quelle, 0–2 Vertiefungen), `kasten_s4` (Vertiefung), `woerter_quelle`, `karten` (`lf3`, `lf4`), `bruecke`, optional `fundstellen`, `methoden_ref_rezeption`, `scaffold_90` |

Jede Leitfrage einer Spur: `nr`, `bloom`, `knoten_ref`, `text`, `liefert`,
`antwortform`, `feld_hoehe_mm`, `scaffolding` (`strategien`, `satzanfaenge`,
`produkt`), `loesung`. LF3 zusätzlich `anlass` und `fragen`, ohne Medien
ausserdem `auftrag` und `abschnitt`; LF4 zusätzlich `pol_typ`.
**Kein `raster`-Feld, in keiner Spur, auch nicht leer** (O10).

Der Kasten heisst in den Feldern weiter `kasten_s4`; im Heft 12 steht er auf
S. 6 (Beurteilen).

## 3. Reihenfolge je Spur — Lösung vor Frage

1. **Lesen.** Medien: `gewaehlt\quelle.md` im Archivordner der Karte (Pfade in
   `references/phase-q-quellen.md`, Abschnitte 9 und 12), nur den Ausschnitt
   der `verortung`. Ohne Medien: die Kapiteldatei unter `material/_lehrmittel/`,
   Seiten über die Marker `[seite: NN]`; am Text prüfen, was auf den Seiten
   wirklich steht — das Lehrmittel trägt nicht jede Kompetenz wörtlich (E7).
2. **Die Lösung zuerst schreiben** (Abschnitt 4): Zeile `a)` mit den Aussagen
   und ihren Fundstellen (mit Medien Absatz oder Zeitmarke, ohne Medien die
   Seite), Zeile `b)` am Fall der Situation, Zeile `c) Beispiel` als Baustein
   für Schritt 03, Zeile `Gut, wenn`. Lässt sich `a)` nicht Satz für Satz mit
   Fundstellen füllen, ist die Frage falsch gestellt: Frage anpassen, nie die
   Fundstelle (E23).
3. **Erst daraus** `anlass`, `fragen`, `text`, `scaffolding`, `liefert`
   (Abschnitt 5), ohne Medien dazu `auftrag` und `abschnitt`. **Jeder Teil von
   a) muss aus dem Gelesenen beantwortbar sein** — in beiden Spuren. b) fragt
   nach dem eigenen Fall als Ableitung und darf bei «steht nicht im
   Lehrmittel» bzw. «nicht im Artikel» enden, sagt es dann aber (O3). Trägt der
   Lehrmittel-Abschnitt die Frage a) der Medien-Spur nicht, bekommt die Spur
   ohne Medien ihre eigene a); gleich bleibt nur `liefert`. Probe: a) Satz für
   Satz neben die Lösungszeile `a)` legen — bleibt ein Teil ohne Fundstelle,
   wird a) geändert (Fall 2.3.1 A: Kap. 6.6 sagt, wie Verbände Einfluss
   nehmen, aber nicht, welche Mittel einer 16-Jährigen offenstehen).
4. **Wörter zur Quelle** (nur mit Medien) und **Brücke** (Abschnitt 6).
5. **LF4** mit Erwartungshorizont (Abschnitt 7).
6. **Kasten S. 6** (Abschnitt 8).
7. **`quellen[]`** der Medien-Spur (Abschnitt 9).
8. **Karten** `lf3`, `lf4` und `methoden_ref_rezeption` (Abschnitt 10),
   **`fundstellen`**, wo die Spur vom Kern abweicht (Abschnitt 11),
   **`scaffold_90`** (Abschnitt 12).
9. Prüfbefehl (Abschnitt 15).

## 4. LF3 — die Lösung

| Feld | Inhalt | Regel |
|---|---|---|
| `kern` | Überschrift der Lösung | ≤ 55 |
| `quelle_ref` | Medien: ID der Karte · ohne Medien: Kapitel und Seiten, derselbe Text wie `knoten_ref` | Medien: Karte muss existieren |
| `quelle_stand` | Medien: Tag, an dem die Lösung am Archivtext geschrieben wurde (heute, `JJJJ-MM-TT`) — nicht `sachlage_geprueft` der Karte · ohne Medien: Tag, an dem die Lösung am Kapiteltext geprüft wurde | — |
| `zeilen[]` | je `label`, `text`, wo belegt `quelle` | 4–6 Zeilen; `text` zusammen ≤ 900; `label` ≤ 24; `quelle` ≤ 30 (`check-lf-loesung`) |

Labels von `zeilen[]`, in dieser Folge (`ERR_V42_LOESUNG`: die ersten vier
müssen da sein, jede mit Text):

| `label` | `text` |
|---|---|
| `a)` | die tragenden Aussagen zu Frage a), jede mit Fundstelle in Klammern (Medien: Absatz oder Zeitmarke · ohne Medien: Seite) |
| `b)` | was am Fall der Situation gilt, mit Fundstelle; was weder Quelle noch Lehrmittel sagt, heisst «eigene Beobachtung» |
| `c) Beispiel` | ein ausformuliertes Beispiel für c) in ganzen Sätzen, als Beispiel gekennzeichnet |
| `Gut, wenn` | woran eine tragfähige Antwort c) zu erkennen ist; was auch gilt (etwa «kein Einfluss erkennbar», wenn begründet) |
| `Mit Ersatzquelle` | nur Medien, nur wenn die Karte ein `ersatz_ref` führt: die Aussagen, die die Ersatzquelle liefert |
| `Hinweis` | nur Medien, frei für die Lehrperson (Einordnung der Quelle, Lesehilfe) |

`raster_zeilen` und `befund` gibt es nicht (`ERR_V42_RASTERREST`, O7).

**Längen.** Die Lösungszeilen von LF3 sind **zusammen** ≤ 900 Zeichen, sonst
`WARN_LF_LOESUNG_ZU_LANG` (`scripts/check-lf-loesung.mjs`, Konstante `LIMITS`:
`textMax` 900, `kern` 55, `label` 24, `quelle` 30). Ob die Lösung im Dokument
«Lösungen» hält, zeigt die Messung (`messen-v42`, `references/phase-9-tor.md`).

Fundstellen sind Verweise, kein Text der Quelle. Keine Wortfolge ab 14 Wörtern
aus Archiv oder Lehrmittel (`check-all`: ab 14 Warnung, ab 25 Fehler).
Eigene Beobachtungen der Lernenden, die nicht im Abschnitt stehen, heissen in
der Lösung so — sie gelten nicht als Lehrmittel- oder Quellenwissen (E7).

## 5. LF3 — Anlass, Fragen, Auftrag, Scaffold

LF3 steht auf zwei Seiten: S. 4 (Quelle bzw. Lehrmittel-Abschnitt, Auftrag,
Anlass-Satz, mit Medien die Wörter zur Quelle, Frage a), Karte) und S. 5
(b), c) mit der Brücke «Von der Quelle zu mir»).

| Feld | Ohne Medien | Mit Medien |
|---|---|---|
| `nr` · `bloom` | `3` · `Analysieren` | `3` · `Analysieren` |
| `antwortform` | `fragen` (`ERR_V42_R1`) | `fragen` |
| `knoten_ref` | Kapitel und Seiten, Form «Kap. X.Y \| S. aa-bb» (`ERR_V42_R3`) | «Quelle» |
| `anlass` | ein Satz der Situation in Ich-Form, in Guillemets, an den die Fragen anschliessen (`ERR_V42_R1`) | gleich |
| `fragen` | genau 2 (`ERR_V42_R1`), je ≤ 220 (`ERR_V42_BUDGET`): a) aus den genannten Lehrmittelseiten beantwortbar, b) am eigenen Fall | a) aus der Quelle, b) am eigenen Fall |
| `text` | c): Anschluss an LF2 und Auftrag für den Baustein, ≤ 220; nennt das Lehrmittel | dasselbe; nennt das Medium («Artikel», «Beitrag») |
| `auftrag` | Leseauftrag, ≤ 220: nennt Kapitel und Seiten, verlangt a) und b) in Stichworten (`ERR_V42_R3`, O2) | fehlt — der Auftrag steht in `quellen[0].auftrag` |
| `abschnitt` | `kap`, `seiten`, `thema` — Kasten «Lehrmittel-Abschnitt» auf S. 4 statt der Quellenkarte mit QR; `kap` und `seiten` wie `knoten_ref` (`ERR_V42_R3`) | fehlt |
| `liefert` | 3–7 Wörter, ≤ 50, nominal, ohne Anrede — **gleich in beiden Spuren** | gleich |
| `feld_hoehe_mm` | `25` | `25` |
| `scaffolding.strategien` | genau 2, je ≤ 90; eine nennt eine Seite oder Stelle zum Suchen | genau 2 |
| `scaffolding.satzanfaenge` | 2–3, je ≤ 60; einer zum Lehrmittel («Im Lehrmittel steht dazu, dass … (S. …)»), einer zum eigenen Fall | einer zur Quelle, einer zum eigenen Fall |
| `scaffolding.produkt` | ≤ 110; wie c) ins Produkt geht (Schritt 03) | dasselbe |

**R-FALL und R-INVENTAR in LF3** (`phase-4-heft-kern.md` §4.1): b) fragt nach dem Fall von S. 1
und nennt dessen Personen und Dinge «auf S. 1», «im Fall», «die Person im Fall» — nicht «Ihr Bruder»,
«Ihre Berufsbildnerin», «Ihr Unfall». Der Satzanfang «zum eigenen Fall» lautet entsprechend «Im Fall
auf S. 1 …» oder «Für die Person im Fall …». Ein echtes Beispiel aus dem Leben der Lernenden steht
nur mit Marke («aus Ihrem Alltag»). Zahlen in a), b), c) und der Lösung stehen auf S. 1, im
gelesenen Abschnitt bzw. Quellenausschnitt oder in einer früheren Lösung; was a) verlangt, steht
**im Ausschnitt** (nicht nur irgendwo in der Quelle, nicht nur im Lehrmittel). Probe O3 (a) neben
die Lösungszeile legen) macht der Gegenleser je Spur (`gegenleser.md` §4.6).

Wortwahl ohne Medien: **«Lehrmittel», nie «Buch»** (O4). Kein Wort «Raster»,
«Beispielzeile», «Spalte» oder «→ Begriff» in einem LF3-Text, im Auftrag und in
`scaffold_90` (`ERR_V42_RASTERREST`). Der `text` trägt höchstens zwei Aufträge
der Form «Verb Sie» (`WARN_LF_MEHRFACHAUFTRAG`).

## 6. Wörter zur Quelle und Brücke

| Feld | Ohne Medien | Mit Medien |
|---|---|---|
| `woerter_quelle` | **entfällt** (O5; `ERR_V42_R3`). Der Platz geht an a) oder bleibt leer. | 3–4 Einträge `{ wort, erklaerung }` (`ERR_V42_BUDGET`): schwere Wörter des Ausschnitts, Box auf S. 4. Erklärung in eigenen Worten, kein Satz der Quelle |
| `bruecke` | 2–3 Satzanfänge «Von der Quelle zu mir» (S. 5, `ERR_V42_BUDGET`): Lehrmittel (mit Seite) → eigener Fall → Baustein | dasselbe: Quelle → eigener Fall → Baustein |

«Wörter für diese Seite» (S. 2, `woerter_lf1`) gehören zum Kern und bleiben in
beiden Spuren (Phase 4).

## 7. LF4 — Pol-Typ, Frage, Erwartungshorizont

`pol_typ` steht in `prinzip.pol_typ_verteilung` (je Heft und Spur) und wird
hier nicht neu gewählt. `ERR_V42_R5`: einer der fünf Werte; A ≠ B je Spur;
`lehrmittel_quelle` und `quelle_quelle` nur in `mit_medien`.

| `pol_typ` | Pol 1 ↔ Pol 2 | Bauanleitung | Spur |
|---|---|---|---|
| `lehrmittel_quelle` | was das Lehrmittel ordnet ↔ was die Quelle zeigt | Frage stellt Modell oder Regel aus LF1 neben die Antworten aus LF3 und verlangt einen Entscheid im eigenen Fall | nur Medien |
| `position_gegenposition` | eigene Position ↔ stärkster Einwand | Frage verlangt Position, Einwand und eine Antwort darauf (bleiben oder ändern) | beide |
| `modell_eigener_fall` | was das Modell sagt ↔ wo es im eigenen Fall (= Fall von S. 1) nicht ganz passt | Frage verlangt Anwendung auf den Fall von S. 1, eine Grenze des Modells und einen Entscheid; Fakten nur aus S. 1 (R-INVENTAR) | beide |
| `recht_praxis` | was die Regel vorsieht ↔ wie es im Fall tatsächlich läuft | Frage verlangt die Regel mit Fundstelle, die Abweichung im Fall und einen begründeten Umgang damit | beide |
| `quelle_quelle` | Aussage der Quelle ↔ Aussage einer zweiten Quelle | Frage stellt zwei Quellen des Hefts gegeneinander; die zweite ist die Ersatzquelle oder eine Vertiefung und muss dann für LF4 gelesen werden | nur Medien |

**LF4 und R-INVENTAR:** `beispiel_pol_*` und Erwartungshorizont bringen keine Fakten, die S. 1,
Abschnitt/Quelle oder eine frühere Lösung nicht nennen (kein Turnier, kein «altes Handy», das S. 1
nicht kennt); Begriffe kommen aus diesem Heft, nicht aus dem anderen. Annahmen stehen als
«Annahme: …».

Passt der Pol-Typ nicht zur gelesenen Grundlage (etwa `recht_praxis` ohne
Regel im Abschnitt), ist das ein Entscheid des Bauplans: zurück in den
Bauplan; im Auto-Modus nach `references/auto-modus.md`.

| Feld | Inhalt | Regel |
|---|---|---|
| `nr` | `4` | `ERR_V42_R1` |
| `bloom` | `Beurteilen` | — |
| `knoten_ref` | die zwei Pole, je Pol-Typ eine Form: `lehrmittel_quelle` «Kap. X.Y ↔ Quelle» · `position_gegenposition` «Kap. X.Y · <Position> ↔ <Gegenposition>» · `modell_eigener_fall` «Kap. X.Y ↔ eigener Fall» · `recht_praxis` «Kap. X.Y · Regel ↔ Praxis im Fall» · `quelle_quelle` «Quelle ↔ Ersatzquelle» bzw. «Quelle ↔ Vertiefung N» | — |
| `pol_typ` | aus dem Prinzip | `ERR_V42_R1`, `ERR_V42_R5` |
| `text` | nennt beide Pole **als Fundstellen** und verlangt einen Entscheid zwischen **zwei wählbaren Möglichkeiten** (siehe unten) | ≤ 220; höchstens zwei «Verb Sie» |
| `liefert` | 3–7 Wörter, ≤ 50 — **gleich in beiden Spuren** | `ERR_V42_BUDGET` |
| `antwortform` | `schreibfeld` | — |
| `feld_hoehe_mm` | ohne Medien `45`, mit Medien `60` | `ERR_V42_BUDGET` |
| `scaffolding.strategien` | genau 2, je ≤ 90; ohne Medien verweist eine auf die Denkhilfe | — |
| `scaffolding.satzanfaenge` | 2–3, je ≤ 60 — **mindestens einer je Pol** (Leitfaden §6.1), der dritte für den Entscheid | ein Satzanfang darf die Antwort nicht auf einen Pol kippen (E15) |
| `scaffolding.produkt` | ≤ 110; wohin der Entscheid im Produkt kommt (Schritt 04) | — |
| `loesung.kern` | «Erwartungshorizont: Pol 1 ↔ Pol 2, Entscheid» | ≤ 55 |
| `loesung.erwartungshorizont.gut_wenn` | drei bis vier prüfbare Merkmale einer guten Antwort | — |
| `loesung.erwartungshorizont.beispiel_pol_1` | ausformulierte Beispielantwort, die zu Pol 1 entscheidet | siehe unten |
| `loesung.erwartungshorizont.beispiel_pol_2` | dasselbe für Pol 2; eine Annahme, unter der der Entscheid gilt, wird genannt | siehe unten |
| `loesung.erwartungshorizont.nicht_tragfaehig` | ein Satz: welche Antwort nicht genügt | — |

**Die Frage nimmt den Entscheid nicht vorweg.** Ein Pol wird genannt, indem die
Frage sagt, **wo** er steht und **wovon** er handelt («Kap. 6.4 regelt, was eine
Behörde mit einer Petition tun muss»), nicht, indem sie sein Ergebnis hinschreibt
(«Laut Kap. 6.4 steht Ihnen die Petition offen») — das Ergebnis ist die Arbeit
von LF1 bis LF3. Ausnahme `recht_praxis`: Regel und Abweichung dürfen dastehen,
weil erst der Umgang damit der Entscheid ist. Und der Entscheid muss echt sein:
Die zwei Möglichkeiten aus `beispiel_pol_1` und `beispiel_pol_2` stehen beide
in der Frage («Petition allein – oder zusätzlich …?»). Lässt der Fall nur eine
Möglichkeit zu, ist das ein Fehler des Bauplans (Fall oder Pol-Typ), kein
Formulierungsproblem. Eine `strategie`, die eine Karte verlangt, sagt, wo die
Notiz hinkommt («Notiz am Rand»), und stellt keine Frage, die das Material
nicht beantwortet.

**Spannungsfeld sichtbar (R-SPF).** LF4 ist die Stelle, an der das
Spannungsfeld von S. 1 (`mehrdeutigkeit.trade_off`) entschieden wird. Die zwei
Pole von LF4 führen auf dieses Spannungsfeld und damit auf
`prinzip.mindmap_zentrum_kurz` zurück (Phase 4 §4). Ein LF4, das eine andere
Spannung verhandelt als S. 1, ist ein Befund des Gegenlesers.

LF4 trägt **kein** `loesung.zeilen`; der Erwartungshorizont ist die Lösung
(`check-lf-loesung` lässt das bei LF4 zu). Jede Leitfrage braucht ein
`loesung`-Objekt, sonst bricht `check-lf-loesung` ab.

**Beide Beispiele erreichen die höchste Stufe des Ges-Kriteriums des Hefts**
(E15): die höchste Stufe aus `feedback_kriterien` lesen und in beiden
Beispielen erfüllen. Sie verwenden nur Zahlen und Gegenstände aus der
Situation des Hefts.

## 8. Kasten S. 6 (Feld `kasten_s4`)

| Feld | `ohne_medien` | `mit_medien` |
|---|---|---|
| `kasten_s4.typ` | `denkhilfe` | `vertiefung` |
| `kasten_s4.titel` | «Denkhilfe zu LF4» | «Vertiefung (freiwillig)» |
| `kasten_s4.spalten` | 2–3 Spaltenköpfe, je ≤ 30: die zwei Pole, dazu wo sinnvoll der Entscheid | fehlt |
| `kasten_s4.hinweis` | ≤ 140; wie viele Einträge genügen und was aus den Spalten folgen muss | fehlt |
| `kasten_s4.loesung_zeilen` | mindestens eine Zeile, je so viele Zellen wie `spalten` (`ERR_V42_LOESUNG`); zwei bis drei Zeilen zum Fall des Hefts | fehlt |

Die Spaltenköpfe folgen dem Pol-Typ, nicht der Gold-Einheit. Die Denkhilfe ist
im Heft leer; `loesung_zeilen` sieht nur die Lehrperson. Die Karten des Kastens
«Vertiefung» entstehen aus `quellen[]` (Abschnitt 9).

## 9. `quellen[]` der Medien-Spur

Genau eine Quelle mit `rolle: "pflicht"`, höchstens zwei mit
`rolle: "vertiefung"`, keine andere Rolle (`ERR_V42_R2`). Jeder `ref` ist eine
vorhandene Karte. Die Ersatzquelle steht **nicht** in `quellen[]`; sie hängt
über `ersatz_ref` an der Karte der Quelle.

| Feld | Quelle (`quellen[0]`) | Vertiefung |
|---|---|---|
| `ref` | `q-<n><h>-pflicht` | `q-<n><h>-vertiefung-1` / `-2` |
| `rolle` | `pflicht` | `vertiefung` |
| `fuer_leitfrage` | `[3, 4]`, wenn LF4 die Quelle einbezieht, sonst `[3]` | fehlt |
| `auftrag` | ≤ 220; Lese-, Hör- oder Sehauftrag, nennt die **QR-Seite** und verlangt die Fragen a) und b) | fehlt |
| `raster` | **fehlt** (`ERR_V42_RASTERREST`) | fehlt |
| `leitfrage_vertiefung` | fehlt | eine Frage, ≤ 100, vom Ausschnitt ganz getragen |
| `erwartung` | fehlt | Pflicht (`ERR_V42_LOESUNG`): was eine tragfähige Antwort enthält, mit Fundstelle (Absatz, Zeitmarke, Abschnitt); eigene Formulierung |

Verb im `auftrag` nach Typ: lesen (Artikel, Grafik, Rechtstext), hören (Audio),
ansehen (Video). Bei Audio und Video sagt der Auftrag, wie oft gehört bzw.
gesehen wird und dass a) mit Zeitmarke beantwortet wird.

**Vertiefung ohne Transkript** (nur Begleittext des Herausgebers im Archiv,
E23): Die `erwartung` stützt sich auf den Begleittext und endet mit dem Vermerk
«(Stand: Begleittext des Herausgebers, Audio nicht gegengehört.)» bzw. «Video
nicht gegengesehen». Trägt der Ausschnitt die Frage nur halb, wird die Frage
umformuliert (E17).

## 10. Karten zu LF3 und LF4, `methoden_ref_rezeption`

Im Heft 12 steht unter jeder Leitfrage eine Karte in Kurzform (`kurz`, ≤ 50
Wörter, `references/karten.md` §7). Der Kern trägt `karten.lf1`, `karten.lf2`,
`karten.produkt` (Phase 4); **die Spur trägt `karten.lf3` (S. 4) und
`karten.lf4` (S. 6)** — `ERR_V42_KARTE` je Spur, `ERR_V42_KARTE_KURZ`, wenn
die Karte keine Kurzform hat oder zu lang ist. Je Karte `ref` und `fuer`
(einheitenspezifisch); `kurz_beispiel` ersetzt das Kurzbeispiel der Kartei, wo
es wie ein Befund aus dem Heft aussähe.

| Grundlage | `karten.lf3.ref` |
|---|---|
| Lehrmittel-Abschnitt (ohne Medien) | **je Einheit gewählt und im Bericht begründet** (O8). Kandidat: «Lesen in fünf Schritten (SQ3R)» (`lm-17-1-sq3r`, Lehrmittel Kap. 17.1). **Nie `hko-quelle-raster`** (`ERR_V42_RASTERREST`) |
| Artikel, Rechtstext | Lesekarte nach Stand der Kartei (Kandidat wie oben) |
| Grafik, Datensatz | `hko-grafik-lesen` |
| Audio, Video | Stand der Kartei prüfen; eine eigene Hör- oder Sehkarte mit `kurz` gibt es heute nicht — der Bericht nennt sie als Vorschlag |

Auswahl vor dem Schreiben im Ordner `src/data/methoden/` nachsehen. Passt keine
Karte, schlägt der Bericht eine neue vor (Worker schreiben die Kartei nie;
`references/karten.md`).

`karten.lf4` ist die Karte, die den Entscheid stützt (etwa ein
Argumentationsschema) — in beiden Spuren meist dieselbe.

`methoden_ref_rezeption` bleibt für den Platzhalter `{ "ref": "__spur__" }` in
`methoden` (E3) und zeigt auf dieselbe Karte wie `karten.lf3`:

| Feld | Inhalt |
|---|---|
| `ref` | = `karten.lf3.ref` |
| `fuer` | wofür in diesem Heft, mit Seite: «für das Lesen der Quelle (S. 4)» bzw. «… des Lehrmittel-Abschnitts (S. 4)» |
| `beispiel` | ein Eintrag im Muster der Karte, an einem neutralen, erfundenen Gegenstand |

`beispiel` wird **immer** überschrieben (E15): Das Kartenbeispiel darf nicht
wie ein Befund aus der Quelle des Hefts aussehen. Weder Gegenstand noch Zahlen
des Hefts, der Quelle oder des KN. Bestehende Karten werden nicht geändert.

## 11. Fundstellen der Spur

Die Schritte 01–04 tragen im Kern `fundstelle` («S. 2», «S. 3», «S. 5»,
«S. 6» — wo der Baustein im Heft steht; der letzte Schritt, wenn er die
Kriterien nennt, steht selbst auf S. 9 und braucht keine). Weicht eine Spur ab, trägt sie
`fundstellen` parallel zu den Schritten (`null` = Kern gilt). Die Fundstelle
der Quelle ohne Medien ist eine Seite im Lehrmittel, nie Absatz oder Zeitmarke
(O2, O6). `check-zeiger` prüft, dass auf der genannten Heftseite steht, was
der Schritt verlangt.

## 12. `scaffold_90`

Ein Satz je Spur; überschreibt `lernfortschritt.scaffold_90` des Kerns. Er
nennt **nur Stützen, die es im Heft gibt** (E17): das Beispielbild auf S. 7,
die Satzanfänge und die Brücke zu LF3 (S. 4–5). Keine Beispielzeile, kein
Raster (O9, `ERR_V42_RASTERREST`).

## 13. Vorgaben für die Spur ohne Medien (PROJEKT.md §2, O1–O10)

Gelten für jedes Heft 12 mit `spuren.ohne_medien`.

| Nr. | Vorgabe | Wo in dieser Reference · Prüfung |
|---|---|---|
| O1 | **Gleiche Form wie mit Medien:** Anlass-Satz (ein Satz der Situation), a) Quelle, b) mein Fall, c) Baustein für Schritt 03. Kein Raster, keine Beispielzeile, kein Spaltenschema, kein «→ Begriff». | §5 · `ERR_V42_R1`, `ERR_V42_RASTERREST` |
| O2 | **Die Quelle ist der Lehrmittel-Abschnitt.** S. 4 trägt den Kasten «Lehrmittel-Abschnitt» (Kapitel, Seiten, Thema) statt der Quellenkarte mit QR. Fundstelle = Seitenzahl, nie Absatz oder Zeitmarke. Das Auftragsfeld nennt die Seiten. | §5 `abschnitt`, `auftrag` · `ERR_V42_R3` |
| O3 | **a) muss aus den genannten Seiten beantwortbar sein**, am Kapiteltext geprüft (E7, E23). Trägt das Kapitel die Frage der Medien-Spur nicht, bekommt die Spur ohne Medien ihre eigene a). Gleich bleibt nur `liefert`. Probe: a) Satz für Satz neben die Lösungszeile a) legen. b) darf auch bei «nicht im Lehrmittel» enden und sagt es dann. | §3 Schritt 2–3 · Lösungs-Audit |
| O4 | **Wortwahl einheitlich «Lehrmittel»**, nicht «Buch». | §5 · Gegenleser |
| O5 | **Keine Box «Wörter zur Quelle» ohne Medien.** Der Platz geht an a) oder bleibt leer. «Wörter für diese Seite» (S. 2, LF1) bleiben. | §6 · `ERR_V42_R3` |
| O6 | **Brücke «Von der Quelle zu mir»** (S. 5) und **Fundstellen** (Schritt-Text, → S. n) wie mit Medien. Fundstelle der Quelle = Seite im Lehrmittel. | §6, §11 · `ERR_V42_BUDGET`, `check-zeiger` |
| O7 | **Lösung:** `loesung.zeilen` mit den Labels `a)`, `b)`, `c) Beispiel`, `Gut, wenn`, jede Zeile mit Seite. `raster_zeilen` und `befund` entfallen. `quelle_ref` = Kapitel und Seiten, `quelle_stand` = Tag der Prüfung am Kapiteltext. Keine Wortfolge ab 14 Wörtern aus dem Lehrmittel. | §4 · `ERR_V42_LOESUNG`, `ERR_V42_RASTERREST`, `check-all` Leck |
| O8 | **Rezeptionskarte je Einheit zuteilen.** `hko-quelle-raster` beschreibt das Raster und entfällt; Kandidat ist «Lesen in fünf Schritten (SQ3R)» (Lehrmittel Kap. 17.1), gewählt wird je Einheit, begründet im Bericht. Neue Karten nur als Vorschlag im Bericht. | §10 · `ERR_V42_RASTERREST`, Bericht §1 |
| O9 | **Folgetexte ohne Rasterbegriffe:** Checkliste (keine Zeile «Jede Zeile hat einen Begriff»), `scaffold_90`, Schritt 03, Begleiter, KI-Toolbox, Auftragsbogen, Deck, Word, Lösungsdokument. | §12; Phase 4 §6, Phase 6, Phase 8 · Gegenleser |
| O10 | **Prüfung «kein Rasterrest»** für jede Einheit auf 11 Seiten, in beiden Spuren. | `ERR_V42_RASTERREST` (`check-v42`) |

Für die Spur **mit** Medien gelten dieselbe Fragenform, Wörter zur Quelle,
Brücke, Fundstellen und Karten (Handoff §3; Abschnitte 4–11).

## 14. Prüfregeln §11.5 Nr. 1–5 und Kopplung an den Kern

| Nr. | Regel | Code |
|---|---|---|
| 1 | Kern hat genau LF1 und LF2; jede Spur genau LF3 (`antwortform: "fragen"` mit `anlass` und genau 2 `fragen`) und LF4 (`pol_typ` gesetzt) | `ERR_V42_R1` |
| 2 | Medien-Spur: genau 1 `pflicht`, höchstens 2 `vertiefung`; Länge aus der Karte | `ERR_V42_R2`, `ERR_V42_R2_LAENGE` |
| 3 | Spur ohne Medien: LF3 mit `knoten_ref`, `abschnitt.{kap,seiten,thema}` und `auftrag`; **kein** `woerter_quelle`, **kein** `quellen` | `ERR_V42_R3` |
| 4 | mindestens eine Spur; keine Spur `ohne_medien`, wenn das Heft Rezeption mündlich oder audiovisuell verlangt | `ERR_V42_R4` |
| 5 | Pol-Typ A ≠ B je Spur; `lehrmittel_quelle` / `quelle_quelle` nur mit Medien | `ERR_V42_R5` |

Dazu `ERR_V42_LOESUNG` (Abschnitte 4, 8, 9), `ERR_V42_RASTERREST` (O10),
`ERR_V42_KARTE` und `ERR_V42_KARTE_KURZ` (Abschnitt 10), `ERR_V42_BUDGET`
(`bruecke` 2–3, `woerter_quelle` 3–4, LF3-`auftrag` und jede Frage ≤ 220 und
alle Zeichen- und Höhenangaben oben) und für jede eingebundene Karte die Regeln
aus `references/phase-q-quellen.md`, Abschnitte 6 und 8.

### Heft mit nur einer Spur

`spuren` trägt dann **nur den einen Schlüssel** (E3; `regel4` verlangt
mindestens eine Spur). Kein leeres Objekt, kein `null` für die fehlende Spur.

- Fehlt `ohne_medien` (Heft verlangt Rezeption mündlich oder audiovisuell):
  Ohne Quelle gibt es das Heft nicht.
- Fehlt `mit_medien` (Karte oder Archivtext fehlt, E23): Meldung im Bericht.
- `prinzip.pol_typ_verteilung.<A|B>` führt nur den Schlüssel der vorhandenen
  Spur. Die Regel «A ≠ B» gilt nur, wo beide Hefte dieselbe Spur haben.
- `abschluss.loesung.eigene_knoten` (Phase 6) führt nur die Schlüssel der
  vorhandenen Spuren, je zwei Begriffe (`regelLoesungen` läuft über `spuren`).
- Glossar-Einträge mit `spur` (Phase 7) nur für vorhandene Spuren.
- `methoden` behält den Eintrag `{ "ref": "__spur__" }`.

### Kopplung und Sprache

`check-einheiten` und `check-lf-loesung` setzen Kern und Spur zusammen und
prüfen **jede Spur für sich**. Jede vorhandene Spur muss allein bestehen.

| Regel | Code |
|---|---|
| nach dem Zusammensetzen genau 4 Leitfragen und 5 Schritte | `ERR_KOPPLUNG_NICHT_1ZU1` |
| jede Leitfrage hat `liefert`, 3–7 Wörter, ohne «Sie» / «Ihr» | `ERR_LF_LIEFERT_MISSING`, `WARN_LIEFERT_LAENGE`, `WARN_LIEFERT_VERBFORM` |
| Schritt 03 nennt «LF3», Schritt 04 «LF4» wörtlich im `hint` | `WARN_HINT_OHNE_ABSENDER` |
| kein Vorlauf («im Voraus», «bringen Sie … mit») und kein Querverweis auf das andere Heft in irgendeinem Text der Spur | `ERR_VORAUSSETZUNG_VOR_START`, `ERR_QUERVERWEIS_ALS_BEDINGUNG`, `WARN_QUERVERWEIS` |
| jede Leitfrage hat eine Lösung in den Grenzen von Abschnitt 4 und 7 | `ERR_LF_LOESUNG_MISSING`, `WARN_LF_LOESUNG_ZU_LANG` |

Auch `WARN_*` aus `check-einheiten` lassen das Tor rot. Folgen für das Schreiben:

- Schritt 03 und 04 stehen im Kern und gelten für beide Spuren. Was LF3 und
  LF4 **liefern**, ist darum in beiden Spuren dasselbe (`liefert` gleich), und
  die Schritte nennen nichts, was nur eine Spur hat (kein «Absatz der Quelle»
  im Schritt; die Belegart steht in `scaffolding.produkt` der Spur). Schritt 03
  nimmt c) auf, nie ein Raster.
- Verlangt die Spur etwas, das Schritt 03, Schritt 04 oder ein
  `indikator_produkt` nicht aufnimmt — oder umgekehrt —, wird die Spur
  angepasst, nicht der Kern (E14, `SKILL.md` Regel 7).
- Der Fall-Ausschluss (`ERR_V42_R9_FALL`) gilt in jedem Text der Spur.
- **Interaktion mündlich (R-INT).** Ist LF4 oder c) ein Gespräch (Partner,
  Rollenspiel), bekommt jede Gesprächsrolle einen eigenen Auftrag — wer fragt,
  wer antwortet, worauf die zuhörende Rolle achtet (Vorbild 3.3.1 B; Phase 4 §6).

**Wörter, die in Texten für Lernende nicht stehen** (alles ausser `loesung`,
`loesung_zeilen`, `erwartung`): «Spur», «Pflichtquelle» (heisst «Quelle»; dazu
«Ersatzquelle», «Vertiefung (freiwillig)»), Woche, Lektion, Minuten; im Heft 12
ausserdem «Raster», «Beispielzeile», «→ Begriff» und ohne Medien «Buch». Kein
Verweis auf den gemeinsamen Auftrag. Sie-Form. Gemeint ist Unterrichtszeit: Die
Dauer eines Produkts oder eines Ausschnitts («Statement von zwei Minuten») darf
stehen (`references/sprache.md` §2). Mehr: `references/sprache.md`.

## 15. Prüfen nach jeder Datei

```
node scripts/check-v42.mjs <ordner>
node scripts/check-lf-loesung.mjs <ordner>
```

`ERR_V42_DATEI` für noch fehlende Dateien ist erwartet; `ERR_V42_GLOSSAR` und
die Befunde zu `abschluss.loesung` lösen sich in Phase 6 und 7. Jeder andere
Befund zu `spuren.*` oder zu einer eingebundenen Karte wird sofort behoben.
`check-einheiten`, `check-zeiger` und die Leck-Prüfung laufen im Tor
(`references/phase-9-tor.md`). Im Worktree ohne Lehrmittel mit
`LEHRMITTEL=<Pfad zu material/_lehrmittel>` aufrufen.

**LF3 auf zwei Seiten läuft leicht über.** Seite 4 trägt Quelle bzw.
Lehrmittel-Abschnitt, Auftrag, Anlass, Wörter zur Quelle, a) und die Karte;
Seite 5 b) und c) mit der Brücke. Zeichenbudgets sind notwendig, nicht
hinreichend: Der Executor misst sein Heft **und** sein Dokument «Lösungen»,
bevor er abgibt (`references/phase-6-abschluss.md` §6, `references/lauf.md`
§6); `messen-v42` prüft 11 Seiten je Heft und Spur. (Herkunft: Berichte
`2026-10-03-121` §11 Nr. 2, `2026-10-03-221` §13 Nr. 1–2, `2026-10-04-331`
§10.)

**Wer `fall.json` schreibt:** Führt eine Spur eine erfundene Zahl oder Angabe
ein, die die Situation nicht nennt (in LF4, in der Denkhilfe, in einer
Lösung), trägt der Executor des Hefts sie in seine Teildatei `fall.<A|B>.json`
nach (`references/phase-4-heft-kern.md`, `references/belege.md` §6) — nie ein
Audit. (Herkunft: Auftrag 10, Stufe A; E38.)

## 16. Abgrenzung: LF3 im 8-Seiten-Bestand

Nur für Hefte **ohne** `heft_form` (Bestand vor Heft 12) und nur, wenn ein
alter Entwurf in seiner Form abgeschlossen wird. Neue EFZ-Hefte und jeder
Umbau folgen den Abschnitten 1–15; EBA folgt `eba-profil.md`.

- LF3 hat dort `antwortform: "raster"` mit `raster.spalten` (genau 4, letzte
  «→ Begriff»), `raster.zeilen: 4` und in der Lösung `raster_zeilen` (4 × 4,
  Spalte 1 mit Fundstelle) und `befund`; Labels der Lösungszeilen «Erwartet»,
  «Auch gültig», «Begriffe», «Befund», «Mit Ersatzquelle».
- Ohne Medien: `raster.knoten_ref`, `raster.auftrag`, `raster.beispielzeile`
  (zeichengleich mit `raster_zeilen[0]`), Spalten «Absatz · Kernaussage ·
  Beleg / Beispiel · → Begriff»; Rezeptionskarte `hko-quelle-raster`.
- Mit Medien: `raster.quelle_ref`, Spalten nach Typ der Quelle (Leitfaden §5),
  `quellen[0].raster` als Spiegel; der Quellen-Auftrag nennt die Spalten
  wörtlich (`ERR_V42_AUFTRAG_SPALTEN`).
- Kasten auf S. 4, Methoden auf S. 6, Arbeitsfläche S. 7, Abschluss S. 8.

Die vollständige Feldbeschreibung steht in `references/datenvertrag.md`
Abschnitte 3 und 4; was beim Umbau davon wegfällt, in `references/umbau.md`.
