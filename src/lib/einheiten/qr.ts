/**
 * QR-Baustein für das Heft v4.2 — Pflichtquelle der Medien-Spur auf Seite 1.
 *
 * Eine Matrix, zwei Ausgaben: SVG für das HTML-Heft, PNG-Bytes für das Word-Dokument
 * (`ImageRun`). Läuft unverändert im Browser (Workbench baut Word clientseitig), im
 * Astro-SSR und in Node; alles synchron, weil das HTML über `renderToStaticMarkup` entsteht.
 *
 * Aus dem Paket `qrcode` wird nur der Kern (`lib/core/qrcode.js`) importiert — der
 * Paket-Einstieg zöge je nach Umgebung den Canvas- oder den Node-Renderer (pngjs, fs) mit.
 * Das PNG ist deshalb selbst kodiert (Handwerk in ./png.ts): unkomprimierte «stored»-Blöcke,
 * CRC32 und Adler32 von Hand. Kein Canvas, kein `zlib`, kein `Buffer`.
 *
 * Der Inhalt ist exakt der übergebene Text. Die Landing-URL ist nach dem ersten Druck
 * nicht mehr änderbar (ENTSCHEIDE E5) — `LANDING_BASIS` deshalb nie «aufräumen».
 */
// @ts-ignore — das Paket liefert keine Typen; die benutzte Form steht in `QrKern`.
import qrcodeKern from 'qrcode/lib/core/qrcode.js'
import { chunk, schreibeU32, verbinde, zlibStored } from './png'

interface QrKern {
  create(
    text: string,
    opts?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' },
  ): { modules: { size: number; data: Uint8Array } }
}

const kern = qrcodeKern as QrKern

export const LANDING_BASIS = 'https://bbw-hko.ch/m/'

/** `https://bbw-hko.ch/m/<setKey>`, mit Buchstabe zusätzlich `#a` / `#b`. */
export function landingUrl(setKey: string, buchstabe?: 'A' | 'B' | string): string {
  const anker = buchstabe ? `#${buchstabe.toLowerCase()}` : ''
  return `${LANDING_BASIS}${setKey}${anker}`
}

/** Module zeilenweise, `true` = dunkel. Ohne Ruhezone, Fehlerkorrektur M. */
export function qrMatrix(text: string): boolean[][] {
  const { size, data } = kern.create(text, { errorCorrectionLevel: 'M' }).modules
  const zeilen: boolean[][] = []
  for (let y = 0; y < size; y++) {
    const zeile: boolean[] = []
    for (let x = 0; x < size; x++) zeile.push(data[y * size + x] === 1)
    zeilen.push(zeile)
  }
  return zeilen
}

/**
 * Vollständiges `<svg>` ohne Breite/Höhe — die Grösse setzt das umgebende CSS.
 * Ein `<path>` für alle dunklen Module (zeilenweise Läufe), weisser Grund darunter.
 */
export function qrSvg(text: string, opts: { ruhezone?: number } = {}): string {
  const rz = opts.ruhezone ?? 4
  const m = qrMatrix(text)
  const n = m.length
  const seite = n + 2 * rz
  let d = ''
  for (let y = 0; y < n; y++) {
    let x = 0
    while (x < n) {
      if (!m[y][x]) { x++; continue }
      const start = x
      while (x < n && m[y][x]) x++
      d += `M${start + rz} ${y + rz}h${x - start}v1h-${x - start}z`
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${seite} ${seite}" shape-rendering="crispEdges">` +
    `<rect width="${seite}" height="${seite}" fill="#fff"/>` +
    `<path d="${d}" fill="#000"/>` +
    `</svg>`
  )
}

/**
 * PNG, Graustufen 8 Bit. `modulPx` 8 ergibt für die Landing-URL (Version 4, 33 Module
 * + Ruhezone) 328 px — auf 25 mm Druckbreite rund 330 dpi.
 */
export function qrPng(text: string, opts: { modulPx?: number; ruhezone?: number } = {}): Uint8Array {
  const px = Math.max(1, Math.floor(opts.modulPx ?? 8))
  const rz = opts.ruhezone ?? 4
  const m = qrMatrix(text)
  const n = m.length
  const breite = (n + 2 * rz) * px

  // Rohdaten: je Zeile ein Filterbyte (0 = keiner), dann ein Byte pro Pixel.
  const zeilenLaenge = breite + 1
  const roh = new Uint8Array(zeilenLaenge * breite)
  for (let py = 0; py < breite; py++) {
    const my = Math.floor(py / px) - rz
    const o = py * zeilenLaenge
    roh[o] = 0
    for (let pxX = 0; pxX < breite; pxX++) {
      const mx = Math.floor(pxX / px) - rz
      const dunkel = my >= 0 && my < n && mx >= 0 && mx < n && m[my][mx]
      roh[o + 1 + pxX] = dunkel ? 0x00 : 0xff
    }
  }

  const ihdr = new Uint8Array(13)
  schreibeU32(ihdr, 0, breite)
  schreibeU32(ihdr, 4, breite)
  ihdr[8] = 8 // Bittiefe
  ihdr[9] = 0 // Farbtyp Graustufen
  ihdr[10] = 0 // Kompression deflate
  ihdr[11] = 0 // Filtermethode
  ihdr[12] = 0 // kein Interlace

  return verbinde([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlibStored(roh)),
    chunk('IEND', new Uint8Array(0)),
  ])
}
