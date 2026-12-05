# Warnungen Fallbezug — Heft 12

Erzeugt mit `node scripts/fallbezug-warnungen.mjs` (Regeln R-FALL / R-INVENTAR, Entscheid Pietro 05.12.2026). Nur Warnungen, kein Befund — `check-v42` bleibt grün.

## Zählung

| Code | Anzahl |
|---|---|
| WARN_FALL_POSSESSIV | 16 |

Je Einheit: 1.1.1_ausbildung_kommunizieren 0 · 1.1.1_konflikt_kommunizieren 0 · 1.1.1_rechte_verstehen_nutzen 0 · 1.2.1_lernzeit_planen 0 · 1.2.2_ki_kompetenznachweis_vorbereiten 0 · 1.3.1_konsum_verantworten_v42 5 · 2.1.1_informationen_hinterfragen 1 · 2.2.1_ausgrenzung_analysieren 0 · 2.2.1_meinungsfreiheit_reflektieren 0 · 2.3.1_anliegen_vertreten 0 · 2.4.1_haltung_zeigen 0 · 2.5.1_klimaveraenderung_diskutieren 0 · 3.1.1_konsum_verantworten_3j 7 · 3.2.1_ernaehrung_nachhaltig_gestalten 2 · 3.2.1_konsumfolgen_beurteilen 0 · 3.3.1_kaufvertrag_beurteilen 0 · 4.1.1_wohlbefinden_staerken 0 · 4.2.1_risiken_absichern 0 · 4.3.1_vielfalt_untersuchen 0 · 5.2.1_gesetze_veraendern 0 · 5.4.2_internationale_entscheide_wirken_4j 1

## Abgleich mit dem Audit (Stand 05.12.2026, 63 Warnungen)

Audit: `audit-leitfragen-situation.md` im Dispatch-Ordner heft12, 64 Befunde. Gezählt je Audit-Befund (Einheit + Heft + LF/Schritt).

- **Gefangen: 15 von 64 Befunden (23 %)** — 13 der 19 M2-Befunde (Possessiv-Verwechslung, 68 %): 1.1.1 Ausbildung A LF3, 1.1.1 Rechte A LF3 mit, 1.2.1 B LF3b, 2.1.1 A LF3b mit, 2.2.1 Meinungsfreiheit B LF3b, 2.5.1 A LF2/LF3b, 2.5.1 B LF2 und LF3b, 3.1.1 B Intro/Schritte, 4.2.1 A LF3, 4.2.1 B LF3b, 5.4.2 A LF3; dazu 3.2.1 Konsumfolgen B LF2 (Tornetze, ZAHL_FREMD), 1.2.2 B (KI, WERKZEUG), 5.2.1 A (geteiltes Dokument, WERKZEUG).
- **Nicht gefangen: 49** — M4 (trivial), M5 (zweite Hälfte der Leitfrage ohne LF, Fakt fehlt), M6 (Lösung setzt Annahmen voraus, meist ohne Zahl: Turnier, altes Handy), M7 (Kapitel trägt die Antwort nicht). Das ist Sinnprüfung: R-PROBE-FRAGE (`gegenleser.md` §4.6). Bei M2 entgehen dem Skript «Ihr Rückblick» (1.2.1 A, S. 1 nennt keinen Rückblick) und Sätze ohne Possessiv («Vor drei Wochen haben Sie die Kopfhörer bestellt», 1.3.1 A).
- **Warnungen auf Audit-Befunden: 35 von 63.** Weitere 21 sind nach R-FALL berechtigt, standen aber nicht im Audit (S. 1 nennt das Ding mit «mein …» oder die Person: 1.1.1 Konflikt «Übungstermin», 1.1.1 Rechte LF1/LF2 «Ferienplan», 1.2.1 A «Plan», 2.1.1 A «Standort», 3.2.1 Ernährung A «Verein», 3.2.1 Konsumfolgen A «Kauf/Sammelbestellung/Warenkorb», 3.3.1 A «Shop/Kollegen», 4.3.1 A «Lehrbetrieb», 1.1.1 Ausbildung A «Betrieb»).
- **Strittig: 6** — 1.3.1_konsum_verantworten_v42 B «Ihr Budget / Ihrer Kollegin»: das Audit liest Heft B als echtes Leben, beim textgleichen 3.1.1 B aber als Fall. Klären: Ist das Budget das der Lernenden (dann Marke «aus Ihrem Alltag») oder das von S. 1?
- **Fehlalarme: 6 (~10 %)** — 5 × ZAHL_FREMD in Lösungen der Medien-Spur, deren Zahlen aus einer Grafik der Quelle stammen, die das Archiv nicht als Text führt (1.3.1 B 8,8 / 10,4; 4.3.1 B 49 / 51 / 2,4), und 4.3.1 B «Ihrer Wohngemeinde» (echte Gemeinde der Lernenden).

