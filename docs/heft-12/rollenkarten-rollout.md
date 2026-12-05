# Rollenkarten — Rollout-Liste

> Erzeugt von `node scripts/rollenkarten-rollout.mjs --schreiben` (Entscheid Pietro 05.12.2026).
> Heuristik «interaktives Produkt» auf `handlungsprodukt.format` und `format_detail`: `scripts/lib/rollen.mjs`.
> Feld und Regeln: `.claude/skills/bbw-hko-heft-v42/references/datenvertrag.md` (`handlungsprodukt.rollen`).

**21 Hefte mit interaktivem Produkt oder Rollenkarten** — 3 gefüllt, **18 offen**.

## Felder

Je Karte in `handlungsprodukt.rollen[]` (2–4 Karten, gilt für beide Spuren). Prüfung: `rollenFormfehler()` in `scripts/lib/rollen.mjs` (`ERR_V42_ROLLEN`), Längen über `ROLLEN_MAX` (`ERR_V42_BUDGET`).

| Feld | Pflicht | Form | Höchstlänge | Erscheint |
|---|---|---|---|---|
| `rolle` | ja | Text | 32 | Titel der Karte, Knopf «Ich spiele: …» auf der QR-Seite |
| `wer_bin_ich` · `was_weiss_ich` · `was_will_ich` · `wann_gebe_ich_nach` | ja | Text | 160 · 220 · 160 · 140 | die vier Felder der Karte |
| `satzanfaenge` | ja | genau 2 Texte | je 60 | «So kann ich anfangen» |
| `haltung` | nein (seit 05.12.2026) | Text, ein Satz | 110 (in `ROLLEN_MAX`, von check-v42 noch nicht gezählt) | «So spielen Sie Ihre Rolle» → «So trete ich auf» |
| `start_satz` | nein | Text, ohne «» | 110 (dito) | «Mein erster Satz» |
| `stolpersteine` | nein | 1–2 Texte | je 110 (dito) | «Passen Sie auf» |

Die drei optionalen Felder bilden mit den allgemeinen Spielregeln (`ROLLEN_REGELN` in `src/lib/einheiten/rollen.ts`: in der Rolle bleiben, nicht vorlesen, eigene Worte, nachfragen, nicht sofort nachgeben, Pause ok, nach dem Tausch «Was war schwer?») den Block «So spielen Sie Ihre Rolle». Wie die übrigen Felder: B1, Sie-Form, **verraten die Lösung nicht** (kein Ausweg, kein Ersatztermin, keine Rechtsfolge). Fehlen sie, erscheinen nur die allgemeinen Regeln.

Ausgabe: Dokument «Rollenkarten» (HTML + Word, jede Karte auf einer eigenen halben A4-Seite mit Schnittlinie, Spielhilfe rechts, Regeln unten) und je Karte eine eigene Seite `/m/<ordner>/rolle/<heft>-<n>` (z. B. `b-1`, nur diese Karte, nur «zurück»). Die QR-Seite `/m/<ordner>` zeigt unter «Ihre Rolle» nur die Knöpfe, keinen Karteninhalt.

## Offen (WARN_V42_ROLLEN_FEHLEN)

