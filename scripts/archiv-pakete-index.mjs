#!/usr/bin/env node
// Erzeugt src/data/einheiten-archiv.json (kleine Paketliste für /einheiten/archiv und
// /api/einheiten-archiv) aus dem Index der Archivpakete. Die ZIPs selbst liegen nie im Repo.
//
// Aufruf: node scripts/archiv-pakete-index.mjs [pfad/zu/index.json]
// Standard: D:/OS/_betrieb/dispatch/heft12/archiv-pakete/index.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const QUELLE = process.argv[2] ?? 'D:/OS/_betrieb/dispatch/heft12/archiv-pakete/index.json'
const ZIEL = join(ROOT, 'src', 'data', 'einheiten-archiv.json')

const roh = JSON.parse(readFileSync(QUELLE, 'utf8'))
const fassungKurz = (f) => (/3er/i.test(f) ? '3er-Set' : /8/.test(f) ? '8 Seiten' : f)

const pakete = roh.map((p) => {
  if (!/^[\w.-]+\.zip$/.test(p.datei)) throw new Error(`Unzulässiger Dateiname: ${p.datei}`)
  const nachfolgerin = existsSync(join(ROOT, 'src', 'data', 'einheiten', p.ordner)) ? p.ordner : null
  if (!nachfolgerin) console.warn(`WARNUNG ${p.datei}: Ordner ${p.ordner} fehlt unter src/data/einheiten/`)
  return {
    datei: p.datei,
    ordner: p.ordner,
    titel: p.titel,
    thema_nr: p.thema_nr ?? null,
    kompetenz: p.kompetenz ?? null,
    fassung: fassungKurz(p.fassung ?? ''),
    stand: p.abgeloest_am ?? null,
    bytes: p.groesse_bytes,
    nachfolgerin,
  }
}).sort((a, b) => a.datei.localeCompare(b.datei, 'de', { numeric: true }))

writeFileSync(ZIEL, JSON.stringify(pakete, null, 2) + '\n')
const mb = pakete.reduce((s, p) => s + p.bytes, 0) / 1e6
console.log(`${pakete.length} Pakete (${mb.toFixed(0)} MB) → src/data/einheiten-archiv.json`)
