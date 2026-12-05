# Gegenleser — feste Besetzung, Zeitpunkt, Aufträge

**EBA_2J:** Zuerst [eba-profil.md](eba-profil.md) lesen; dessen Abweichungen ersetzen die entsprechenden EFZ-Regeln dieser Reference.


Die Skripte des Tors prüfen Längen und Struktur, nicht Sinn. Was Lernende beim
Bearbeiten stolpern lässt, findet nur, wer das Dokument bearbeitet. Darum gehört
zu jeder Einheit eine feste Besetzung von Gegenlesern. Sie berichten nur; sie
ändern nichts.

Herkunft: `docs/upgrade-v4.2/REVIEW-lernende-t2.md` (neun Lesende an 2.3.1 und
2.1.1, Abschnitt 8: woher die Fehler kamen).

**Was Gegenleser nicht leisten.** Es sind Modelle in einer Rolle: Sie lesen
Text, sehen kein Seitenbild und hören kein Audio. Zeitmarken und Verständlichkeit
der Audios hört ein Mensch gegen; Überlauf und Feldgrössen prüft `messen-v42`
und ein Blick aufs Papier; Zeiten sind Schätzungen. Der Bericht sagt das.

## 1. Besetzung

| Gegenleser | Anzahl | Bekommt | Fängt |
|---|---|---|---|
| **Lernende/r, Profil a** (stark, schnell, liest genau) | je Heft und vorhandener Spur | Seitentext des Hefts; Spur mit Medien: QR-Seite und Quelle; die genannten Lehrmittelseiten | Widersprüche zwischen Seiten, Aufträge, die das Material nicht trägt, vorweggenommene Entscheide |
| **Lernende/r am Auftragsbogen**, Profil a | 1 je Einheit | Seitentext des Auftragsbogens, dazu die Seiten beider Hefte, die `heft_bezug` nennt (Heft 12 meist S. 7, 9, 11–12; Bestand: S. 4 und 8) | Schritte ohne Abgabe, Kriterien ohne Auftrag, Fall passt nicht zu den Heften |
| **Sweep** | 1 je Einheit | alle Dateien der Einheit | «ß», Platzhalter, Fall-Begriffe, Anrede; im Heft 12 Rasterbegriffe in Folgetexten (O9) |
| **Kohärenz-Leser** (Heft 12) | 1 je Einheit | `herausforderung_A/B.json`, `prinzip.json`, `kn.json`, Bauplan-Tabelle «KN-Anforderung → Ort in A/B» | die festen Fragen R-KN1, R-KN2, R-INT, R-SPF (Abschnitt 4.5) |
| **Fragen-Probe** (R-PROBE-FRAGE, seit 05.12.2026) | je Heft und vorhandener Spur | dasselbe Paket wie die Lernenden (Abschnitt 3: Heft und Quelle bzw. genannte Lehrmittelseiten), **ohne Lösungen** (ausser Lösungszeile a) für O3); dazu S. 1 eines anderen Hefts (Transplantationstest) | Fragen, die Zusatzmaterial brauchen oder den Fall nicht brauchen; Leitfrage-Hälften ohne LF; «Ihr/Ihre» für Fall-Dinge; a) nicht aus dem Ausschnitt lösbar (O3) — Abschnitt 4.6 |

Modell: Sonnet. Jede/r Lernende — auch am Auftragsbogen — gibt neben dem
Lesebericht **das eigene Produkt als Datei** ab (Abschnitt 4.1); daran hängt
die Lösbarkeitsprobe. Nicht zur festen Besetzung gehören das Profil «Deutsch
als Zweitsprache, B1» (Entscheid E31: Befunde zu Sprachlast und Zeitbedarf für
B1 werden nicht bearbeitet) und das Profil «wenig Lust, macht das Minimum»;
dieses lohnt sich für eine Stichprobe, wenn die Frage ist, was übersprungen
wird.

