// Fork-Pilot: Tests für «Selbst bearbeiten» (src/lib/fork/manuell.ts, 15.11.2026). Reines node:test, selbst geschriebene Texte.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { FELDER, konkretePfade } from '../../src/lib/fork/positivliste.ts'
import { manuellBearbeitbar, jetzigerWert, wendeManuellAn } from '../../src/lib/fork/manuell.ts'
import { wendeAn } from '../../src/lib/fork/anwenden.ts'
import { lesePfad, wertHash } from '../../src/lib/fork/adresse.ts'

const SIT = 'Ich arbeite seit drei Monaten in einer Schreinerei und muss bis Freitag entscheiden, ob ich ein neues Velo auf Raten kaufe oder noch spare.'
const roh = () => ({
  herausforderung_A: {
    template: 'heft_8page_v42', titel: 'Velo oder sparen?', situation_text: SIT,
    persona: { beruf: 'Schreiner EFZ', betrieb: 'Schreinerei', ort: 'Winterthur' },
    leitfragen: [{ nr: 1, text: 'Welche Kosten entstehen bei einem Kauf auf Raten?' }],
  },
  herausforderung_B: { template: 'heft_8page_v42', titel: 'B' },
  set: { gemeinsamer_auftrag: { leitfrage: 'Wie entscheiden Sie verantwortungsvoll?' } },
})
const an = (r, ersetzungen, pfad, wert, buendelId = 'b-1', datei = 'herausforderung_A') =>
  wendeManuellAn({ roh: r, ersetzungen, datei, pfad, wert, buendelId })

test('Felder der Positivliste sind selbst bearbeitbar, das Dossier nicht', () => {
  assert.equal(manuellBearbeitbar('herausforderung_A', 'situation_text'), true)
  assert.equal(manuellBearbeitbar('herausforderung_A', 'leitfragen[nr=1].text'), true)
  assert.equal(manuellBearbeitbar('herausforderung_A', 'persona'), true, 'Block')
  assert.equal(manuellBearbeitbar('herausforderung_A', 'template'), false, 'nicht auf der Positivliste')
  assert.equal(manuellBearbeitbar('dossier', 'leseblatt.einleitung'), false, 'Dossier nicht in der ersten Fassung')
})

test('Ein paar Wörter ändern ergibt eine Ersetzung «manuell», die sich anwenden lässt', () => {
  const r = roh()
  const neu = SIT.replace('drei Monaten', 'vier Monaten')
  const e = an(r, [], 'situation_text', neu)
  assert.equal(e.ok, true)
  assert.equal(e.geaendert, true)
  assert.equal(e.ersetzungen.length, 1)
  assert.equal(e.ersetzungen[0].auftrag, 'manuell')
  assert.equal(e.ersetzungen[0].original_hash, wertHash(SIT))
  const { dateien, bericht } = wendeAn(r, e.ersetzungen)
  assert.equal(bericht.angewendet, 1)
  assert.equal(lesePfad(dateien.herausforderung_A, 'situation_text'), neu)
  assert.equal(r.herausforderung_A.situation_text, SIT, 'Original unverändert')
})

test('Handänderung verdrängt eine frühere Ersetzung desselben Felds; jetzigerWert zeigt die Fassung', () => {
  const r = roh()
  const alt = [{ datei: 'herausforderung_A', pfad: 'situation_text', wert: 'Vorschlag des Modells.', original_hash: wertHash(SIT), auftrag: 'situation_umformulieren', buendel_id: 'm-1' }]
  assert.equal(jetzigerWert(r, alt, 'herausforderung_A', 'situation_text').wert, 'Vorschlag des Modells.')
  const e = an(r, alt, 'situation_text', 'Vorschlag des Modells, leicht geändert.')
  assert.equal(e.ok, true)
  assert.deepEqual(e.ersetzungen.map((x) => x.auftrag), ['manuell'])
  assert.equal(e.ersetzungen[0].original_hash, wertHash(SIT), 'Hash am Original, weil die alte Ersetzung wegfällt')
})

