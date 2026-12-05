#!/usr/bin/env node
// rollenkarten-rollout.mjs — Rollout-Liste der Rollenkarten (Entscheid Pietro 05.12.2026).
//
//   node scripts/rollenkarten-rollout.mjs            # Liste auf der Konsole
//   node scripts/rollenkarten-rollout.mjs --schreiben # dazu docs/heft-12/rollenkarten-rollout.md
//
// Liest alle Einheiten im Format v4.2 (template "heft_8page_v42") und meldet je Heft, ob das
// Produkt interaktiv ist (dieselbe Heuristik wie WARN_V42_ROLLEN_FEHLEN in check-v42.mjs) und ob
// `handlungsprodukt.rollen` schon gefüllt ist. Nur lesend, ausser mit --schreiben.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { interaktivTreffer, rollenFormfehler } from './lib/rollen.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const EINHEITEN = join(ROOT, 'src/data/einheiten')
const ZIEL = join(ROOT, 'docs/heft-12/rollenkarten-rollout.md')

const zeilen = []
for (const ordner of readdirSync(EINHEITEN).sort()) {
  for (const L of ['A', 'B']) {
    const datei = join(EINHEITEN, ordner, `herausforderung_${L}.json`)
    if (!existsSync(datei)) continue
    let sit
    try { sit = JSON.parse(readFileSync(datei, 'utf8')) } catch { continue }
    if (sit.template !== 'heft_8page_v42') continue
    const hp = sit.handlungsprodukt ?? {}
    const treffer = interaktivTreffer(hp)
    const hat = Array.isArray(hp.rollen) && hp.rollen.length > 0
    if (!treffer && !hat) continue
    const lehrgang = sit.lehrgang === 'EBA_2J' ? 'EBA' : 'EFZ'
    zeilen.push({ ordner, L, form: sit.heft_form === '12' ? '12' : '8', lehrgang, treffer: treffer ?? '—', format: hp.format ?? '', hat, fehler: rollenFormfehler(hp.rollen).length })
  }
}

const offen = zeilen.filter((z) => !z.hat)
const fertig = zeilen.filter((z) => z.hat)
const esc = (s) => String(s).replace(/\|/g, '\\|')
const md = [
  '# Rollenkarten — Rollout-Liste',
  '',
  '> Erzeugt von `node scripts/rollenkarten-rollout.mjs --schreiben` (Entscheid Pietro 05.12.2026).',
  '> Heuristik «interaktives Produkt» auf `handlungsprodukt.format` und `format_detail`: `scripts/lib/rollen.mjs`.',
  '> Feld und Regeln: `.claude/skills/bbw-hko-heft-v42/references/datenvertrag.md` (`handlungsprodukt.rollen`).',
  '',
  `**${zeilen.length} Hefte mit interaktivem Produkt oder Rollenkarten** — ${fertig.length} gefüllt, **${offen.length} offen**.`,
  '',
  '## Felder',
  '',
  'Je Karte in `handlungsprodukt.rollen[]` (2–4 Karten, gilt für beide Spuren). Prüfung: `rollenFormfehler()` in `scripts/lib/rollen.mjs` (`ERR_V42_ROLLEN`), Längen über `ROLLEN_MAX` (`ERR_V42_BUDGET`).',
  '',
  '| Feld | Pflicht | Form | Höchstlänge | Erscheint |',
  '|---|---|---|---|---|',
  '| `rolle` | ja | Text | 32 | Titel der Karte, Knopf «Ich spiele: …» auf der QR-Seite |',
  '| `wer_bin_ich` · `was_weiss_ich` · `was_will_ich` · `wann_gebe_ich_nach` | ja | Text | 160 · 220 · 160 · 140 | die vier Felder der Karte |',
  '| `satzanfaenge` | ja | genau 2 Texte | je 60 | «So kann ich anfangen» |',
  '| `haltung` | nein (seit 05.12.2026) | Text, ein Satz | 110 (in `ROLLEN_MAX`, von check-v42 noch nicht gezählt) | «So spielen Sie Ihre Rolle» → «So trete ich auf» |',
  '| `start_satz` | nein | Text, ohne «» | 110 (dito) | «Mein erster Satz» |',
  '| `stolpersteine` | nein | 1–2 Texte | je 110 (dito) | «Passen Sie auf» |',
  '',
  'Die drei optionalen Felder bilden mit den allgemeinen Spielregeln (`ROLLEN_REGELN` in `src/lib/einheiten/rollen.ts`: in der Rolle bleiben, nicht vorlesen, eigene Worte, nachfragen, nicht sofort nachgeben, Pause ok, nach dem Tausch «Was war schwer?») den Block «So spielen Sie Ihre Rolle». Wie die übrigen Felder: B1, Sie-Form, **verraten die Lösung nicht** (kein Ausweg, kein Ersatztermin, keine Rechtsfolge). Fehlen sie, erscheinen nur die allgemeinen Regeln.',
  '',
  'Ausgabe: Dokument «Rollenkarten» (HTML + Word, jede Karte auf einer eigenen halben A4-Seite mit Schnittlinie, Spielhilfe rechts, Regeln unten) und je Karte eine eigene Seite `/m/<ordner>/rolle/<heft>-<n>` (z. B. `b-1`, nur diese Karte, nur «zurück»). Die QR-Seite `/m/<ordner>` zeigt unter «Ihre Rolle» nur die Knöpfe, keinen Karteninhalt.',
  '',
  '## Offen (WARN_V42_ROLLEN_FEHLEN)',
  '',
  '| Einheit | Heft | Seiten | Lehrgang | Treffer | Format |',
  '|---|---|---|---|---|---|',
  ...offen.map((z) => `| \`${z.ordner}\` | ${z.L} | ${z.form} | ${z.lehrgang} | ${esc(z.treffer)} | ${esc(z.format)} |`),
  '',
  '## Gefüllt',
  '',
  '| Einheit | Heft | Seiten | Karten in Ordnung |',
  '|---|---|---|---|',
  ...fertig.map((z) => `| \`${z.ordner}\` | ${z.L} | ${z.form} | ${z.fehler ? `nein (${z.fehler} Formfehler)` : 'ja'} |`),
  '',
  'Hinweis: Die Heuristik ist absichtlich grob. Ein Treffer, der kein Gegenüber braucht (z. B. ein Gespräch, das nur',
  'vorbereitet, nicht geführt wird), wird beim Rollout geprüft und bleibt dann ohne Karten — die Warnung ist kein Befund.',
  '',
]

console.log(`Rollenkarten: ${zeilen.length} Hefte, ${fertig.length} gefüllt, ${offen.length} offen`)
for (const z of offen) console.log(`  offen   ${z.ordner} Heft ${z.L} (${z.form} S., ${z.lehrgang}) — «${z.treffer}»`)
for (const z of fertig) console.log(`  gefüllt ${z.ordner} Heft ${z.L}${z.fehler ? ` — ${z.fehler} Formfehler` : ''}`)
if (process.argv.includes('--schreiben')) {
  writeFileSync(ZIEL, md.join('\n'), 'utf8')
  console.log(`geschrieben: ${ZIEL}`)
}