**Nicht Gegenleser, aber Teil jedes Laufs: die drei Audits**
(`references/audits.md`). Die Gegenleser finden Bearbeitbarkeit, nicht
Wahrheit; die Audits geben je eine Datei ab, die ein Skript prüft:

| Audit | Modell | Anzahl | Prüft | Gibt ab |
|---|---|---|---|---|
| **Lösungs-Audit** | Opus | je Heft und vorhandener Spur, dazu 1 für den Auftrag | jede Lösung gegen Quelle und Lehrmittel — **blind gelöst, dann verglichen** | `belege.json` |
| **Fakten-Audit** | Opus, mit Netz | 1 je Einheit | jede Rechts- und Sachaussage gegen Gesetz und Amt | `fakten.json` |
| **Lösbarkeitsprobe** | Sonnet | je Produkt eines Lernenden-Gegenlesers | ob ein sorgfältiges Produkt die höchste Stufe erreichen kann, der Form des Lösungsbilds entspricht und LF4 eine echte Wahl lässt | `probe.json` |

**Zahl der Agenten je Lauf**, bei zwei Heften mit je zwei Spuren: vier Lernende,
ein Bogen-Leser, ein Sweep, im Heft 12 ein Kohärenz-Leser (sieben, Sonnet), dazu seit
05.12.2026 vier Fragen-Proben (Sonnet, Abschnitt 4.6; in der Summe unten nicht mitgezählt) · fünf Lösungs-Audits (Opus) · ein
Fakten-Audit (Opus) · fünf Lösbarkeitsproben (Sonnet) — **achtzehn** (ohne Kohärenz-Leser siebzehn). Bis
07.10.2026 waren es elf: Das Lösungs-Audit lief mit vier Agenten auf Sonnet,
las die Lösung zuerst und gab Prosa ab; die Lösbarkeitsprobe gab es nicht. Wer
wann läuft und was gleichzeitig laufen darf: `references/lauf.md` §4–§5.
(Herkunft: Rückblick `docs/upgrade-v4.2/RUECKBLICK-produktion-2026-10-06.md`
§4, §5.2, §5.3; ENTSCHEIDE E38, Stufe C.)

## 2. Zeitpunkt

**Nach der letzten Reparatur- oder Kürzungsrunde, nicht nach dem ersten grünen
Tor.** Reihenfolge im Lauf:

1. Tor grün im ersten Durchgang (`references/phase-9-tor.md` §1), Messung ohne
   Überlauf.
2. Gegenleser, alle parallel — daneben Lösungs-Audit und Fakten-Audit; die
   Lösbarkeitsprobe, sobald ein Produkt vorliegt (`references/audits.md` §1.3).
3. Befunde nachprüfen (Abschnitt 5) — auch jedes Urteil der Audits, das nicht
   «stimmt» bzw. «belegt» heisst, und jeden Befund der Probe —, Aufträge an die
   Executors, Tor neu.
4. Hat Schritt 3 sichtbaren Text geändert — auch nur durch Kürzen wegen
   Überlauf —, lesen die Lernenden-Gegenleser der betroffenen Dokumente die
   **geänderten Seiten** noch einmal. Erst wenn eine Runde nichts Sichtbares mehr
   ändert, ist das Gegenlesen abgeschlossen.

Höchstens drei Runden (wie `phase-9-tor.md` §2). Was danach offen ist, steht im
Bericht unter «Offen». Ändert Phase 10 noch Text oder eine Lösung, wird dort
erneut gelesen (`references/phase-10-abschluss.md` §4) — die Runden zählen
zusammen.

## 3. Paket für die Lernenden-Gegenleser

Der Orchestrator bereitet je Gegenleser **eine** Datei vor; der Gegenleser liest
nichts sonst.

```
node scripts/export-v42.mjs <ordner> --out <tmp>
node .claude/skills/bbw-hko-heft-v42/scripts/seitentext.mjs <tmp>
```

`seitentext.mjs` schreibt je Heft und für den Auftragsbogen den sichtbaren Text
mit Seitenmarken nach `<tmp>/text/`. Dazu ins Paket:

