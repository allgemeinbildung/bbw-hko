// png.ts — PNG ohne Abhängigkeiten (Browser, SSR, Node): Handwerk für den QR-Code
// (qr.ts) und für Raster und Farbbalken der Word-Dokumente (docx-raster.ts).

/** zlib-Strom aus unkomprimierten Blöcken (je höchstens 65 535 Bytes). */
export function zlibStored(daten: Uint8Array): Uint8Array {
  const BLOCK = 0xffff
  const anzahl = Math.max(1, Math.ceil(daten.length / BLOCK))
  const out = new Uint8Array(2 + anzahl * 5 + daten.length + 4)
  out[0] = 0x78 // CMF: deflate, 32-KB-Fenster
  out[1] = 0x01 // FLG: (0x78 << 8 | 0x01) % 31 === 0
  let o = 2
  for (let i = 0; i < anzahl; i++) {
    const teil = daten.subarray(i * BLOCK, Math.min(daten.length, (i + 1) * BLOCK))
    const len = teil.length
    out[o++] = i === anzahl - 1 ? 1 : 0 // BFINAL, BTYPE 00
    out[o++] = len & 0xff
    out[o++] = len >>> 8
    out[o++] = ~len & 0xff
    out[o++] = (~len >>> 8) & 0xff
    out.set(teil, o)
    o += len
  }
  schreibeU32(out, o, adler32(daten))
  return out
}

export function chunk(typ: string, daten: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + daten.length)
  schreibeU32(out, 0, daten.length)
  for (let i = 0; i < 4; i++) out[4 + i] = typ.charCodeAt(i)
  out.set(daten, 8)
  schreibeU32(out, 8 + daten.length, crc32(out.subarray(4, 8 + daten.length)))
  return out
}

let CRC_TABELLE: Uint32Array | null = null

function crc32(daten: Uint8Array): number {
  if (!CRC_TABELLE) {
    CRC_TABELLE = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      CRC_TABELLE[n] = c >>> 0
    }
  }
  let crc = 0xffffffff
  for (let i = 0; i < daten.length; i++) crc = CRC_TABELLE[(crc ^ daten[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function adler32(daten: Uint8Array): number {
  let a = 1
  let b = 0
  // Modulo nur alle 5552 Bytes (zlib-Grenze) — bis dahin bleibt b sicher im Ganzzahlbereich.
  for (let i = 0; i < daten.length; ) {
    const ende = Math.min(daten.length, i + 5552)
    for (; i < ende; i++) {
      a += daten[i]
      b += a
    }
    a %= 65521
    b %= 65521
  }
  return ((b << 16) | a) >>> 0
}

export function schreibeU32(ziel: Uint8Array, o: number, wert: number): void {
  ziel[o] = (wert >>> 24) & 0xff
  ziel[o + 1] = (wert >>> 16) & 0xff
  ziel[o + 2] = (wert >>> 8) & 0xff
  ziel[o + 3] = wert & 0xff
}

export function verbinde(teile: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(teile.reduce((s, t) => s + t.length, 0))
  let o = 0
  for (const t of teile) {
    out.set(t, o)
    o += t.length
  }
  return out
}

/**
 * PNG mit 1 Bit und zwei Farben: Index 0 weiss, Index 1 `farbe` (Hex ohne «#»).
 * `an(x, y)` sagt, welche Pixel farbig sind.
 */
function zweiFarbenPng(breite: number, hoehe: number, farbe: string, an: (x: number, y: number) => boolean): Uint8Array {
  const zeilenLaenge = Math.ceil(breite / 8) + 1
  const roh = new Uint8Array(zeilenLaenge * hoehe)
  for (let y = 0; y < hoehe; y++) {
    const o = y * zeilenLaenge
    for (let x = 0; x < breite; x++) if (an(x, y)) roh[o + 1 + (x >> 3)] |= 0x80 >> (x & 7)
  }
  const ihdr = new Uint8Array(13)
  schreibeU32(ihdr, 0, breite)
  schreibeU32(ihdr, 4, hoehe)
  ihdr[8] = 1 // Bittiefe
  ihdr[9] = 3 // Farbtyp Palette
  const rgb = [0, 2, 4].map((i) => parseInt(farbe.slice(i, i + 2), 16))
  return verbinde([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('PLTE', new Uint8Array([255, 255, 255, ...rgb])),
    chunk('IDAT', zlibStored(roh)),
    chunk('IEND', new Uint8Array(0)),
  ])
}

/** Karo-Raster aus `spalten` × `zeilen` Kästchen, je 25 px (bei 4.25 mm rund 150 dpi). */
export function rasterPng(spalten: number, zeilen: number, farbe: string): Uint8Array {
  const k = 25
  const breite = spalten * k + 1
  const hoehe = zeilen * k + 1
  return zweiFarbenPng(breite, hoehe, farbe, (x, y) => x % k === 0 || y % k === 0)
}

/** Einfarbige Fläche (wird beim Einsetzen auf die Zielgrösse gestreckt). */
export function farbPng(farbe: string): Uint8Array {
  return zweiFarbenPng(8, 8, farbe, () => true)
}
