// check-begleiter.mjs — prüft den kurzen Begleiter (didaktik.json) und schreibt die Vorschau.
//   node scripts/check-begleiter.mjs <ordner> [<ordner> …]     ohne Ordner: alle mit didaktik.json
//   --pdf  zählt zusätzlich die Druckseiten der 5-Minuten-Ansicht (braucht Chrome)
// Schreibt docs/begleiter-pilot/<ordner>.html. Enthält Lösungen: nicht veröffentlichen.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const BASIS = 'src/data/einheiten'
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const pdf = process.argv.includes('--pdf')
let ordner = process.argv.slice(2).filter((a) => !a.startsWith('--'))
if (!ordner.length) ordner = readdirSync(BASIS).filter((d) => existsSync(`${BASIS}/${d}/didaktik.json`))

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const { loadEinheit } = await vite.ssrLoadModule('/src/lib/einheiten/index.ts')
const { baueBegleiter, knErwartung } = await vite.ssrLoadModule('/src/lib/einheiten/begleiter-gen.ts')
const { begleiterSeite } = await vite.ssrLoadModule('/src/lib/einheiten/begleiter-ansicht.ts')
const { S12 } = await vite.ssrLoadModule('/src/lib/einheiten/v42-profil.ts')

const worte = (md) => md.replace(/[|#>*`-]+/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
const texte = (x) => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(texte) : []

/** Form der Handschicht; liefert die Mängel. */
function form(d) {
  const f = []
  const text = (x, wo) => { if (typeof x !== 'string' || !x.trim()) f.push(`${wo} fehlt`) }
  const reihe = (x, wo, min, max) => { if (!Array.isArray(x) || x.length < min || x.length > max) f.push(`${wo}: ${min}–${max} Einträge`); return Array.isArray(x) ? x : [] }
  text(d.anlass, 'anlass')
  text(d.kriterien_begruendung, 'kriterien_begruendung')
  for (const L of ['A', 'B']) {
    reihe(d.start?.[L], `start.${L}`, 3, 3).forEach((x, i) => text(x, `start.${L}[${i}]`))
    reihe(d.hefte?.[L]?.stolpersteine, `hefte.${L}.stolpersteine`, 2, 4).forEach((s) => ['titel', 'text', 'frage'].forEach((k) => text(s[k], `Stolperstein ${L}.${k}`)))
    reihe(d.hefte?.[L]?.seiten, `hefte.${L}.seiten`, 2, 5).forEach((s) => { text(s.text, `Seitenhinweis ${L}`); if (!(s.stelle in S12)) f.push(`unbekannte stelle «${s.stelle}»`) })
  }
  reihe(d.vorbereitung, 'vorbereitung', 2, 4)
  reihe(d.achtung, 'achtung', 3, 3).forEach((a) => { text(a.text, 'achtung.text'); if (!['sensibel', 'lehrmittel', 'quelle', 'zeit'].includes(a.art)) f.push(`achtung.art «${a.art}»`) })
  text(d.auftrag?.produkt, 'auftrag.produkt')
  text(d.auftrag?.organisation, 'auftrag.organisation')
  reihe(d.auftrag?.ablauf, 'auftrag.ablauf', 2, 4).forEach((x) => { text(x.was, 'ablauf.was'); text(x.bogen, 'ablauf.bogen') })
  return f
}

mkdirSync('docs/begleiter-pilot', { recursive: true })
let fehler = 0
for (const o of ordner) {
  const f = []
  const hinweise = []
  try {
    const roh = readFileSync(`${BASIS}/${o}/didaktik.json`, 'utf8')
    const d = JSON.parse(roh)
    f.push(...form(d))
    if (/ß/.test(roh)) f.push('Eszett')
    if (/\b(Units?|3er)\b/.test(texte(d).join(' '))) f.push('Begriff «Unit» oder «3er»')
    const sets = { ohne_medien: loadEinheit(o, { spur: 'ohne_medien' }), mit_medien: loadEinheit(o, { spur: 'mit_medien' }) }
    const abschnitte = baueBegleiter(sets, d)
    const alles = abschnitte.map((a) => a.md).join('\n')
    for (const [muster, name] of [[/\bundefined\b/, '«undefined»'], [/\[object /, '«[object»'], [/<!--/, 'Kommentarmarke'], [/\{\w+\}/, 'offener Platzhalter']]) if (muster.test(alles)) f.push(`Ausgabe enthält ${name}`)
    if (!d.kn?.erwartung_md && !knErwartung(sets.ohne_medien.begleiter?.raw ?? '')) f.push('kein KN-Erwartungshorizont')
    for (const L of ['hf_A', 'hf_B']) for (const i of [0, 1]) {
      if (sets.ohne_medien[L].leitfragen?.[i]?.text !== sets.mit_medien[L].leitfragen?.[i]?.text) hinweise.push(`${L} LF${i + 1} je Spur verschieden (Text «Spuren» prüfen)`)
    }
    // LF1 und LF2 brauchen das Lehrmittel in beiden Spuren: Die Kapitel gehören in «Vorbereiten».
    for (const L of ['A', 'B']) {
      const refs = (sets.ohne_medien[`hf_${L}`].leitfragen ?? []).slice(0, 2).map((l) => l.knoten_ref ?? '').join(' ')
      const fehlt = [...new Set(refs.match(/\d+\.\d+(?= \|)/g) ?? [])].filter((k) => !d.start[L][0].includes(k))
      if (fehlt.length) hinweise.push(`start.${L}: Lehrmittel Kap. ${fehlt.join(', ')} (LF1/LF2) nicht genannt`)
    }
    // Zahlen der Handschicht müssen in den Quelldateien der Einheit vorkommen.
    const quellen = readdirSync(`${BASIS}/${o}`).filter((n) => n !== 'didaktik.json' && /\.(json|md)$/.test(n)).map((n) => readFileSync(`${BASIS}/${o}/${n}`, 'utf8')).join(' ')
    const fremd = [...new Set(texte(d).join(' ').match(/\d{2,}/g) ?? [])].filter((z) => !quellen.includes(z))
    if (fremd.length) hinweise.push(`Zahlen nicht in den Quelldateien: ${fremd.join(', ')}`)
    const kurz = worte(abschnitte[0].md)
    if (kurz > 430) f.push(`5-Minuten-Ansicht zu lang: ${kurz} Wörter (höchstens 430)`)

    const titel = sets.ohne_medien.set.einheit_titel.replace(/\s*\(v4\.2\)/, '')
    const ziel = `docs/begleiter-pilot/${o}.html`
    writeFileSync(ziel, begleiterSeite({ titel, abschnitte }))
    let seiten = ''
    if (pdf) {
      const tmp = mkdtempSync(join(tmpdir(), 'begleiter-'))
      const aus = join(tmp, 'kurz.pdf')
      execFileSync(CHROME, ['--headless', '--disable-gpu', `--user-data-dir=${join(tmp, 'p')}`, '--no-pdf-header-footer', `--print-to-pdf=${aus}`, pathToFileURL(resolve(ziel)).href], { stdio: 'ignore', timeout: 60000 })
      const n = (readFileSync(aus, 'latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
      seiten = `, Druck ${n} S.`
      if (n !== 1) f.push(`5-Minuten-Ansicht druckt auf ${n} Seiten`)
      try { rmSync(tmp, { recursive: true, force: true }) } catch { /* Chrome hält Dateien kurz offen */ }
    }
    console.log(`${f.length ? 'FEHLER' : 'ok    '} ${o} — kurz ${kurz} Wörter, gesamt ${worte(alles)}${seiten}`)
  } catch (e) {
    f.push(String(e.message ?? e))
    console.log(`FEHLER ${o}`)
  }
  for (const m of f) console.log('       ✗', m)
  for (const m of hinweise) console.log('       ·', m)
  fehler += f.length
}
await vite.close()
process.exit(fehler ? 1 : 0)