test('Zurück zum Original entfernt die eigene Ersetzung; unveränderter Text ändert nichts', () => {
  const r = roh()
  const erste = an(r, [], 'titel', 'Velo oder weiter sparen?')
  assert.equal(erste.ok, true)
  const zurueck = an(r, erste.ersetzungen, 'titel', 'Velo oder sparen?')
  assert.equal(zurueck.ok, true)
  assert.equal(zurueck.ersetzungen.length, 0)
  const gleich = an(r, erste.ersetzungen, 'titel', 'Velo oder weiter sparen?')
  assert.equal(gleich.geaendert, false)
})

test('Prüfungen: leer, zu lang, Du-Anrede, falsches Feld', () => {
  const r = roh()
  assert.match(an(r, [], 'situation_text', '   ').fehler, /leer/)
  assert.match(an(r, [], 'situation_text', SIT + ' ' + SIT).fehler, /zu lang/)
  assert.match(an(r, [], 'leitfragen[nr=1].text', 'Welche Kosten hast du bei Raten?').fehler, /«Sie»/)
  assert.match(an(r, [], 'persona', 'Text').fehler, /Ungültig/)
  assert.match(an(r, [], 'template', 'x').fehler, /nicht selbst bearbeiten/)
  assert.equal(an(r, [], 'situation_text', 42).ok, false)
})

test('Auftragsbogen: Leitfrage selbst bearbeiten', () => {
  const r = roh()
  const e = an(r, [], 'gemeinsamer_auftrag.leitfrage', 'Wie entscheiden Sie verantwortungsvoll beim Kauf?', 'b-2', 'set')
  assert.equal(e.ok, true)
  assert.equal(e.ersetzungen[0].datei, 'set')
})

test('Block: jeder Text einzeln änderbar, Aufbau bleibt', () => {
  const r = roh()
  const j = jetzigerWert(r, [], 'herausforderung_A', 'persona')
  assert.deepEqual(j.stellen.map((s) => s.wert), ['Schreiner EFZ', 'Schreinerei', 'Winterthur'])
  const e = an(r, [], 'persona', ['Schreiner EFZ', 'Schreinerei', 'Uster'])
  assert.equal(e.ok, true)
  assert.deepEqual(lesePfad(wendeAn(r, e.ersetzungen).dateien.herausforderung_A, 'persona'), { beruf: 'Schreiner EFZ', betrieb: 'Schreinerei', ort: 'Uster' })
  assert.equal(an(r, e.ersetzungen, 'persona', ['Schreiner EFZ', 'Schreinerei', 'Winterthur']).ersetzungen.length, 0)
  assert.equal(an(r, [], 'persona', ['nur einer']).ok, false)
  assert.equal(an(r, [], 'persona', ['Schreiner EFZ', '', 'Uster']).ok, false)
})

