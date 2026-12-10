// begleiter-vorschau.mjs — Vorschau des kurzen Begleiters als lokale HTML-Datei.
//   node scripts/begleiter-vorschau.mjs <ordner>
// Schreibt docs/begleiter-pilot/<ordner>.html. Enthält Lösungen: nicht veröffentlichen.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'vite'

const ordner = process.argv[2]
if (!ordner) { console.error('Aufruf: node scripts/begleiter-vorschau.mjs <ordner>'); process.exit(1) }
const didaktik = JSON.parse(readFileSync(`src/data/einheiten/${ordner}/didaktik.json`, 'utf8'))

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const { loadEinheit } = await vite.ssrLoadModule('/src/lib/einheiten/index.ts')
const { baueBegleiter } = await vite.ssrLoadModule('/src/lib/einheiten/begleiter-gen.ts')
const sets = { ohne_medien: loadEinheit(ordner, { spur: 'ohne_medien' }), mit_medien: loadEinheit(ordner, { spur: 'mit_medien' }) }
const { begleiterSeite } = await vite.ssrLoadModule('/src/lib/einheiten/begleiter-ansicht.ts')
const abschnitte = baueBegleiter(sets, didaktik)
await vite.close()

const worte = (md) => md.replace(/[|#>*`-]+/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
const seite = begleiterSeite({ titel: sets.ohne_medien.set.einheit_titel.replace(/\s*\(v4\.2\)/, ''), abschnitte })

mkdirSync('docs/begleiter-pilot', { recursive: true })
const ziel = `docs/begleiter-pilot/${ordner}.html`
writeFileSync(ziel, seite)
for (const a of abschnitte) console.log(String(worte(a.md)).padStart(6), a.titel)
console.log(String(abschnitte.reduce((n, a) => n + worte(a.md), 0)).padStart(6), 'gesamt →', ziel)
console.log(String(worte(didaktik.kn.erwartung_md) + worte(JSON.stringify({ ...didaktik, kn: null }))).padStart(6), 'davon Handschicht (grob)')