Justierung (Fehlalarme gesenkt von 363 auf 63): Possessiv nur bei Personen aus dem Umfeld, «Ihr Unfall», Nomen mit «mein …» auf S. 1 (ohne eigene Produkte wie Urteil, Position, Brief) und Fall-Dingen, die S. 1 nennt; «Ihr Fall» ist nach Definition erlaubt. Zahlen: Seitenlisten, Zeitmarken, Wortzahlen, Spannen und Jahreszahlen fallen weg; in der Lösung nur Beträge/Prozente, belegt durch Quellenkarte samt Archivtext, Kapitelverweis, Grafik/Tabelle oder einfache Rechnung (Summe, Differenz, Produkt, ×12, Anteil in %); Kern-LF nur gegen S. 1.

## Liste

| Einheit | Heft | Code | Feld | Meldung |
|---|---|---|---|---|
| 1.3.1_konsum_verantworten_v42 | B | WARN_FALL_POSSESSIV | leitfragen[0].scaffolding.produkt | «Ihr Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 1.3.1_konsum_verantworten_v42 | B | WARN_FALL_POSSESSIV | leitfragen_intro | «Ihr Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 1.3.1_konsum_verantworten_v42 | B | WARN_FALL_POSSESSIV | leitfragen_intro | «Ihres Budgets» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 1.3.1_konsum_verantworten_v42 | B | WARN_FALL_POSSESSIV | handlungsprodukt.schritte[0].hint | «Ihr Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 1.3.1_konsum_verantworten_v42 | B | WARN_FALL_POSSESSIV | handlungsprodukt.schritte[1].hint | «Ihrem Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 2.1.1_informationen_hinterfragen | A | WARN_FALL_POSSESSIV | spuren.mit_medien.leitfragen[1].scaffolding.strategien[1] | «Ihres Standpunkts» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.1.1_konsum_verantworten_3j | B | WARN_FALL_POSSESSIV | leitfragen[0].scaffolding.produkt | «Ihr Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.1.1_konsum_verantworten_3j | B | WARN_FALL_POSSESSIV | spuren.mit_medien.leitfragen[0].fragen[1] | «Ihrem Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.1.1_konsum_verantworten_3j | B | WARN_FALL_POSSESSIV | leitfragen_intro | «Ihr Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.1.1_konsum_verantworten_3j | B | WARN_FALL_POSSESSIV | leitfragen_intro | «Ihres Budgets» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.1.1_konsum_verantworten_3j | B | WARN_FALL_POSSESSIV | handlungsprodukt.schritte[0].hint | «Ihr Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.1.1_konsum_verantworten_3j | B | WARN_FALL_POSSESSIV | handlungsprodukt.schritte[1].hint | «Ihrem Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.1.1_konsum_verantworten_3j | B | WARN_FALL_POSSESSIV | handlungsprodukt.schritte[2].hint | «Ihrem Budget» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.2.1_ernaehrung_nachhaltig_gestalten | A | WARN_FALL_POSSESSIV | spuren.ohne_medien.leitfragen[0].fragen[1] | «Ihres Vereins» — Ding aus S. 1: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 3.2.1_ernaehrung_nachhaltig_gestalten | A | WARN_FALL_POSSESSIV | spuren.mit_medien.leitfragen[0].fragen[1] | «Ihres Vereins» — Ding aus S. 1: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
| 5.4.2_internationale_entscheide_wirken_4j | A | WARN_FALL_POSSESSIV | spuren.mit_medien.leitfragen[0].fragen[1] | «Ihrem Betrieb» — S. 1 sagt «mein…» dazu: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag») |