- **Spur mit Medien:** der Text der QR-Seite (`/m/<ordner>`, Abschnitt des
  Hefts) und der Ausschnitt aus `gewaehlt\quelle.md` im Archiv — **nur** Titel,
  Herausgeber, Datum, Typ, «Wer spricht» und der Text des Ausschnitts. Nicht:
  Prüfnachweis, Bauplan-Verweise, URLs, Hinweise an die Redaktion. Dazu der
  Satz, dass der Text als das Gehörte, Gesehene oder Gelesene gilt.
- **Lehrmittel:** nur die Seiten, die das Heft ausdrücklich nennt (Marker der
  Kapiteldatei), nicht das ganze Kapitel.
- **Auftragsbogen:** S. 4 und 8 beider Hefte als das, was die Person mitbringt.
- **Nie:** Begleiter, Lösungen, Bauplan, Prinzip, KN.

**Paket ansehen, bevor es hinausgeht.** Die Dateien `quelle.md` im Archiv haben
nicht alle dieselbe Form (mit oder ohne Abschnitt «Text des Ausschnitts», Text
nach der ersten Trennlinie, Absätze mit oder ohne Zwischentitel gezählt, eine
Grafik statt Text) und tragen Windows-Zeilenenden. Ein Paket, das nur den Kopf
der Quelle enthält, liefert eine wertlose Lesung: Steht der Text des
Ausschnitts wirklich darin? (Herkunft: Berichte `2026-10-04-321` §10,
`2026-10-04-411` §10, `2026-10-06-4.3.1_vielfalt_untersuchen` §10.)

## 4. Aufträge

### 4.1 Lernende (Heft und Auftragsbogen)

Rolle voranstellen — ein Satz, den der Orchestrator **je Einheit herleitet**,
nie aus einem früheren Lauf übernimmt:

> Du bist Lernende/r `<lehrgang>` im `<lehrjahr>`. Lehrjahr, `<alter>` Jahre
> alt, `<profil>`. Du weisst nur, was in deinem Paket steht.

| Platzhalter | Herleitung |
|---|---|
| `<lehrgang>` | aus `lehrgang` der Hefte (`herausforderung_A.json`): `EFZ_3J` → «EFZ, dreijährige Lehre», `EFZ_4J` → «EFZ, vierjährige Lehre». Gilt die Einheit für zwei Lehrgänge (`set.json › lehrgaenge`), zählt der kanonische |
| `<lehrjahr>` | das Lehrjahr des Themas im Datensatz dieses Lehrgangs (`public/nrlp_3j.json` bzw. `nrlp_4j.json`, `themen[].lehrjahr` für das Thema aus `nrlp.themen`); der Bauplan §1 nennt es in der Zeile «Thema» — am Datensatz nachsehen, nicht dem Bauplan glauben. Dieselbe Zahl steht in `persona.beruf` der Hefte |
| `<alter>` | 15 + Lehrjahr (16 im ersten, je Lehrjahr ein Jahr mehr) |
| `<profil>` | das Profil aus Abschnitt 1, ausgeschrieben («stark, schnell, liest genau») |

Der Auftrag unten nennt Leitfragen statt Seitenzahlen, weil Heft 12 und der
8-Seiten-Bestand verschiedene Seiten haben; die Seitenfolge des Hefts ist im
Renderer fest (`HEFT_SEITEN` und `seiteVonFeld` in `scripts/lib/pruefung.mjs`,
Heft 12: `S12` in `src/lib/einheiten/v42-profil.ts`); ebenso die Punkte 0 bis 3 (vier
Stufen je Kriterium, `datenvertrag.md`). `check-skelette.mjs` prüft die
wörtlichen Auftragszeilen dieser Datei auf ein festes Lehrjahr, einen
Lehrgang, ein Alter, ein Modell mit Version und einen absoluten Pfad.
(Herkunft: Berichte `2026-10-04-411` §10 — «1. Lehrjahr» war für Thema 4
falsch — und `2026-10-06-5.2.1_gesetze_veraendern` §11; Rückblick §5.4;
Auftrag 10, Stufe D Nr. 3; ENTSCHEIDE E38, Stufe D.) Dann wörtlich:

