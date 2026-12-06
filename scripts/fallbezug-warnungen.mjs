#!/usr/bin/env node
/**
 * fallbezug-warnungen.mjs — sammelt die Fallbezug-Warnungen (R-FALL, R-INVENTAR; scripts/lib/fallbezug.mjs)
 * über alle Heft-12-Einheiten und schreibt docs/heft-12/warnungen-fallbezug.md.
 *
 *   node scripts/fallbezug-warnungen.mjs            # schreibt die Liste
 *   node scripts/fallbezug-warnungen.mjs --stdout   # nur ausgeben
 *
 * Dieselben Warnungen zeigt check-v42.mjs je Einheit. Nur lesend ausser der Liste.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fallbezugWarnungen } from './lib/fallbezug.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const EINHEITEN = join(ROOT, 'src/data/einheiten')
const stdout = process.argv.includes('--stdout')

const zeilen = []
const proCode = {}
const proEinheit = []
for (const ordner of readdirSync(EINHEITEN).sort()) {
  const a = join(EINHEITEN, ordner, 'herausforderung_A.json')
  if (!existsSync(a)) continue
  const hefte = {}
  for (const L of ['A', 'B']) {
    const p = join(EINHEITEN, ordner, `herausforderung_${L}.json`)
    if (existsSync(p)) hefte[L] = JSON.parse(readFileSync(p, 'utf8'))
  }
  if (hefte.A?.heft_form !== '12') continue
  let n = 0
  for (const [L, sit] of Object.entries(hefte)) {
    for (const w of fallbezugWarnungen(sit, `herausforderung_${L}.json`, ROOT)) {
      zeilen.push({ ordner, L, ...w })
      proCode[w.code] = (proCode[w.code] ?? 0) + 1
      n++
    }
  }
  proEinheit.push([ordner, n])
}

const esc = (s) => String(s).replace(/\|/g, '\\|')
const md = [
  '# Warnungen Fallbezug — Heft 12',
  '',
  `Erzeugt mit \`node scripts/fallbezug-warnungen.mjs\` (Regeln R-FALL / R-INVENTAR, Entscheid Pietro 05.12.2026). Nur Warnungen, kein Befund — \`check-v42\` bleibt grün.`,
  '',
  '## Zählung',
  '',
  '| Code | Anzahl |', '|---|---|',
  ...Object.entries(proCode).sort().map(([c, n]) => `| ${c} | ${n} |`),
  '',
  `Je Einheit: ${proEinheit.map(([o, n]) => `${o} ${n}`).join(' · ')}`,
  '',
  '## Abgleich mit dem Audit (Stand 05.12.2026, 63 Warnungen)',
  '',
  'Audit: `audit-leitfragen-situation.md` im Dispatch-Ordner heft12, 64 Befunde. Gezählt je Audit-Befund (Einheit + Heft + LF/Schritt).',
  '',
  '- **Gefangen: 15 von 64 Befunden (23 %)** — 13 der 19 M2-Befunde (Possessiv-Verwechslung, 68 %): 1.1.1 Ausbildung A LF3, 1.1.1 Rechte A LF3 mit, 1.2.1 B LF3b, 2.1.1 A LF3b mit, 2.2.1 Meinungsfreiheit B LF3b, 2.5.1 A LF2/LF3b, 2.5.1 B LF2 und LF3b, 3.1.1 B Intro/Schritte, 4.2.1 A LF3, 4.2.1 B LF3b, 5.4.2 A LF3; dazu 3.2.1 Konsumfolgen B LF2 (Tornetze, ZAHL_FREMD), 1.2.2 B (KI, WERKZEUG), 5.2.1 A (geteiltes Dokument, WERKZEUG).',
  '- **Nicht gefangen: 49** — M4 (trivial), M5 (zweite Hälfte der Leitfrage ohne LF, Fakt fehlt), M6 (Lösung setzt Annahmen voraus, meist ohne Zahl: Turnier, altes Handy), M7 (Kapitel trägt die Antwort nicht). Das ist Sinnprüfung: R-PROBE-FRAGE (`gegenleser.md` §4.6). Bei M2 entgehen dem Skript «Ihr Rückblick» (1.2.1 A, S. 1 nennt keinen Rückblick) und Sätze ohne Possessiv («Vor drei Wochen haben Sie die Kopfhörer bestellt», 1.3.1 A).',
  '- **Warnungen auf Audit-Befunden: 35 von 63.** Weitere 21 sind nach R-FALL berechtigt, standen aber nicht im Audit (S. 1 nennt das Ding mit «mein …» oder die Person: 1.1.1 Konflikt «Übungstermin», 1.1.1 Rechte LF1/LF2 «Ferienplan», 1.2.1 A «Plan», 2.1.1 A «Standort», 3.2.1 Ernährung A «Verein», 3.2.1 Konsumfolgen A «Kauf/Sammelbestellung/Warenkorb», 3.3.1 A «Shop/Kollegen», 4.3.1 A «Lehrbetrieb», 1.1.1 Ausbildung A «Betrieb»).',
  '- **Strittig: 6** — 1.3.1_konsum_verantworten_v42 B «Ihr Budget / Ihrer Kollegin»: das Audit liest Heft B als echtes Leben, beim textgleichen 3.1.1 B aber als Fall. Klären: Ist das Budget das der Lernenden (dann Marke «aus Ihrem Alltag») oder das von S. 1?',
  '- **Fehlalarme: 6 (~10 %)** — 5 × ZAHL_FREMD in Lösungen der Medien-Spur, deren Zahlen aus einer Grafik der Quelle stammen, die das Archiv nicht als Text führt (1.3.1 B 8,8 / 10,4; 4.3.1 B 49 / 51 / 2,4), und 4.3.1 B «Ihrer Wohngemeinde» (echte Gemeinde der Lernenden).',
  '',
  'Justierung (Fehlalarme gesenkt von 363 auf 63): Possessiv nur bei Personen aus dem Umfeld, «Ihr Unfall», Nomen mit «mein …» auf S. 1 (ohne eigene Produkte wie Urteil, Position, Brief) und Fall-Dingen, die S. 1 nennt; «Ihr Fall» ist nach Definition erlaubt. Zahlen: Seitenlisten, Zeitmarken, Wortzahlen, Spannen und Jahreszahlen fallen weg; in der Lösung nur Beträge/Prozente, belegt durch Quellenkarte samt Archivtext, Kapitelverweis, Grafik/Tabelle oder einfache Rechnung (Summe, Differenz, Produkt, ×12, Anteil in %); Kern-LF nur gegen S. 1.',
  '',
  '## Liste',
  '',
  '| Einheit | Heft | Code | Feld | Meldung |', '|---|---|---|---|---|',
  ...zeilen.map((z) => `| ${z.ordner} | ${z.L} | ${z.code} | ${esc(z.pfad)} | ${esc(z.text)} |`),
  '',
].join('\n')

if (stdout) console.log(md)
else {
  writeFileSync(join(ROOT, 'docs/heft-12/warnungen-fallbezug.md'), md)
  console.log(`docs/heft-12/warnungen-fallbezug.md: ${zeilen.length} Warnungen`, proCode)
}