| Einheit | Heft | Seiten | Lehrgang | Treffer | Format |
|---|---|---|---|---|---|
| `1.1.1_ausbildung_kommunizieren` | A | 12 | EFZ | gespräch | Klärungsgespräch zu zweit mit Gesprächsplan und Vereinbarungsnotiz |
| `1.1.1_ausbildung_kommunizieren` | B | 12 | EFZ | aus der Gegenrolle | Zwei Nachrichten zum selben Anlass für zwei Adressaten mit Antwort aus der Gegenrolle |
| `1.1.1_rechte_verstehen_nutzen` | A | 12 | EFZ | gespräch | Klärungsgespräch mit Verhandlung zu zweit, mit Merkzettel |
| `1.1.1_rechte_verstehen_nutzen` | B | 12 | EFZ | interview | Beratungsinterview zu zweit mit Rollenwechsel, mit Interviewbogen |
| `1.2.1_lernzeit_planen` | A | 12 | EFZ | gespräch | Planungsgespräch zu zweit mit Wochenplan und Anpassungsnotiz |
| `1.3.1_konsum_verantworten_v42` | B | 12 | EFZ | gespräch | Realistisches Monatsbudget mit Schutzregeln + Budgetgespräch |
| `2.1.1_informationen_hinterfragen` | A | 12 | EFZ | zu zweit | Kommentierte Übersicht der Beteiligten (Interessen-Übersicht), eine Seite |
| `2.2.1_ausgrenzung_analysieren` | B | 12 | EFZ | Gespräch | Kommentar zu einem künstlerischen Beitrag (120–150 Wörter), mündlich vertreten in einem Redebeitrag von einer Minute |
| `2.2.1_meinungsfreiheit_reflektieren` | A | 12 | EFZ | Gespräch | Vergleichstabelle zu drei Aussagen (eine aus dem Gespräch, zwei aus der Quelle) mit vier Prüffragen, darunter drei Sätze zur Meinungsfreiheit |
| `2.2.1_meinungsfreiheit_reflektieren` | B | 12 | EFZ | zu viert | Stellungnahme zu einer strittigen Frage (110–130 Wörter) mit zwei Sichtweisen und eigenem Standpunkt im Schluss, vorgetragen als Votum von einer Minute |
| `2.3.1_anliegen_vertreten` | B | 12 | EFZ | diskussion | Gruppendiskussion mit Diskussionskarte und Ergebnisnotiz |
| `3.1.1_konsum_verantworten_3j` | B | 12 | EFZ | gespräch | Realistisches Monatsbudget mit Schutzregeln + Budgetgespräch |
| `3.2.1_ernaehrung_nachhaltig_gestalten` | A | 12 | EFZ | zu zweit | Faktenorientierte Kurzpräsentation: drei Folien mit Sprechtext für zwei Minuten am Vereinsabend |
| `3.2.1_ernaehrung_nachhaltig_gestalten` | B | 12 | EFZ | zu zweit | Schriftlicher Austausch mit der Küchenleitung: zu zweit verfasste Empfehlung per E-Mail (120–150 Wörter) und die Antwort jeder Person auf eine Rückfrage (3–4 Sätze) |
| `3.2.1_konsumfolgen_beurteilen` | B | 12 | EFZ | zu zweit | Gemeinsam verfasste Preisbeurteilung mit schriftlicher Rückmeldung und Antwort |
| `4.1.1_wohlbefinden_staerken` | A | 12 | EFZ | Gespräch | Strukturierte Notiz nach einem Gespräch zu zweit über Erwartungen |
| `4.3.1_vielfalt_untersuchen` | A | 12 | EFZ | Interview | Interview mit Leitfaden, Stichwortnotizen und Fazit |
| `5.2.1_gesetze_veraendern` | A | 12 | EFZ | zu zweit | Gemeinsam geführtes Online-Dokument zu zweit: Rechtsstaat-Check zu einem Fall aus dem Alltag, mit Gegenbild, Urteil, Kommentaren und Antworten |

## Gefüllt

| Einheit | Heft | Seiten | Karten in Ordnung |
|---|---|---|---|
| `1.1.1_konflikt_kommunizieren` | A | 12 | ja |
| `1.1.1_konflikt_kommunizieren` | B | 12 | ja |
| `3.3.1_kaufvertrag_beurteilen` | B | 12 | ja |

Hinweis: Die Heuristik ist absichtlich grob. Ein Treffer, der kein Gegenüber braucht (z. B. ein Gespräch, das nur
vorbereitet, nicht geführt wird), wird beim Rollout geprüft und bleibt dann ohne Karten — die Warnung ist kein Befund.