> Arbeite das Dokument von Seite 1 bis zum Schluss durch, in der Rolle. Halte je
> Seite fest: (1) was ich hier tun soll, in meinen Worten — oder dass ich es
> nicht verstehe; (2) meine Antwort bzw. mein Produkt, so wie ich es wirklich
> schreiben würde; (3) wo ich hängen bleibe: Wort, Satz, Auftrag, fehlende
> Angabe, Widerspruch zu einer anderen Seite — mit Seite und exaktem Wortlaut in
> «…»; (4) geschätzte Zeit. Dann kritisch, aus meiner Sicht: Trägt die Quelle
> bzw. der Lehrmittel-Abschnitt die Fragen von LF3? Weiss ich bei jedem
> Schritt, was ich abgebe, und finde ich die Seite, auf die er verweist?
> Kann ich das Produkt mit dem, was auf den Seiten steht, wirklich herstellen?
> Hilft mir das Beispielbild beim Auftrag oder führt es mich in die Irre? Verstehe
> ich die Kriterien und kann ich mich einschätzen? Was würde ich überspringen?
> Beim Auftragsbogen zusätzlich: Brauche ich die Hefte wirklich? Weiss ich, was
> auf welche Seite gehört? Nenne am Schluss die drei Stellen, die mich am
> meisten gestört haben, mit Seite und Wortlaut. Nichts beschönigen, nichts
> reparieren, keine Verbesserungsvorschläge, keine Subagenten.
>
> Gib dazu dein **Produkt als eigene Datei** ab, so sorgfältig, wie du es als
> starke Lernende abgeben würdest — ohne Kommentar, ohne Kritik: (1) alles, was
> «Das geben Sie ab» verlangt, vollständig und in der verlangten Form (Tabelle
> als Tabelle, jede Zeile, jeder Satz); (2) deine Antwort auf die Frage der
> LF4 im Wortlaut, und darunter eine Zeile «Ebenso vertretbar wäre:
> …» — oder «Eine zweite vertretbare Antwort sehe ich nicht, weil …»; (3) deine
> Selbsteinschätzung: je Kriterium die Punkte 0 bis 3 und die Stelle im Produkt,
> auf die du dich stützt. Beim Auftragsbogen: beide Produkte, und statt LF4 die
> Frage des Auftrags.

«Durcharbeiten und die Antworten hinschreiben» ist der Kern: Dass ein
Lehrmittel-Abschnitt eine Frage nicht trägt, fällt erst auf, wenn jemand den
Befund schreiben muss. «Lies und beurteile» findet das nicht.

Rückgabe: **zwei Dateien** im Temp-Ordner des Laufs, ausserhalb des Repos —
der Lesebericht (Tabelle je Seite mit vier Spalten, die kritischen Antworten,
die drei Stellen, die Zeitsumme; höchstens 120 Zeilen) und das Produkt
`<tmp>/gegenleser/produkt.<heft>.<spur>.md` (beim Auftragsbogen
`produkt.auftrag.beide.md`). An den Orchestrator zurück: beide Pfade und die
drei Stellen. Das Produkt geht unverändert an die Lösbarkeitsprobe
(`references/audits.md` §4) — der Lesebericht nicht. (Herkunft: Rückblick
§5.2, Zeile «Aufgabe nicht lösbar, keine echte Wahl»; Auftrag 10, Stufe C
Nr. 3; ENTSCHEIDE E38.)

### 4.2 Lösungs-Audit — steht in `audits.md`

Das Lösungs-Audit ist kein Gegenleser mehr: Es löst jede Aufgabe **blind** an
Quelle und Lehrmittel, vergleicht erst dann mit der Lösung und gibt
`belege.json` ab, die `check-belege` prüft. Paket, Auftrag, Urteile und die
Prüfung nach jeder Änderung einer Lösung: `references/audits.md` §2. Das
frühere Verfahren dieses Abschnitts (Sonnet, las die Lösung zuerst, gab Prosa
ab) gilt nicht mehr. (Herkunft: Rückblick §5.1, §5.3; ENTSCHEIDE E38, Stufe C.)

