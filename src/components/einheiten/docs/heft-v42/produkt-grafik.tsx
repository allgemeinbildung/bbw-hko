import type { ReactNode } from 'react'
import type { ProduktBild, ProduktBildBalken, ProduktBildBlock, ProduktBildKommunikation, ProduktBildNetz, ProduktBildWaage } from '../../../../lib/einheiten/types'

/**
 * Heft v4.2 — grafische Blockarten des Produktbilds (Entscheid 02.12.2026): Landkarte/Netz,
 * Balken, Waage, Ablauf. Der Renderer zeichnet sie aus den Daten, hier als inline SVG.
 * Spiegel in src/lib/einheiten/docx-produkt-grafik-v42.ts (Word, als Tabellen). Die
 * Ableitungen (Seiten des Netzes, Saldo, Neigung der Waage, Beträge) stehen hier und
 * werden von Word mitbenutzt, damit beide Formate dasselbe zeigen.
 *
 * Kontur statt Farbe: alles in Tintenfarbe (`currentColor`), Unterschiede über gefüllt,
 * leer, gestrichelt — die Hefte werden schwarz-weiss kopiert. Kein Stylesheet: Regeln in
 * produkt-bild.css änderten jede exportierte Einheit (vgl. E26).
 */

export type MarkeForm = 'voll' | 'leer' | 'halb'

// ── Gemeinsame Ableitungen (HTML und Word) ───────────────────────────────

/** Betrag Schweizer Schreibweise: Tausender mit ’, echtes Minus, optional Plus. */
export function betragText(n: number, plus = false): string {
  const abs = Math.round(Math.abs(n) * 100) / 100
  const [ganz, rest] = String(abs).split('.')
  const mit = ganz.replace(/\B(?=(\d{3})+(?!\d))/g, '’') + (rest ? '.' + rest.padEnd(2, '0') : '')
  return (n < 0 ? '−' : plus && n > 0 ? '+' : '') + mit
}

/** Saldo = Summe der Beträge; `vorher` nur, wenn ein Posten einen Vorher-Wert hat. */
export function balkenSaldo(b: ProduktBildBalken): { jetzt: number; vorher: number | null } {
  const posten = (b.posten || []).filter((p) => p && Number.isFinite(p.betrag))
  const jetzt = posten.reduce((s, p) => s + p.betrag, 0)
  const vorher = posten.some((p) => Number.isFinite(p.vorher)) ? posten.reduce((s, p) => s + (Number.isFinite(p.vorher) ? (p.vorher as number) : p.betrag), 0) : null
  return { jetzt: Math.round(jetzt * 100) / 100, vorher: vorher === null ? null : Math.round(vorher * 100) / 100 }
}

/** Zeilen des Balkens in Reihenfolge: Gruppenkopf, dann die Posten der Gruppe; Posten ohne Gruppe zuerst. */
export type BalkenZeile = { art: 'gruppe'; text: string } | { art: 'posten'; text: string; betrag: number; vorher?: number; marke?: string }
export function balkenZeilen(b: ProduktBildBalken): BalkenZeile[] {
  const posten = (b.posten || []).filter((p) => p && p.text && Number.isFinite(p.betrag))
  const gruppen = (b.gruppen || []).filter((g) => g && g.key)
  const bekannt = new Set(gruppen.map((g) => g.key))
  const out: BalkenZeile[] = []
  const zeile = (p: ProduktBildBalken['posten'][number]): BalkenZeile => ({ art: 'posten', text: p.text, betrag: p.betrag, vorher: Number.isFinite(p.vorher) ? p.vorher : undefined, marke: p.marke })
  posten.filter((p) => !p.gruppe || !bekannt.has(p.gruppe)).forEach((p) => out.push(zeile(p)))
  for (const g of gruppen) {
    const teil = posten.filter((p) => p.gruppe === g.key)
    if (!teil.length) continue
    out.push({ art: 'gruppe', text: g.text })
    teil.forEach((p) => out.push(zeile(p)))
  }
  return out
}

/** Skala: Anteil links der Null (Ausgaben) und Einheit pro Betrag, für eine Breite 1. */
export function balkenSkala(b: ProduktBildBalken, saldo?: { jetzt: number; vorher: number | null }): { links: number; proBetrag: number } {
  const s = saldo ?? balkenSaldo(b)
  const werte = [...(b.posten || []).flatMap((p) => [p.betrag, ...(Number.isFinite(p.vorher) ? [p.vorher as number] : [])]), s.jetzt, ...(s.vorher === null ? [] : [s.vorher])].filter(Number.isFinite)
  const pos = Math.max(0, ...werte)
  const neg = Math.max(0, ...werte.map((w) => -w))
  const summe = pos + neg || 1
  return { links: neg / summe, proBetrag: 1 / summe }
}