test('Alle Blöcke aller v4.2-Einheiten: unverändertes Zurückschicken ändert nichts, ein Zeichen anders wird angenommen', () => {
  const basis = new URL('../../src/data/einheiten/', import.meta.url)
  let bloecke = 0
  const abgelehnt = []
  for (const ordner of readdirSync(basis)) {
    const lies = (n) => { try { return JSON.parse(readFileSync(new URL(`${ordner}/${n}.json`, basis), 'utf8')) } catch { return null } }
    const r = { herausforderung_A: lies('herausforderung_A'), herausforderung_B: lies('herausforderung_B'), set: lies('set') }
    if (r.herausforderung_A?.template !== 'heft_8page_v42') continue
    for (const datei of ['herausforderung_A', 'herausforderung_B', 'set']) {
      for (const feld of FELDER.filter((f) => f.datei === (datei === 'set' ? 'set' : 'heft') && f.form.schema !== 'T' && !f.nurEba)) {
        for (const pfad of konkretePfade(feld.muster, r[datei])) {
          const j = jetzigerWert(r, [], datei, pfad)
          if (!j) continue
          bloecke++
          const werte = j.stellen.map((s) => s.wert)
          assert.equal(an(r, [], pfad, werte, 'b', datei).geaendert, false, `${ordner} ${pfad}`)
          // Letzten Buchstaben tauschen: gleiche Länge, darum muss Budget und Form halten.
          const neu = [...werte]
          const i = neu.findIndex((t) => /[a-z]$/.test(t.trim()))
          if (i < 0 || feld.form.spezial?.includes('mindmap') || feld.form.spezial?.includes('schrittnummern')) continue
          neu[i] = neu[i].trim().slice(0, -1) + (neu[i].trim().endsWith('x') ? 'y' : 'x')
          const e = an(r, [], pfad, neu, 'b', datei)
          if (!e.ok) abgelehnt.push(`${ordner} ${datei} ${pfad}: ${e.fehler}`)
        }
      }
    }
  }
  assert.ok(bloecke > 500, `nur ${bloecke} Blöcke geprüft`)
  assert.deepEqual(abgelehnt.slice(0, 10), [])
})

test('Methodenkarte: Texte überschreiben, andere Karte wählen, zurück zum Original', () => {
  const r = roh()
  r.herausforderung_A.karten = { lf1: { ref: 'k-eins', fuer: 'für LF1' } }
  // Ersatz für die Server-Ansicht (karten.ts): Kartei-Texte, überschrieben durch die Fassung.
  const ansicht = (ref) => ({ fuer: ref.fuer, schritte: ref.schritte ?? ['Lesen', 'Notieren'], merk: ref.merk ?? 'Kurz bleiben.' })
  const k = (ersetzungen, extra) => wendeManuellAn({ roh: r, ersetzungen, datei: 'herausforderung_A', pfad: 'karten.lf1', buendelId: 'k', ansicht, kartenRefs: new Set(['k-zwei']), ...extra })
  const j = jetzigerWert(r, [], 'herausforderung_A', 'karten.lf1', ansicht)
  assert.deepEqual(j.stellen.map((s) => s.wert), ['für LF1', 'Lesen', 'Notieren', 'Kurz bleiben.'])
  assert.equal(k([], { wert: j.stellen.map((s) => s.wert) }).geaendert, false)
  const e = k([], { wert: ['für LF1', 'Lesen Sie genau', 'Notieren', 'Kurz bleiben.'] })
  assert.deepEqual(e.ersetzungen[0].wert, { ref: 'k-eins', fuer: 'für LF1', schritte: ['Lesen Sie genau', 'Notieren'] })
  assert.equal(k(e.ersetzungen, { wert: ['für LF1', 'Lesen', 'Notieren', 'Kurz bleiben.'] }).ersetzungen.length, 0)
  assert.deepEqual(k(e.ersetzungen, { karte: 'k-zwei' }).ersetzungen[0].wert, { ref: 'k-zwei', fuer: 'für LF1' })
  assert.equal(k([], { karte: 'fremd' }).ok, false)
})

test('Von der Datenbank umsortierte Schlüssel verschieben keine Texte', () => {
  const r = roh()
  const umsortiert = [{ datei: 'herausforderung_A', pfad: 'persona', wert: { ort: 'Uster', beruf: 'Schreiner EFZ', betrieb: 'Schreinerei' }, original_hash: wertHash(r.herausforderung_A.persona), auftrag: 'manuell', buendel_id: 'x' }]
  assert.deepEqual(jetzigerWert(r, umsortiert, 'herausforderung_A', 'persona').stellen.map((s) => s.wert), ['Schreiner EFZ', 'Schreinerei', 'Uster'])
  assert.equal(an(r, umsortiert, 'persona', ['Schreiner EFZ', 'Schreinerei', 'Winterthur']).ersetzungen.length, 0)
})