### 4.3 Sweep

Über alle Dateien: «ß», Platzhalter, Transliterationen
(`references/umlaute.md`), Fall-Begriffe (`references/sprache.md` §7.1) und
Anrede (`references/sprache.md`).

### 4.4 EBA: Fachlektorat (Lehrperson und Fachlektorin)

Für EBA zusätzlich zu 4.1 ein Fachlektorat am Export (`export-v42`), Vorbild die
Argon-Gegenlesungen vom 03.11.2026 (`docs/cloud-run/laeufe/2026-11-03-*/GEGENLESUNG-argon.md`).
Modell: ein anderes als das erzeugende. Auftrag wörtlich:

> Du bist erfahrene EBA-Lehrperson und kritische Fachlektorin. Spiele Heft A,
> Heft B, Auftragsbogen und Kompetenznachweis als Lernende/r durch und schreibe
> jede Antwort hin. Prüfe dann: (1) **Verweise** — zeigt jede Seiten-, Tabellen-,
> Raster-, Info-Karten-, Leitfragen- und Methodenangabe auf etwas, das gedruckt
> existiert und den versprochenen Inhalt hat? Weiss ich bei jedem Schritt, wo ich
> schreibe? (2) **Vorwegnahme** — rechnet oder entscheidet eine Info-Karte, ein
> Beispiel oder eine Folgeaufgabe den Fall schon vor? (3) **Fragen** — ein Auftrag,
> eindeutig; antwortet die Lösung genau darauf, ohne Zusatz? Steht jede Zahl der
> Lösung im Heft? (4) **Hilfen** — führt jeder Satzanfang zur Musterlösung dieser
> Leitfrage? Passen Denkhilfe-Spalten, Methodenkarten und Kriterien zum Produkt und
> Modus? (5) **Sachrichtigkeit** — jede Rechts- und Zahlenaussage am Erlass bzw.
> an der Quelle, mit Zuständigkeit, Bedingung und Geltungsbereich; jede Rechnung
> nachrechnen. (6) **A2** — Satzlänge, Nebensätze, Paragraphen, Sie/Ich. (7)
> **Kopien** aus der Gold-Einheit. (8) **Begleiter** gegen `eba-profil.md` §6.7.
> Befunde A (muss vor Unterricht) / B (sollte) / C (klein), je mit Datei + Feld,
> Wortlaut, was falsch ist, Beleg, Vorschlag. Nichts ändern.

Die Regeln, gegen die das Lektorat liest, stehen in `eba-profil.md` §6; was davon
zählbar ist, hat `check-eba` vorher schon gefunden.

### 4.5 Kohärenz-Leser: feste Fragen R-KN1, R-KN2, R-INT, R-SPF (Heft 12)

Die Kohärenzprüfung vom 02.12.2026 (`docs/heft-12/PROJEKT.md` §7; Vorlage des
Laufs: `.agents/pruef-kohaerenz/brief.md`, falls vorhanden) fand die Lücke
zwischen Heften und KN. Was davon zählbar ist, prüft das Tor (R-KN3
`ERR_KOH_KN3`, R-SPF-Bezug `ERR_KOH_SPF`, `references/phase-9-tor.md` §0). Den
Sinn prüft dieser Gegenleser, nur lesend, in jedem Lauf mit Heft 12. Auftrag
wörtlich:

> Du prüfst die Einheit `<ordner>`, nur lesend. Lies beide Hefte (Kern und
> jede Spur), `prinzip.json`, `kn.json` und im Bauplan die Tabelle
> «KN-Anforderung → Ort in A/B». Beantworte je Heft A und B diese vier Fragen,
> jede mit «ok» oder mit Feldpfad und Wortlaut in «…» (höchstens zwölf Wörter):
> (R-KN1 Abdeckung) Hat jeder Inhalt, jede Rechnung und jede Form, die der KN
> verlangt (Fall, Fragen, Aufgaben, Stufentexte), eine Leitfrage oder einen
> Schritt in A oder B, der genau das übt? Behauptet `kn_aktivierung` eine
> Übung, die im Heft fehlt? (R-KN2 Fachgespräch) Bietet der KN ein
> Fachgespräch oder Rückfragen an: Übt mindestens ein Heft das Antworten auf
> Rückfragen — wo? (R-INT Rollen) Verlangt ein Heft eine Interaktion mündlich
> (Gespräch, Rollenspiel, Runde): Hat jede Rolle — sprechende Person und
> Gegenüber oder Zuhörende — einen eigenen Auftrag? (R-SPF Spannungsfeld) Führt
> das Spannungsfeld von Seite 1 auf das Zentrum des Prinzips zurück, ist die
> Verbindung im Heft sichtbar, entscheidet LF4 genau diese Spannung, und
> bewerten die Stufen nur, was das Produkt verlangt? Zum Schluss: Was deckt der
> KN ab, das keines der Hefte vorbereitet? Kein Befund ohne Feldpfad; was du
> nicht sicher prüfen konntest, heisst «(unsicher)». Nichts ändern, keine
> Subagenten.

Rückgabe: eine Tabelle «Frage · A · B» mit Schwere (hoch, mittel, gering) je
Befund. Jeder Befund geht durch die Nachprüfung (Abschnitt 5); ein bestätigter
Befund zu R-KN1 oder R-KN2 ist Kürzel E und wird im Heft (Leitfrage, Schritt)
oder im KN behoben, nie durch eine Behauptung in `kn_aktivierung`.

### 4.6 Fragen-Probe: R-PROBE-FRAGE und O3 je Spur (Entscheid Pietro 05.12.2026)

Herkunft: Audit `audit-leitfragen-situation.md` im Dispatch-Ordner heft12 (05.12.2026) — kein Skript und kein bisheriger Gegenleser prüfte die **Frage** gegen
S. 1. Feste Aufgabe in jedem Lauf und bei jeder Anpassung einer bestehenden Einheit, je Heft und
vorhandener Spur, Sonnet, nur lesend. Regeln dahinter: R-FALL, R-INVENTAR
(`references/phase-4-heft-kern.md` §4.1). Vorlage wörtlich:

> Du bist Lernende/r im ersten Lehrjahr und bekommst nur das Heft `<ordner>` Heft `<A|B>`, Spur
> `<ohne|mit> Medien` (Seitentext) und die Quelle bzw. die genannten Lehrmittelseiten — keine
> Lösungen ausser der Lösungszeile a) von LF3. Dazu Seite 1 eines anderen Hefts
> (`<anderer ordner>`). Nur lesen, nichts ändern, keine Subagenten.
> 1. **Je Frage** (LF1, LF2, LF3 a/b/c, LF4, Schritte 01–05) ein Urteil:
>    **lösbar** (mit Heft und Quelle) · **braucht Zusatz** (was fehlt: Zahl, Dokument, Werkzeug,
>    Stelle) · **Fall fehlt** (die Frage verlangt einen Fakt über die Person von S. 1, den S. 1
>    nicht nennt). Zitiere das Fehlende in «…» (höchstens zwölf Wörter).
> 2. **Transplantationstest** je Frage: Bleibt sie lösbar, wenn S. 1 durch die fremde Seite 1
>    ersetzt wird? «ja» heisst: Der Fallbezug fehlt (die Frage braucht den eigenen Fall nicht).
>    Ausnahme: LF1 (Begriffe) darf «ja» sein.
> 3. **Leitfrage in Hälften:** Teile die Leitfrage auf S. 1 in ihre Hälften (Pole, Teilfragen).
>    Nenne je Hälfte die LF, die sie bedient — oder «keine».
> 4. **Wem gehört was?** Jede Stelle mit «Ihr/Ihre …» für eine Person oder ein Ding, das nur S. 1
>    kennt (R-FALL), und jedes Dokument oder Werkzeug, auf das eine Frage zeigt und das weder im
>    Heft noch in der Quelle steht (R-INVENTAR).
> 5. **O3 (LF3 a)):** Lege a) Satz für Satz neben die Lösungszeile a) und den Ausschnitt bzw. die
>    genannten Seiten. Steht jeder verlangte Punkt im Ausschnitt? Sonst Zeile und fehlende
>    Fundstelle.
> Rückgabe: Tabelle «Frage · Urteil · Transplantation · Zitat», darunter die Hälften der Leitfrage
> und die Listen aus 4 und 5. Was du nicht sicher prüfen konntest, heisst «(unsicher)».