/**
 * Was der Balken zeigt. `ansicht: "gruppen"`: je Gruppe ohne `ausblenden` ein Posten mit der
 * Summe (und Vorher-Summe); Posten mit Marke bleiben über `markiert` für eine Liste daneben.
 * Der Saldo rechnet immer über alle Posten (balkenSaldo am Original).
 */
export function balkenAnsicht(b: ProduktBildBalken): ProduktBildBalken {
  if (b.ansicht !== 'gruppen') return b
  const posten = (b.posten || []).filter((p) => p && Number.isFinite(p.betrag))
  const out: ProduktBildBalken['posten'] = []
  for (const g of (b.gruppen || []).filter((x) => x && x.key && !x.ausblenden)) {
    const teil = posten.filter((p) => p.gruppe === g.key)
    if (!teil.length) continue
    const summe = teil.reduce((s, p) => s + p.betrag, 0)
    const vorher = teil.some((p) => Number.isFinite(p.vorher)) ? teil.reduce((s, p) => s + (Number.isFinite(p.vorher) ? (p.vorher as number) : p.betrag), 0) : undefined
    out.push({ text: g.text, betrag: Math.round(summe * 100) / 100, ...(vorher !== undefined ? { vorher: Math.round(vorher * 100) / 100 } : {}) })
  }
  return { einheit: b.einheit, saldo: b.saldo, posten: out }
}

/** Gesamtgewicht je Seite; `neigung` −1: links sinkt, 1: rechts sinkt, 0: im Gleichgewicht. */
export function waageGewicht(w: ProduktBildWaage): { links: number; rechts: number; neigung: -1 | 0 | 1 } {
  const summe = (s: ProduktBildWaage['links']) => (s?.punkte || []).reduce((n, p) => n + (p?.gewicht || 1), 0)
  const links = summe(w.links)
  const rechts = summe(w.rechts)
  return { links, rechts, neigung: links > rechts ? -1 : rechts > links ? 1 : 0 }
}

/** Gewicht als drei Kreise: ●●○ für 2. */
export function gewichtZeichen(g: number | undefined): string {
  const n = Math.max(1, Math.min(3, g || 1))
  return '●'.repeat(n) + '○'.repeat(3 - n)
}

/** Knoten links und rechts vom Zentrum: nach Gruppe (erste links, zweite rechts), sonst abwechselnd. */
export function netzSeiten(n: ProduktBildNetz): { links: ProduktBildNetz['knoten']; rechts: ProduktBildNetz['knoten']; titelLinks?: string; titelRechts?: string } {
  const knoten = (n.knoten || []).filter((k) => k && k.text)
  const gruppen = (n.gruppen || []).filter((g) => g && g.key).slice(0, 2)
  if (gruppen.length) {
    const links = knoten.filter((k) => k.gruppe === gruppen[0].key)
    const rechts = knoten.filter((k) => k.gruppe !== gruppen[0].key)
    return { links, rechts, titelLinks: gruppen[0].text, titelRechts: gruppen[1]?.text }
  }
  return { links: knoten.filter((_, i) => i % 2 === 0), rechts: knoten.filter((_, i) => i % 2 === 1) }
}

/** Kommunikation: Seite einer Nachricht — ausdrücklich, sonst «Ich» rechts, alle anderen links. */
export function nachrichtSeite(n: { wer?: string; seite?: 'links' | 'rechts' }): 'links' | 'rechts' {
  if (n.seite === 'links' || n.seite === 'rechts') return n.seite
  return /^ich\b/i.test((n.wer || '').trim()) ? 'rechts' : 'links'
}

/** Kopf eines Raums: «Gruppenkanal · 7». */
export function raumKopf(r: { name: string; mitglieder?: number }): string {
  return Number.isFinite(r.mitglieder) ? `${r.name} · ${r.mitglieder}` : r.name
}

/** Räume, die gezeichnet werden: chat höchstens zwei, forum genau einer. */
export function kommRaeume(k: ProduktBildKommunikation): NonNullable<ProduktBildKommunikation['raeume']> {
  const r = (k.raeume || []).filter((x) => x && x.name)
  return k.variante === 'forum' ? r.slice(0, 1) : r.slice(0, 2)
}

/** Zeilenumbruch nach Zeichenzahl (Schreibschrift, geschätzt). */
export function umbrechen(text: string, max: number): string[] {
  const zeilen: string[] = []
  let cur = ''
  for (const w of String(text || '').split(/\s+/).filter(Boolean)) {
    if (cur && (cur + ' ' + w).length > max) { zeilen.push(cur); cur = w } else cur = cur ? cur + ' ' + w : w
  }
  if (cur) zeilen.push(cur)
  return zeilen.length ? zeilen : ['']
}

// ── SVG ──────────────────────────────────────────────────────────────────

