#!/usr/bin/env node
// Lädt die Archivpakete (alte Fassungen als ZIP) in den PRIVATEN Supabase-Bucket
// `einheiten-archiv`. Aktion nach aussen — nur nach Freigabe ausführen.
//
// Aufruf: node scripts/archiv-pakete-hochladen.mjs [ordner-mit-zips]
// Standard: D:/OS/_betrieb/dispatch/heft12/archiv-pakete
// Idempotent: Dateien mit gleicher Grösse im Bucket werden übersprungen.
// Keys aus .env: PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BUCKET = 'einheiten-archiv'
const QUELLE = process.argv[2] ?? 'D:/OS/_betrieb/dispatch/heft12/archiv-pakete'
const pakete = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'einheiten-archiv.json'), 'utf8'))

const env = Object.fromEntries(
  readFileSync(join(ROOT, '.env'), 'utf8')
    .split(/\r?\n/)
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
    .filter(Boolean)
    .map(([, k, v]) => [k, v.replace(/^["']|["']$/g, '')]),
)
if (!env.PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY fehlen in .env')
  process.exit(1)
}
const supabase = createClient(env.PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

const { data: buckets, error: bErr } = await supabase.storage.listBuckets()
if (bErr) throw bErr
const bucket = buckets.find((b) => b.id === BUCKET)
if (!bucket) {
  const { error } = await supabase.storage.createBucket(BUCKET, { public: false })
  if (error) throw error
  console.log(`Bucket ${BUCKET} angelegt (privat).`)
} else if (bucket.public) {
  console.error(`Bucket ${BUCKET} ist ÖFFENTLICH — Abbruch. Erst im Dashboard auf privat stellen.`)
  process.exit(1)
}

const storage = supabase.storage.from(BUCKET)
const { data: vorhanden, error: lErr } = await storage.list('', { limit: 1000 })
if (lErr) throw lErr
const imBucket = new Map(vorhanden.map((o) => [o.name, o.metadata?.size]))

let neu = 0, uebersprungen = 0, fehlt = 0
for (const p of pakete) {
  const pfad = join(QUELLE, p.datei)
  if (!existsSync(pfad)) { console.warn(`FEHLT lokal: ${p.datei}`); fehlt++; continue }
  const groesse = statSync(pfad).size
  if (imBucket.get(p.datei) === groesse) { uebersprungen++; continue }
  process.stdout.write(`${p.datei} (${(groesse / 1e6).toFixed(1)} MB) … `)
  const { error } = await storage.upload(p.datei, readFileSync(pfad), { contentType: 'application/zip', upsert: true })
  if (error) { console.log(`FEHLER: ${error.message}`); process.exitCode = 1; continue }
  console.log('ok'); neu++
}
console.log(`Fertig: ${neu} hochgeladen, ${uebersprungen} schon vorhanden, ${fehlt} lokal fehlend.`)