**Auswertung:** «braucht Zusatz», «Fall fehlt», ein «ja» im Transplantationstest ausser LF1, eine
Hälfte ohne LF und jede Stelle aus 4 und 5 gehen durch die Nachprüfung (Abschnitt 5). Bestätigt
heisst Kürzel E (Frage oder S. 1 ändern), nie eine Erklärung im Begleiter. Die Warnungen
`WARN_FALL_*` und `WARN_LF_WERKZEUG` aus `check-v42` gehen der Fragen-Probe als Hinweisliste mit;
sie ersetzen sie nicht.

## 5. Nachprüfung — jeder Befund, bevor er zum Auftrag wird

Der Orchestrator prüft **jeden** Befund am Dokument: Steht der Wortlaut auf
dieser Seite? Stimmt der behauptete Widerspruch? Was nicht stimmt, fällt weg,
mit Vermerk im Bericht (im Review T2 waren es sechs, vier davon Artefakte der
Textaufbereitung). Dann ordnen:

| Kürzel | Ursache | Geht an |
|---|---|---|
| E | Fehler dieser Einheit | Executor der Datei, als genauer Auftrag |
| S | Regel oder Lücke der Skill, Skript, Methodenkarte, Lehrmittel | Bericht, Abschnitt «Offen» (`assets/bericht-template.md`) — im Lauf nicht ändern |
| R | fester Text oder Layout des Renderers | Bericht, wie S |
| Q | Quelle | Bericht; die Quelle wechselt der Lauf nicht |
| V | so gewollt (Sie-Form, Ich-Situation, feste Seitenfolge) | nur zählen |

Zuerst die sechs Fragen der Sinnprobe (`phase-9-tor.md` §3 Nr. 9) beantworten —
sie sind die Stellen, an denen 2.3.1 und 2.1.1 gefehlt haben.

**Rückweg bei S und R.** Ein Punkt mit Kürzel S oder R steht kaum nur in
dieser Einheit: Vor dem Bericht läuft je Punkt
`node scripts/gleiche-stelle.mjs "<feldpfad>" "<muster>" --ohne <ordner>`, und
die Trefferzahl je Einheit steht beim Punkt (`phase-9-tor.md` §5). In
`docs/cloud-run/OFFEN.md` (sobald vorhanden) heissen die Arten S (Skill,
Skelett, Skript), K (Karte) und R (Renderer); ein Fehler in einer bestehenden
Karte steht im Bericht weiter unter S. Erzeugt ein S-Punkt in jeder neuen
Einheit denselben Fehler, bekommt er dort den Vermerk `[erzeugt Fehler]` — der
sperrt den nächsten Start (`lauf.md` §3 Zeile 9).

## 6. Im Bericht

Je Gegenleser: Zahl der Befunde, was übernommen wurde (mit Auftrag an wen), was
nicht und warum, was nach Nachprüfung wegfiel. Dazu: in welcher Runde zuletzt
gelesen wurde, die Zeitsumme je Heft der Lernenden-Gegenleser gegen den
Seitenplan, und was kein Gegenleser prüfen konnte (Audio, Seitenbild). Die
Audits stehen im selben Abschnitt des Berichts, in der Form aus
`references/audits.md` §5.