/** Schrift in SVG-Einheiten (Breite 600 ≙ Blattbreite). */
const F = 11
const LH = 13.2
/** Mittlere Zeichenbreite der Schreibschrift, gemessen an «HKO Hand» (grosszügig). */
const ZB = 0.56 * F
const W = 600
const HALO = { paintOrder: 'stroke', stroke: 'var(--paper, #fff)', strokeWidth: 3, strokeLinejoin: 'round' } as const

type Marke = (key: string | undefined) => { form: MarkeForm; text: string } | null

function Kreis({ x, y, r, form, label }: { x: number; y: number; r: number; form: MarkeForm; label?: string }) {
  return (
    <g aria-label={label} role={label ? 'img' : undefined}>
      {form === 'halb' && <path d={`M${x} ${y - r} A${r} ${r} 0 0 0 ${x} ${y + r} Z`} fill="currentColor" />}
      <circle cx={x} cy={y} r={r} fill={form === 'voll' ? 'currentColor' : 'var(--paper, #fff)'} fillOpacity={form === 'halb' ? 0 : 1} stroke="currentColor" strokeWidth={1} />
    </g>
  )
}

function Zeilen({ x, y, zeilen, anchor, size = F, bold, lh = LH, halo }: { x: number; y: number; zeilen: string[]; anchor?: 'start' | 'middle' | 'end'; size?: number; bold?: boolean; lh?: number; halo?: boolean }) {
  return (
    <>
      {zeilen.map((t, i) => (
        <text key={i} x={x} y={y + i * lh} fontSize={size} fontWeight={bold ? 700 : undefined} textAnchor={anchor} fill="currentColor" {...(halo ? HALO : {})}>{t}</text>
      ))}
    </>
  )
}

function Svg({ h, w = W, children, titel }: { h: number; w?: number; children: ReactNode; titel: string }) {
  return (
    <svg viewBox={`0 0 ${w} ${Math.ceil(h)}`} role="img" aria-label={titel} preserveAspectRatio="xMidYMid meet"
      style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible', fontFamily: 'inherit', color: 'var(--ink)' }}>
      {children}
    </svg>
  )
}

/** Landkarte: Zentrum in der Mitte (doppelte Kontur), Knoten links/rechts, beschriftete Linien. */
export function NetzSvg({ netz, marke, ziel = 0 }: { netz: ProduktBildNetz; marke: Marke; /** Gewünschtes Verhältnis Höhe/Breite beim Füllen: die Abstände wachsen bis dahin (höchstens 34). */ ziel?: number }): { h: number; el: ReactNode } {
  const { links, rechts, titelLinks, titelRechts } = netzSeiten(netz)
  const SP = 170
  const LX = 0
  const RX = W - SP
  const CX0 = 250
  const CW = 100
  const kopf = titelLinks || titelRechts ? 20 : 0
  const box = (k: ProduktBildNetz['knoten'][number]) => {
    const m = marke(k.marke)
    const zeilen = umbrechen(k.text, Math.floor((SP - (m ? 22 : 12)) / ZB))
    return { k, m, zeilen, h: zeilen.length * LH + 8 }
  }
  // Abstand zwischen den Kästen: 9, beim Füllen so viel, dass die längere Spalte das Ziel erreicht.
  const natur = (liste: ProduktBildNetz['knoten']) => liste.map(box).reduce((s, b) => s + b.h, 0)
  const lang = [links, rechts].sort((a, b) => natur(b) + b.length * 9 - (natur(a) + a.length * 9))[0]
  const luft = ziel && lang.length > 1 ? Math.min(34, Math.max(9, (ziel * W - kopf - natur(lang)) / (lang.length - 1))) : 9
  const stapel = (liste: ProduktBildNetz['knoten']) => {
    const frei = lang.length > 1 ? natur(lang) + luft * (lang.length - 1) - natur(liste) : 0
    // Die kürzere Spalte verteilt sich über dieselbe Höhe, damit die Linien nicht alle oben enden.
    const l = liste.length > 1 ? Math.max(9, frei / (liste.length - 1)) : 0
    let y = kopf + (liste.length === 1 ? frei / 2 : 0)
    return liste.map(box).map((b) => { const o = { ...b, y }; y += b.h + l; return o })
  }
  const L = stapel(links)
  const R = stapel(rechts)
  const hoehe = (s: { y: number; h: number }[]) => (s.length ? s[s.length - 1].y + s[s.length - 1].h : kopf)
  const zz = umbrechen(netz.zentrum, Math.floor((CW - 12) / ZB))
  const ch = Math.max(zz.length * LH + 14, 40)
  const inhalt = Math.max(hoehe(L), hoehe(R), kopf + ch)
  const cy = kopf + (inhalt - kopf - ch) / 2
  const linie = (b: (typeof L)[number], seite: -1 | 1, i: number, n: number) => {
    const x1 = seite < 0 ? CX0 : CX0 + CW
    const y1 = cy + ((i + 1) * ch) / (n + 1)
    const x2 = seite < 0 ? LX + SP : RX
    const y2 = b.y + b.h / 2
    const lbl = b.k.kante ? umbrechen(b.k.kante, Math.floor(76 / (0.56 * 9))).slice(0, 2) : []
    // Beschriftung in der Mitte der Lücke zwischen Knoten und Zentrum (sie ist 80 breit).
    const t = 0.5
    const mx = x1 + (x2 - x1) * t
    const my = y1 + (y2 - y1) * t - (lbl.length - 1) * 5 - 2.5
    return (
      <g key={`${seite}-${i}`}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={0.9} />
        {lbl.length > 0 && <Zeilen x={mx} y={my} zeilen={lbl} anchor="middle" size={Math.min(9, 80 / (Math.max(...lbl.map((z) => z.length)) * 0.56))} lh={10.5} halo />}
      </g>
    )
  }
  const knoten = (b: (typeof L)[number], x: number, i: number) => (
    <g key={`${x}-${i}`}>
      <rect x={x + 0.5} y={b.y + 0.5} width={SP - 1} height={b.h} rx={5} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={0.9} />
      {b.m && <Kreis x={x + 10} y={b.y + 4 + LH * 0.62} r={3.8} form={b.m.form} label={b.m.text} />}
      <Zeilen x={x + (b.m ? 19 : 7)} y={b.y + 4 + LH * 0.78} zeilen={b.zeilen} />
    </g>
  )
  const el = (
    <>
      {titelLinks && <text x={LX + 2} y={13} fontSize={F} fontWeight={700} fill="currentColor">{titelLinks}</text>}
      {titelRechts && <text x={W - 2} y={13} fontSize={F} fontWeight={700} textAnchor="end" fill="currentColor">{titelRechts}</text>}
      {L.map((b, i) => linie(b, -1, i, L.length))}
      {R.map((b, i) => linie(b, 1, i, R.length))}
      {L.map((b, i) => knoten(b, LX, i))}
      {R.map((b, i) => knoten(b, RX, i))}
      <rect x={CX0} y={cy} width={CW} height={ch} rx={8} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={1.4} />
      <rect x={CX0 + 3} y={cy + 3} width={CW - 6} height={ch - 6} rx={6} fill="none" stroke="currentColor" strokeWidth={0.6} />
      <Zeilen x={CX0 + CW / 2} y={cy + ch / 2 - ((zz.length - 1) * LH) / 2 + F * 0.35} zeilen={zz} anchor="middle" bold />
    </>
  )
  return { h: inhalt + 2, el }
}

/**
 * Balken: Einnahmen grau nach rechts, Ausgaben als Kontur nach links, Saldo schwarz. Mit
 * Vorher-Wert zwei Balken übereinander: oben gestrichelt «vorher», unten «nachher».
 * `ansicht: "gruppen"` zeigt je Gruppe die Summe (Ausschnitt, grössere Schrift).
 */
export function BalkenSvg({ balken, marke, saldoText = 'Saldo' }: { balken: ProduktBildBalken; marke: Marke; saldoText?: string }): { h: number; w: number; el: ReactNode } {
  const ansicht = balkenAnsicht(balken)
  const zeilen = balkenZeilen(ansicht)
  const saldo = balkenSaldo(balken)
  const { links, proBetrag } = balkenSkala(ansicht, saldo)
  const WB = balken.ansicht === 'gruppen' ? 440 : W
  const BX = Math.round(WB * 0.33)
  const BW = Math.round(WB * 0.47)
  const VX = WB
  const x0 = BX + BW * links
  const px = (v: number) => x0 + v * proBetrag * BW
  const posten = zeilen.filter((z) => z.art === 'posten') as Extract<BalkenZeile, { art: 'posten' }>[]
  const mitVorher = posten.some((z) => z.vorher !== undefined) || saldo.vorher !== null
  const mitEin = posten.some((z) => z.betrag > 0)
  const els: ReactNode[] = []
  const leg = [
    ...(mitEin ? [{ art: 'ein', text: 'Einnahmen' }] : []),
    { art: 'aus', text: 'Ausgaben' },
    ...(mitVorher ? [{ art: 'vor', text: 'vorher' }, { art: 'aus', text: 'nachher' }] : []),
  ]
  let lx = 0
  leg.forEach((l, i) => {
    els.push(
      <g key={`l${i}`}>
        <rect x={lx + 0.5} y={3} width={16} height={8} fill={l.art === 'ein' ? 'currentColor' : 'none'} fillOpacity={l.art === 'ein' ? 0.35 : undefined} stroke="currentColor" strokeWidth={0.9} strokeDasharray={l.art === 'vor' ? '2.5 2' : undefined} />
        <text x={lx + 21} y={10.5} fontSize={9.5} fill="currentColor">{l.text}</text>
      </g>,
    )
    lx += 26 + l.text.length * 5.4
  })
  if (balken.einheit) els.push(<text key="einheit" x={VX} y={10.5} fontSize={9.5} textAnchor="end" fill="currentColor">{balken.einheit}</text>)
  let y = 22
  const top = y
  const balkenRect = (v: number, yy: number, bh: number, art: 'ein' | 'aus' | 'saldo' | 'vor', key: string) => (
    <rect key={key} x={Math.min(x0, px(v))} y={yy} width={Math.max(1, Math.abs(px(v) - x0))} height={bh}
      fill={art === 'saldo' ? 'currentColor' : art === 'ein' ? 'currentColor' : art === 'vor' ? 'none' : 'var(--paper, #fff)'}
      fillOpacity={art === 'ein' ? 0.35 : 1} stroke="currentColor" strokeWidth={art === 'saldo' ? 1.2 : 0.9} strokeDasharray={art === 'vor' ? '3 2' : undefined} />
  )
  const zeile = (text: string, v: number, vorher: number | undefined, m: ReturnType<Marke>, stark: boolean, key: string) => {
    const tz = umbrechen(text, Math.floor((BX - 10 - (m ? 14 : 0)) / ZB))
    const zwei = vorher !== undefined && vorher !== v
    const bh = 9
    const h = Math.max(tz.length * LH, zwei ? 2 * (bh + 4) + 2 : LH) + 3
    const art = stark ? 'saldo' : v > 0 ? 'ein' : 'aus'
    els.push(
      <g key={key}>
        {stark && <line x1={0} y1={y - 2} x2={WB} y2={y - 2} stroke="currentColor" strokeWidth={0.9} />}
        {m && <Kreis x={5} y={y + LH * 0.48} r={3.6} form={m.form} label={m.text} />}
        <Zeilen x={m ? 14 : 0} y={y + LH * 0.75} zeilen={tz} bold={stark} />
        {zwei ? (
          <>
            {balkenRect(vorher!, y + 2, bh, 'vor', 'v')}
            <text x={VX} y={y + 2 + bh - 1} fontSize={9} textAnchor="end" fill="currentColor">{`vorher ${betragText(vorher!, stark)}`}</text>
            {balkenRect(v, y + bh + 6, bh, art, 'n')}
            <text x={VX} y={y + 2 * bh + 5} fontSize={F} fontWeight={stark ? 700 : undefined} textAnchor="end" fill="currentColor">{betragText(v, stark)}</text>
          </>
        ) : (
          <>
            {balkenRect(v, y + (LH - bh) / 2 + 1, bh, art, 'n')}
            <text x={VX} y={y + LH * 0.75} fontSize={F} fontWeight={stark ? 700 : undefined} textAnchor="end" fill="currentColor">{betragText(v, stark)}</text>
          </>
        )}
      </g>,
    )
    y += h + 3
  }
  zeilen.forEach((z, i) => {
    if (z.art === 'gruppe') {
      els.push(<text key={`g${i}`} x={0} y={y + 10} fontSize={9.5} fontWeight={700} fill="currentColor" textDecoration="underline">{z.text}</text>)
      y += 13
    } else zeile(z.text, z.betrag, z.vorher, marke(z.marke), false, `p${i}`)
  })
  y += 4
  zeile(balken.saldo || saldoText, saldo.jetzt, saldo.vorher ?? undefined, null, true, 'saldo')
  els.unshift(<line key="null" x1={x0} y1={top - 3} x2={x0} y2={y} stroke="currentColor" strokeWidth={0.9} />)
  // «0» unter der Nulllinie: oben steht rechts die Einheit.
  els.push(<text key="0" x={x0} y={y + 9} fontSize={8.5} textAnchor="middle" fill="currentColor">0</text>)
  return { h: y + 11, w: WB, el: <>{els}</> }
}
/** Waage: Balken kippt zur schwereren Seite, Punkte mit Gewicht ●●○ darunter, Entscheid im Kasten. */
export function WaageSvg({ waage, marke }: { waage: ProduktBildWaage; marke: Marke }): { h: number; el: ReactNode } {
  const g = waageGewicht(waage)
  const MX = W / 2
  const ARM = 190
  const BY = 30
  const d = g.neigung * 14
  const ly = BY - d
  const ry = BY + d
  const lx = MX - ARM
  const rx = MX + ARM
  const pfanne = (x: number, y: number, titel: string, gewicht: number, key: string) => (
    <g key={key}>
      <line x1={x} y1={y} x2={x - 50} y2={y + 26} stroke="currentColor" strokeWidth={0.7} />
      <line x1={x} y1={y} x2={x + 50} y2={y + 26} stroke="currentColor" strokeWidth={0.7} />
      <path d={`M${x - 62} ${y + 26} Q${x} ${y + 44} ${x + 62} ${y + 26} Z`} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={1} />
      <Zeilen x={x} y={y + 22} zeilen={umbrechen(titel, 20).slice(0, 1)} anchor="middle" bold halo />
      <text x={x} y={y + 52} fontSize={9} textAnchor="middle" fill="currentColor">Gewicht {gewicht}</text>
    </g>
  )
  const els: ReactNode[] = [
    <path key="fuss" d={`M${MX} ${BY} L${MX - 14} ${BY + 30} L${MX + 14} ${BY + 30} Z`} fill="currentColor" fillOpacity={0.35} stroke="currentColor" strokeWidth={1} />,
    <line key="arm" x1={lx} y1={ly} x2={rx} y2={ry} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />,
    <circle key="achse" cx={MX} cy={BY} r={3} fill="currentColor" />,
    pfanne(lx, ly, waage.links?.titel || '', g.links, 'pl'),
    pfanne(rx, ry, waage.rechts?.titel || '', g.rechts, 'pr'),
  ]
  const start = BY + Math.abs(d) + 62
  const spalte = (s: ProduktBildWaage['links'], x0: number, breite: number, key: string) => {
    let y = start
    ;(s?.punkte || []).filter((p) => p && p.text).forEach((p, i) => {
      const m = marke(p.marke)
      const tz = umbrechen(p.text, Math.floor((breite - 34 - (m ? 12 : 0)) / ZB))
      els.push(
        <g key={`${key}${i}`}>
          {Array.from({ length: 3 }, (_, k) => (
            <circle key={k} cx={x0 + 4 + k * 8.5} cy={y + LH * 0.45} r={3.2} fill={k < (p.gewicht || 1) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={0.8} />
          ))}
          {m && <Kreis x={x0 + 34} y={y + LH * 0.45} r={3.4} form={m.form} label={m.text} />}
          <Zeilen x={x0 + 30 + (m ? 12 : 0)} y={y + LH * 0.75} zeilen={tz} />
        </g>,
      )
      y += tz.length * LH + 4
    })
    return y
  }
  const yl = spalte(waage.links, 0, MX - 12, 'l')
  const yr = spalte(waage.rechts, MX + 12, MX - 12, 'r')
  let y = Math.max(yl, yr) + 4
  const ez = umbrechen(`Entscheid: ${waage.entscheid || ''}`, Math.floor((W - 20) / ZB))
  const eh = ez.length * LH + 8
  els.push(
    <g key="entscheid">
      <rect x={0.5} y={y} width={W - 1} height={eh} rx={4} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <Zeilen x={9} y={y + 4 + LH * 0.75} zeilen={ez} bold />
    </g>,
  )
  y += eh + 1
  return { h: y, el: <>{els}</> }
}

/** Ablauf: Zeitstrahl mit Pfeil, je Schritt ein Kreis (Marke oder Nummer), Zeit darüber, Text darunter. */
export function AblaufSvg({ schritte, marke }: { schritte: NonNullable<ProduktBildBlock['ablauf']>; marke: Marke }): { h: number; el: ReactNode } {
  const liste = schritte.filter((s) => s && s.text)
  const n = Math.max(1, liste.length)
  const sw = W / n
  const mitZeit = liste.some((s) => s.zeit)
  const ly = (mitZeit ? 16 : 2) + 9
  let hMax = 0
  const els: ReactNode[] = [
    <line key="strahl" x1={4} y1={ly} x2={W - 8} y2={ly} stroke="currentColor" strokeWidth={1.2} />,
    <path key="pfeil" d={`M${W - 10} ${ly - 5} L${W} ${ly} L${W - 10} ${ly + 5} Z`} fill="currentColor" />,
  ]
  liste.forEach((s, i) => {
    const cx = sw * i + sw / 2
    const m = marke(s.marke)
    const tz = umbrechen(s.text, Math.floor((sw - 10) / ZB))
    hMax = Math.max(hMax, tz.length * LH)
    els.push(
      <g key={i}>
        {s.zeit && <text x={cx} y={12} fontSize={9.5} fontWeight={700} textAnchor="middle" fill="currentColor">{s.zeit}</text>}
        {m ? <Kreis x={cx} y={ly} r={7} form={m.form} label={m.text} /> : (
          <>
            <circle cx={cx} cy={ly} r={8} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={1.1} />
            <text x={cx} y={ly + 3.4} fontSize={9.5} fontWeight={700} textAnchor="middle" fill="currentColor">{i + 1}</text>
          </>
        )}
        <Zeilen x={cx} y={ly + 14 + LH * 0.75} zeilen={tz} anchor="middle" />
      </g>,
    )
  })
  return { h: ly + 14 + hMax + 2, el: <>{els}</> }
}

/** Symbol «Personen» vor der Mitgliederzahl: zwei Köpfe als Kontur. */
function Personen({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth={0.9}>
      <circle cx={x + 3.5} cy={y - 6} r={2.4} />
      <path d={`M${x} ${y} Q${x + 3.5} ${y - 5} ${x + 7} ${y}`} />
      <circle cx={x + 9} cy={y - 6.5} r={2.2} />
      <path d={`M${x + 6.5} ${y - 1.5} Q${x + 9} ${y - 5.5} ${x + 12} ${y}`} />
    </g>
  )
}

/**
 * Digitale Kommunikation (05.12.2026). `chat`: Räume nebeneinander, Kopf mit Raumname und
 * Mitgliederzahl, Sprechblasen links (andere) und rechts (ich, grau hinterlegt). `mail`: Kopf
 * An/Cc/Betreff, darunter der Text. `forum`: erster Beitrag, Antworten eingerückt an einer Linie.
 * Alles Kontur — eigene Blasen zusätzlich leicht grau, sie bleiben auch ohne Grau erkennbar (rechts).
 */
export function KommunikationSvg({ komm, marke }: { komm: ProduktBildKommunikation; marke: Marke }): { h: number; el: ReactNode } {
  const els: ReactNode[] = []
  const KOPF = 22
  const PAD = 7
  if (komm.variante === 'mail' && komm.mail) {
    const m = komm.mail
    const felder: [string, string][] = [['An', m.an], ...(m.cc ? [['Cc', m.cc] as [string, string]] : []), ['Betreff', m.betreff]]
    let y = 0
    const top = y
    const mk = marke(m.marke)
    felder.forEach(([lbl, wert], i) => {
      const tz = umbrechen(wert || '', Math.floor((W - 80 - PAD) / ZB))
      els.push(
        <g key={`f${i}`}>
          <text x={PAD} y={y + 4 + LH * 0.78} fontSize={F} fontWeight={700} fill="currentColor">{lbl}:</text>
          <Zeilen x={70} y={y + 4 + LH * 0.78} zeilen={tz} bold={lbl === 'Betreff'} />
        </g>,
      )
      y += tz.length * LH + 6
      els.push(<line key={`l${i}`} x1={0} y1={y} x2={W} y2={y} stroke="currentColor" strokeWidth={i === felder.length - 1 ? 1.2 : 0.5} />)
    })
    y += 6
    if (mk) els.push(<Kreis key="mk" x={W - 12} y={y + 6} r={3.8} form={mk.form} label={mk.text} />)
    for (const [i, abs] of (m.text || []).filter(Boolean).entries()) {
      const tz = umbrechen(abs, Math.floor((W - 2 * PAD - (mk ? 16 : 0)) / ZB))
      els.push(<Zeilen key={`t${i}`} x={PAD} y={y + LH * 0.78} zeilen={tz} />)
      y += tz.length * LH + 5
    }
    y += 3
    els.unshift(<rect key="rahmen" x={0.5} y={top + 0.5} width={W - 1} height={y - top} rx={4} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={1.1} />)
    return { h: y + 1, el: <>{els}</> }
  }

  const raeume = kommRaeume(komm)
  const n = Math.max(1, raeume.length)
  const GAP = 14
  const RW = (W - GAP * (n - 1)) / n
  const forum = komm.variante === 'forum'
  // Erst messen, dann zeichnen: alle Räume gleich hoch.
  const gemessen = raeume.map((r) => {
    let y = KOPF + PAD
    const bl = (r.nachrichten || []).filter((x) => x && x.text).map((nr, i) => {
      const rechts = !forum && nachrichtSeite(nr) === 'rechts'
      const einzug = forum && i > 0 ? 26 : 0
      const bw = forum ? RW - 2 * PAD - einzug : Math.min(RW - 2 * PAD, Math.max(RW * 0.78, 120))
      const m = marke(nr.marke)
      const tz = umbrechen(nr.text, Math.floor((bw - 14 - (m ? 12 : 0)) / ZB))
      const breite = forum ? bw : Math.min(bw, Math.max(...tz.map((z) => z.length)) * ZB + 16 + (m ? 12 : 0), bw)
      const x = forum ? PAD + einzug : rechts ? RW - PAD - breite : PAD
      const o = { nr, rechts, m, tz, x, y, breite, wy: y + 9, by: y + 12, bh: tz.length * LH + 8, einzug }
      y = o.by + o.bh + 7
      return o
    })
    return { r, bl, h: y + PAD - 7 }
  })
  const H = Math.max(KOPF + 30, ...gemessen.map((g) => g.h))
  gemessen.forEach((g, ri) => {
    const x0 = ri * (RW + GAP)
    els.push(
      <g key={`r${ri}`} transform={`translate(${x0} 0)`}>
        <rect x={0.5} y={0.5} width={RW - 1} height={H - 1} rx={6} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={1.1} />
        <line x1={0.5} y1={KOPF} x2={RW - 0.5} y2={KOPF} stroke="currentColor" strokeWidth={0.9} />
        <text x={PAD} y={15} fontSize={F} fontWeight={700} fill="currentColor">{forum ? g.r.name : `# ${g.r.name}`}</text>
        {Number.isFinite(g.r.mitglieder) && (
          <>
            <Personen x={RW - PAD - 34} y={16} />
            <text x={RW - PAD} y={15} fontSize={F} fontWeight={700} textAnchor="end" fill="currentColor">{g.r.mitglieder}</text>
          </>
        )}
        {forum && g.bl.length > 1 && (
          <line x1={PAD + 10} y1={g.bl[0].by + g.bl[0].bh} x2={PAD + 10} y2={g.bl[g.bl.length - 1].by + 10} stroke="currentColor" strokeWidth={0.8} strokeDasharray="3 2" />
        )}
        {g.bl.map((b, i) => (
          <g key={i}>
            {forum && i > 0 && <line x1={PAD + 10} y1={b.by + 10} x2={b.x} y2={b.by + 10} stroke="currentColor" strokeWidth={0.8} strokeDasharray="3 2" />}
            <text x={b.rechts ? b.x + b.breite : b.x + 2} y={b.wy} fontSize={8.5} fontWeight={700} textAnchor={b.rechts ? 'end' : 'start'} fill="currentColor">{b.nr.wer}</text>
            <rect x={b.x + 0.5} y={b.by} width={b.breite - 1} height={b.bh} rx={7}
              fill={b.rechts ? 'currentColor' : 'var(--paper, #fff)'} fillOpacity={b.rechts ? 0.1 : 1} stroke="currentColor" strokeWidth={b.rechts ? 1.2 : 0.9} />
            {/* Zipfel der Blase zur Seite der sprechenden Person */}
            {!forum && (b.rechts
              ? <path d={`M${b.x + b.breite - 9} ${b.by + b.bh} L${b.x + b.breite - 2} ${b.by + b.bh + 5} L${b.x + b.breite - 15} ${b.by + b.bh}`} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={0.9} />
              : <path d={`M${b.x + 9} ${b.by + b.bh} L${b.x + 2} ${b.by + b.bh + 5} L${b.x + 15} ${b.by + b.bh}`} fill="var(--paper, #fff)" stroke="currentColor" strokeWidth={0.9} />)}
            {b.m && <Kreis x={b.x + 9} y={b.by + 4 + LH * 0.5} r={3.4} form={b.m.form} label={b.m.text} />}
            <Zeilen x={b.x + 7 + (b.m ? 12 : 0)} y={b.by + 4 + LH * 0.78} zeilen={b.tz} />
          </g>
        ))}
      </g>,
    )
  })
  return { h: H, el: <>{els}</> }
}

/** Grafische Blockart eines Blocks, sonst `null`. */
export type GrafikArt = 'netz' | 'balken' | 'waage' | 'ablauf' | 'kommunikation'
export function grafikArt(b: ProduktBildBlock): GrafikArt | null {
  if (b.kommunikation) return 'kommunikation'
  if (b.netz) return 'netz'
  if (b.balken) return 'balken'
  if (b.waage) return 'waage'
  if (b.ablauf?.length) return 'ablauf'
  return null
}

/**
 * Ein grafischer Block als SVG. Ohne `fuellen` in natürlicher Höhe (Seitenverhältnis aus dem
 * Inhalt); mit `fuellen` nimmt er den Platz, den der Flex-Elternteil gibt, und skaliert hinein
 * (nie darüber hinaus — `.a4-page` schneidet ab).
 */
export function GrafikBlock({ bild, block, marke, fuellen = false }: { bild: ProduktBild; block: ProduktBildBlock; marke: Marke; fuellen?: boolean }) {
  const g = block.netz ? NetzSvg({ netz: block.netz, marke, ziel: fuellen ? 0.5 : 0 })
    : block.balken ? BalkenSvg({ balken: block.balken, marke })
    : block.waage ? WaageSvg({ waage: block.waage, marke })
    : block.ablauf?.length ? AblaufSvg({ schritte: block.ablauf, marke })
    : block.kommunikation ? KommunikationSvg({ komm: block.kommunikation, marke })
    : null
  if (!g) return null
  const w = 'w' in g ? (g as { w: number }).w : W
  const svg = <Svg h={g.h} w={w} titel={block.titel || bild.titel}>{g.el}</Svg>
  if (!fuellen) return <div style={{ aspectRatio: `${w} / ${Math.ceil(g.h)}`, width: '100%' }}>{svg}</div>
  return (
    <div style={{ flex: '1 1 0', minHeight: 0, position: 'relative', marginTop: '1mm' }}>
      <div style={{ position: 'absolute', inset: 0 }}>{svg}</div>
    </div>
  )
}