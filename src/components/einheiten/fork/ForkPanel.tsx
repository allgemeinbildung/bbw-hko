/**
 * Fork-Pilot «Meine Fassung» — Leiste über der Vorschau der Workbench (nur kt1 + v4.2).
 *
 * Markieren → Auftrag + Kommentar → Bündel je Heft → abschicken → Vorschau im Heft →
 * Block für Block übernehmen. Alles, was sie in der Vorschau zeigt (Hervorhebung,
 * Hover, Auswahl), setzt sie als `data-fk-*`-Attribute direkt im DOM der Vorschau;
 * die Downloads rendern getrennt (renderToStaticMarkup) und sehen davon nichts.
 * Mitgeschickt werden nur Auftrag, Rohpfad, Kommentar und der eigene Text (Invariante 9).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { AUFTRAEGE } from '../../../lib/fork/positivliste'
import { HINWEIS_START, HINWEIS_UPLOAD, VERMERK } from '../../../lib/fork/typen'
import type { AuftragKey, BuendelHeft, BuendelSicht, Entscheid, FassungsDatei, ForkProp, KommentarEingabe } from '../../../lib/fork/typen'
import { HEFT_LABEL, HINWEIS_OPENAI, VERMERK_CSS, auftraegeFuer, grundKlartext, heftVon, lesbar, pruefeDatei, stellenName } from './fork-hilfe'
import { manuellBearbeitbar, type ManuellStelle } from '../../../lib/fork/manuell'

interface Props {
  fork: ForkProp
  /** Hülle der Bildschirmvorschau (`main.pages`). */
  pagesRef: RefObject<HTMLElement | null>
  /** Ändert sich, wenn die Vorschau ein anderes Dokument zeigt. */
  renderKey: string
  /** Wechselt die Vorschau auf das Heft, in dem ein Block liegt. */
  zeige: (heft: BuendelHeft) => void
}

type Buendel = Partial<Record<BuendelHeft, KommentarEingabe[]>>
/** Wahl im Dialog: ein Auftrag ans Modell oder «Selbst bearbeiten» (15.11.2026). */
type Wahl = AuftragKey | 'manuell'
interface Auswahl { datei: FassungsDatei; pfad: string; x: number; y: number; auftraege: AuftragKey[]; manuell: boolean }
const SPRUNG_KEY = 'hko-fork-sprung'

const KOMMENTAR_MAX = 2000
const HEFTE: BuendelHeft[] = ['A', 'B', 'auftrag']
const STATUS_LABEL: Record<BuendelSicht['status'], string> = {
  offen: 'in Arbeit', vorschlag: 'Vorschlag bereit', unvollstaendig: 'unvollständig, nicht übernehmbar', fehler: 'Fehler', abgeschlossen: 'erledigt',
}
const speicherKey = (id: string) => `hko-fork:${id}`
const GELOESCHT_KEY = 'hko-fork-geloescht'

function ladeBuendel(id: string): Buendel {
  try { const s = localStorage.getItem(speicherKey(id)); return s ? (JSON.parse(s) as Buendel) : {} } catch { return {} }
}
function geheZu(param: string, wert: string) {
  const u = new URL(window.location.href)
  u.search = ''
  u.searchParams.set(param, wert)
  window.location.assign(u.toString())
}
async function fehlerAus(res: Response): Promise<string> {
  try { const b = await res.json(); if (b?.fehler) return String(b.fehler) } catch { /* keine JSON-Antwort */ }
  return `Das hat nicht geklappt (Status ${res.status}). Bitte nochmals versuchen.`
}
const alleFelder = (wurzel: HTMLElement | null) => Array.from(wurzel?.querySelectorAll<HTMLElement>('[data-feld]') ?? [])

export default function ForkPanel({ fork, pagesRef, renderKey, zeige }: Props) {
  const { einheitId, modus } = fork
  const api = `/api/fassungen/${encodeURIComponent(einheitId)}`
  const [offen, setOffen] = useState(true)
  const [markieren, setMarkieren] = useState(false)
  const [auswahl, setAuswahl] = useState<Auswahl | null>(null)
  const [auftrag, setAuftrag] = useState<Wahl | ''>('')
  // Selbst bearbeiten: geladener Text, Entwurf, erlaubte Länge.
  // Ein Textfeld ist ein Block mit genau einer Stelle ohne Namen (`block: false`).
  const [eigen, setEigen] = useState<{ stellen: ManuellStelle[]; entwurf: string[]; block: boolean; max?: number; maxJe?: number; fest: number; wahl?: { id: string; name: string }[] } | null>(null)
  const [speichert, setSpeichert] = useState(false)
  const [kommentar, setKommentar] = useState('')
  const [buendel, setBuendel] = useState<Buendel>(() => ladeBuendel(einheitId))
  const [texte, setTexte] = useState<Partial<Record<BuendelHeft, { text: string; datei: File | null }>>>({})
  const [sende, setSende] = useState<{ heft: BuendelHeft; start: number } | null>(null)
  const [sekunden, setSekunden] = useState(0)
  const [fehler, setFehler] = useState<string | null>(null)
  // Kurze Bestätigungen (UX-Test 15.11.2026: «Hinzugefügt», «Fassung gelöscht», Klick auf festen Teil).
  const [notiz, setNotiz] = useState<string | null>(null)
  const [ueberlauf, setUeberlauf] = useState<number[]>([])
  const abbruch = useRef<AbortController | null>(null)
  // Beim Markieren klebt die Leiste unter der Dokumentzeile (07.12.2026). Gescrollt wird die
  // Seite; die Dokumentzeile ist selbst sticky und bricht je nach Breite um — darum gemessen.
  const leisteRef = useRef<HTMLElement>(null)
  const [dochead, setDochead] = useState(0)
  useEffect(() => {
    const el = leisteRef.current?.parentElement?.querySelector<HTMLElement>('.wb-dochead')
    if (!markieren || !el) return
    const messe = () => setDochead(Math.floor(el.getBoundingClientRect().height))
    messe()
    const ro = new ResizeObserver(messe)
    ro.observe(el)
    return () => ro.disconnect()
  }, [markieren])

  const vorschauB = useMemo(
    () => (modus === 'vorschau' ? fork.fassung?.buendel.find((b) => b.id === fork.vorschauBuendelId) ?? null : null),
    [fork, modus],
  )
  const [entscheide, setEntscheide] = useState<Record<string, Entscheid>>(() => ({ ...(vorschauB?.entscheide ?? {}) }))
  const hell = useMemo(() => new Set(modus === 'vorschau' ? fork.vorgeschlagen : modus === 'fassung' ? fork.geaendert : []), [fork, modus])
  const imBuendel = useMemo(
    () => new Set(Object.values(buendel).flatMap((l) => (l ?? []).map((k) => `${k.datei}:${k.pfad}`))),
    [buendel],
  )

  useEffect(() => {
    try {
      if (sessionStorage.getItem(GELOESCHT_KEY) === einheitId) { sessionStorage.removeItem(GELOESCHT_KEY); setNotiz('Ihre Fassung ist gelöscht. Sie sehen wieder das Original.') }
      const sprung = sessionStorage.getItem(SPRUNG_KEY)
      if (sprung) {
        sessionStorage.removeItem(SPRUNG_KEY)
        setNotiz('Ihre Änderung ist gespeichert.')
        const i = sprung.indexOf(':')
        if (i > 0) setTimeout(() => zeigeBlock(sprung.slice(0, i), sprung.slice(i + 1)), 400)
      }
    } catch { /* ohne sessionStorage keine Bestätigung */ }
  }, [einheitId])

  useEffect(() => {
    if (!notiz) return
    const t = setTimeout(() => setNotiz(null), 6000)
    return () => clearTimeout(t)
  }, [notiz])

  useEffect(() => {
    try {
      if (Object.values(buendel).some((l) => l?.length)) localStorage.setItem(speicherKey(einheitId), JSON.stringify(buendel))
      else localStorage.removeItem(speicherKey(einheitId))
    } catch { /* privater Modus — dann ohne Gedächtnis */ }
  }, [buendel, einheitId])

  // Hervorhebung + Überlauf: nach jedem Rendern der Vorschau neu setzen bzw. messen.
  useEffect(() => {
    const wurzel = pagesRef.current
    if (!wurzel) return
    let raf = 0
    const pruefe = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        for (const el of alleFelder(wurzel)) {
          const f = el.getAttribute('data-feld') ?? ''
          el.toggleAttribute('data-fk-hl', hell.has(f))
          el.toggleAttribute('data-fk-mark', imBuendel.has(f))
          el.toggleAttribute('data-fk-sel', !!auswahl && f === `${auswahl.datei}:${auswahl.pfad}`)
          // UX-Test 15.11.2026: wählbare Blöcke im Markiermodus dauerhaft sichtbar, nicht erst beim Überfahren.
          const i = f.indexOf(':')
          el.toggleAttribute('data-fk-waehlbar', markieren && i > 0 && (
            auftraegeFuer(f.slice(0, i) as FassungsDatei, f.slice(i + 1), fork.zielMuster).length > 0 || manuellBearbeitbar(f.slice(0, i), f.slice(i + 1))))
        }
        const voll: number[] = []
        wurzel.querySelectorAll<HTMLElement>('.a4-page').forEach((s, i) => { if (s.scrollHeight > s.clientHeight + 2) voll.push(i + 1) })
        setUeberlauf((alt) => (alt.join() === voll.join() ? alt : voll))
      })
    }
    pruefe()
    const mo = new MutationObserver(pruefe)
    mo.observe(wurzel, { childList: true, subtree: true })
    return () => { mo.disconnect(); cancelAnimationFrame(raf) }
  }, [pagesRef, renderKey, hell, imBuendel, auswahl, markieren, fork.zielMuster])

  // Markieren: Hover-Kontur und Klick auf Blöcke mit passendem Auftrag.
  const zielVon = useCallback((start: EventTarget | null) => {
    let el = start instanceof HTMLElement ? start.closest<HTMLElement>('[data-feld]') : null
    while (el) {
      const attr = el.getAttribute('data-feld') ?? ''
      const i = attr.indexOf(':')
      const datei = attr.slice(0, i) as FassungsDatei
      const pfad = attr.slice(i + 1)
      const auftraege = i > 0 ? auftraegeFuer(datei, pfad, fork.zielMuster) : []
      const manuell = i > 0 && manuellBearbeitbar(datei, pfad)
      if (auftraege.length || manuell) return { el, datei, pfad, auftraege, manuell }
      el = el.parentElement?.closest<HTMLElement>('[data-feld]') ?? null
    }
    return null
  }, [fork.zielMuster])

  useEffect(() => {
    const wurzel = pagesRef.current
    if (!wurzel || !markieren) return
    let hover: HTMLElement | null = null
    const ueber = (e: MouseEvent) => {
      const z = zielVon(e.target)
      if (hover && hover !== z?.el) hover.removeAttribute('data-fk-hover')
      hover = z?.el ?? null
      hover?.setAttribute('data-fk-hover', '')
    }
    const klick = (e: MouseEvent) => {
      const z = zielVon(e.target)
      if (!z) { setNotiz('Diesen Teil kann man nicht anpassen. Wählbar sind die gestrichelt umrandeten Blöcke.'); return }
      e.preventDefault()
      e.stopPropagation()
      setAuswahl({ datei: z.datei, pfad: z.pfad, x: e.clientX, y: e.clientY, auftraege: z.auftraege, manuell: z.manuell })
      // Vorgabe ist «Selbst bearbeiten»: an OpenAI geht nur, was jemand ausdrücklich so wählt.
      setAuftrag(z.manuell ? 'manuell' : z.auftraege.length === 1 ? z.auftraege[0] : '')
      setKommentar('')
      setEigen(null)
    }
    wurzel.setAttribute('data-fk-markieren', '')
    wurzel.addEventListener('mouseover', ueber)
    wurzel.addEventListener('click', klick, true)
    return () => {
      wurzel.removeAttribute('data-fk-markieren')
      wurzel.removeEventListener('mouseover', ueber)
      wurzel.removeEventListener('click', klick, true)
      hover?.removeAttribute('data-fk-hover')
    }
  }, [pagesRef, markieren, zielVon])

  // Uhr für den Wartezustand.
  useEffect(() => {
    if (!sende) return
    const t = setInterval(() => setSekunden(Math.round((Date.now() - sende.start) / 1000)), 1000)
    return () => clearInterval(t)
  }, [sende])

  // Selbst bearbeiten: aktuellen Text (Original oder eigene Fassung) vom Server holen.
  useEffect(() => {
    if (auftrag !== 'manuell' || !auswahl) return
    let aus = false
    setEigen(null)
    fetch(`${api}/manuell?datei=${encodeURIComponent(auswahl.datei)}&pfad=${encodeURIComponent(auswahl.pfad)}`)
      .then(async (res) => {
        if (aus) return
        if (!res.ok) { setFehler(await fehlerAus(res)); setAuswahl(null); return }
        const b = (await res.json()) as { wert?: string; original?: string; stellen?: ManuellStelle[]; max?: number; maxJe?: number; fest?: number; wahl?: { id: string; name: string }[] }
        const block = !!b.stellen
        const stellen = b.stellen ?? [{ teile: [], wert: b.wert ?? '', original: b.original ?? b.wert ?? '' }]
        if (!aus) setEigen({ stellen, entwurf: stellen.map((s) => s.wert), block, max: b.max, maxJe: b.maxJe, fest: b.fest ?? 0, wahl: b.wahl })
      })
      .catch(() => { if (!aus) setFehler('Netzwerkfehler — bitte nochmals versuchen.') })
    return () => { aus = true }
  }, [auftrag, auswahl, api])

  const speichereManuell = async (karte?: string) => {
    if (!auswahl || !eigen || speichert) return
    setSpeichert(true)
    setFehler(null)
    try {
      const res = await fetch(`${api}/manuell`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datei: auswahl.datei, pfad: auswahl.pfad, wert: eigen.block ? eigen.entwurf : eigen.entwurf[0], ...(karte ? { karte } : {}) }),
      })
      if (!res.ok) { setFehler(await fehlerAus(res)); return }
      try { sessionStorage.setItem(SPRUNG_KEY, `${auswahl.datei}:${auswahl.pfad}`) } catch { /* ohne Sprung */ }
      geheZu('ansicht', 'fassung')
    } catch { setFehler('Netzwerkfehler — bitte nochmals versuchen.') } finally { setSpeichert(false) }
  }

  const zumBuendel = () => {
    if (!auswahl || !auftrag || auftrag === 'manuell' || !kommentar.trim()) return
    const heft = heftVon(auswahl.datei)
    if (!heft) return
    const eintrag: KommentarEingabe = { auftrag, datei: auswahl.datei, pfad: auswahl.pfad, kommentar: kommentar.trim().slice(0, KOMMENTAR_MAX) }
    setBuendel((b) => ({ ...b, [heft]: [...(b[heft] ?? []).filter((k) => !(k.pfad === eintrag.pfad && k.auftrag === eintrag.auftrag)), eintrag] }))
    setAuswahl(null)
    setNotiz(`Zu den Änderungswünschen für ${HEFT_LABEL[heft]} hinzugefügt. Abschicken können Sie oben in der Leiste.`)
  }
  const setzeText = (heft: BuendelHeft, teil: Partial<{ text: string; datei: File | null }>) =>
    setTexte((x) => ({ ...x, [heft]: { text: '', datei: null, ...x[heft], ...teil } }))
  const dateiGewaehlt = (heft: BuendelHeft, input: HTMLInputElement) => {
    const f = input.files?.[0] ?? null
    const err = f ? pruefeDatei(f) : null
    if (err) { setFehler(err); input.value = ''; return }
    setFehler(null)
    setzeText(heft, { datei: f })
  }
  const entferne = (heft: BuendelHeft, i: number) => setBuendel((b) => ({ ...b, [heft]: (b[heft] ?? []).filter((_, j) => j !== i) }))

  const zeigeBlock = (datei: string, pfad: string, versuch = 0) => {
    const ziel = `${datei}:${pfad}`
    const felder = alleFelder(pagesRef.current)
    const el = felder.find((x) => x.getAttribute('data-feld') === ziel)
      ?? felder.find((x) => { const f = x.getAttribute('data-feld') ?? ''; return f.startsWith(`${ziel}.`) || ziel.startsWith(`${f}.`) })
    if (el) {
      // Der Block soll unter der klebenden Leiste landen, nicht dahinter.
      const leiste = leisteRef.current
      el.style.scrollMarginTop = markieren && leiste ? `${(parseFloat(getComputedStyle(leiste).top) || 0) + leiste.offsetHeight}px` : ''
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const heft = heftVon(datei)
    if (versuch === 0 && heft) zeige(heft)
    if (versuch < 3) setTimeout(() => zeigeBlock(datei, pfad, versuch + 1), 250)
    else setFehler(`Der Block «${lesbar(datei, pfad)}» ist in dieser Ansicht nicht zu sehen (andere Spur oder nicht gedruckt).`)
  }

  const abschicken = async (heft: BuendelHeft) => {
    const liste = buendel[heft] ?? []
    if (!liste.length || sende) return
    const eigen = liste.some((k) => k.auftrag === 'eigener_text')
    const t = texte[heft]
    if (eigen && !t?.datei && !t?.text.trim()) { setFehler('Für «Eigenen Text verwenden» braucht es eine Datei oder einen eingefügten Text.'); return }
    const fd = new FormData()
    fd.append('heft', heft)
    fd.append('kommentare', JSON.stringify(liste))
    if (eigen && t?.datei) fd.append('datei', t.datei)
    else if (eigen && t?.text.trim()) fd.append('text', t.text)
    const ctrl = new AbortController()
    abbruch.current = ctrl
    setFehler(null)
    setSekunden(0)
    setSende({ heft, start: Date.now() })
    try {
      const res = await fetch(`${api}/buendel`, { method: 'POST', body: fd, signal: ctrl.signal })
      if (!res.ok) { setFehler(await fehlerAus(res)); return }
      const body = (await res.json()) as { buendel?: BuendelSicht[] }
      const erstes = body.buendel?.[0]
      if (!erstes) { setFehler('Die Antwort enthielt keinen Vorschlag. Bitte nochmals versuchen.'); return }
      setBuendel((b) => ({ ...b, [heft]: [] }))
      geheZu('vorschau', erstes.id)
    } catch (e: any) {
      setFehler(e?.name === 'AbortError' ? 'Abgebrochen. Ihre Änderungswünsche sind noch da.' : 'Netzwerkfehler — bitte nochmals versuchen.')
    } finally {
      abbruch.current = null
      setSende(null)
    }
  }

  const speichereEntscheid = async () => {
    if (!vorschauB || !Object.keys(entscheide).length) return
    setFehler(null)
    try {
      const res = await fetch(`${api}/entscheid`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ buendel_id: vorschauB.id, entscheide }),
      })
      if (!res.ok) { setFehler(await fehlerAus(res)); return }
      // Echter Durchgang 14.11.2026: Bei EBA entsteht zum Heft ein zweiter Vorschlag (Dossier).
      // Er lag danach versteckt im Verlauf — darum direkt zum nächsten offenen Vorschlag.
      const naechster = (fork.fassung?.buendel ?? []).find((b) => b.id !== vorschauB.id && b.status === 'vorschlag')
      if (naechster) geheZu('vorschau', naechster.id)
      else geheZu('ansicht', 'fassung')
    } catch { setFehler('Netzwerkfehler — bitte nochmals versuchen.') }
  }

  const loescheFassung = async () => {
    const n = fork.fassung?.buendel.length ?? 0
    const was = n ? ` mit ${n} Änderungswunsch-Runde${n === 1 ? '' : 'n'}` : ''
    if (!window.confirm(`Ihre Fassung dieser Einheit${was} löschen? Das lässt sich nicht rückgängig machen.`)) return
    setFehler(null)
    setNotiz('Fassung wird gelöscht …')
    try {
      const res = await fetch(api, { method: 'DELETE' })
      if (!res.ok) { setNotiz(null); setFehler(await fehlerAus(res)); return }
      try { sessionStorage.setItem(GELOESCHT_KEY, einheitId) } catch { /* ohne Bestätigung */ }
      geheZu('ansicht', 'original')
    } catch { setFehler('Netzwerkfehler — bitte nochmals versuchen.') }
  }

  const v = vorschauB?.vorschlag ?? null
  const anbieten = vorschauB?.status === 'vorschlag' && !!v
  const offeneZahl = v ? v.ersetzungen.filter((e) => !entscheide[`${e.datei}:${e.pfad}`]).length : 0
  const verlauf = [...(fork.fassung?.buendel ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const hatBuendel = HEFTE.some((h) => buendel[h]?.length)
  const kannMarkieren = modus !== 'vorschau'
  const ungespeichert = anbieten ? Object.keys(entscheide).filter((k) => entscheide[k] !== vorschauB?.entscheide?.[k]).length : 0
  const schliesseVorschau = () => {
    if (ungespeichert > 0 && !window.confirm(`${ungespeichert} Entscheid${ungespeichert === 1 ? ' ist' : 'e sind'} noch nicht gespeichert. Vorschau trotzdem schliessen? Der Vorschlag bleibt unter «Frühere Änderungswünsche» erhalten.`)) return
    geheZu('ansicht', (fork.fassung?.ersetzungen.length ?? 0) > 0 ? 'fassung' : 'original')
  }
  const popHeft = auswahl ? heftVon(auswahl.datei) : null
  const popText = popHeft ? texte[popHeft] : undefined
  const popEigenFehlt = auftrag === 'eigener_text' && !popText?.datei && !popText?.text.trim()
  const laenge = eigen ? eigen.fest + eigen.entwurf.reduce((n, t) => n + [...t].length, 0) : 0
  const zuViel = !!eigen && ((eigen.max !== undefined && laenge > eigen.max) || (eigen.maxJe !== undefined && eigen.entwurf.some((t) => [...t].length > eigen.maxJe!)))
  const setzeStelle = (i: number, t: string) => setEigen((e) => e && { ...e, entwurf: e.entwurf.map((x, j) => (j === i ? t : x)) })
  const breit = auftrag === 'manuell' && !!eigen?.block

  return (
    <>
    <section ref={leisteRef} className={`fk-leiste${markieren ? ' fest' : ''}`} aria-label="Meine Fassung" data-modus={modus}
      style={markieren ? { top: `calc(var(--wb-top, 80px) + ${dochead}px)` } : undefined}>
      <style>{FK_CSS + (modus === 'original' ? '' : VERMERK_CSS)}</style>
      <div className="fk-kopf">
        <strong>Meine Fassung</strong>
        <span className="fk-modus">{modus === 'original' ? 'Original' : modus === 'fassung' ? `Ihre Fassung · ${VERMERK}` : 'Vorschau eines Vorschlags'}</span>
        {kannMarkieren && (
          <button type="button" className={`fk-knopf${markieren ? ' an' : ''}`} aria-pressed={markieren}
            onClick={() => { setMarkieren((m) => !m); setAuswahl(null) }}>
            {markieren ? 'Markieren beenden' : 'Markieren'}
          </button>
        )}
        {/* Befund Pietro 14.11.2026: In der Vorschau fehlte «Markieren» kommentarlos — wer nur
            «Übernehmen» klickte, sass fest. Der Weg zurück steht jetzt da, wo der Knopf war. */}
        {!kannMarkieren && (
          <button type="button" className="fk-knopf" title="Vorschau schliessen — nicht gespeicherte Entscheide gehen verloren"
            onClick={schliesseVorschau}>
            Vorschau schliessen
          </button>
        )}
        <a className="fk-link" href="/anleitungen/meine-fassung.pdf" target="_blank" rel="noopener">Anleitung (PDF)</a>
        <button type="button" className="fk-link" onClick={() => setOffen((o) => !o)} aria-expanded={offen}>{offen ? 'einklappen' : 'ausklappen'}</button>
      </div>

      {offen && (
        <div className="fk-inhalt">
          {kannMarkieren && <p className="fk-hinweis">{HINWEIS_START} «Selbst bearbeiten» geht an kein Sprachmodell. Nur bei «mit Modell»: {HINWEIS_OPENAI}</p>}
          {markieren && <p className="fk-klein">Klicken Sie in der Vorschau auf einen gestrichelt umrandeten Block, den Sie anpassen möchten.</p>}
          {notiz && <p className="fk-notiz" role="status">{notiz}</p>}
          {fehler && <p className="fk-fehler" role="alert">{fehler}</p>}

          {modus !== 'original' && fork.warnungen.length > 0 && (
            <ul className="fk-warn">{fork.warnungen.map((w) => <li key={w.code}>{w.text}</li>)}</ul>
          )}
          {!!fork.bericht?.veraltet.length && (
            <p className="fk-warn">Original hat sich geändert: {fork.bericht.veraltet.length} Anpassung(en) werden nicht mehr angewendet ({fork.bericht.veraltet.map((e) => lesbar(e.datei, e.pfad)).join('; ')}).</p>
          )}
          {modus !== 'original' && ueberlauf.length > 0 && (
            <ul className="fk-warn">{ueberlauf.map((n) => <li key={n}>Seite {n} läuft über.</li>)}</ul>
          )}

          {kannMarkieren && hatBuendel && HEFTE.filter((h) => buendel[h]?.length).map((heft) => {
            const liste = buendel[heft] ?? []
            const eigen = liste.some((k) => k.auftrag === 'eigener_text')
            const t = texte[heft] ?? { text: '', datei: null }
            const wartet = sende?.heft === heft
            return (
              <div key={heft} className="fk-buendel">
                <div className="fk-buendel-kopf"><strong>Änderungswünsche {HEFT_LABEL[heft]}</strong> · {liste.length}</div>
                <ul>
                  {liste.map((k, i) => (
                    <li key={`${k.pfad}-${k.auftrag}`}>
                      <button type="button" className="fk-link" onClick={() => zeigeBlock(k.datei, k.pfad)}>{lesbar(k.datei, k.pfad)}</button>
                      {' '}<span className="fk-chip">{AUFTRAEGE[k.auftrag].label}</span>
                      <div className="fk-klein">{k.kommentar}</div>
                      <button type="button" className="fk-link" disabled={!!sende} onClick={() => entferne(heft, i)}>entfernen</button>
                    </li>
                  ))}
                </ul>
                {eigen && (
                  <div className="fk-eigen">
                    <p className="fk-klein"><strong>Ihr eigener Text</strong> · gilt nur für das Heft ohne Medien.{t.datei ? ` Datei: ${t.datei.name}` : ''}</p>
                    <label className="fk-klein">Datei (.docx, .pdf, .txt, höchstens 5 MB){' '}
                      <input type="file" accept=".docx,.pdf,.txt" disabled={!!sende} onChange={(e) => dateiGewaehlt(heft, e.target)} />
                    </label>
                    <textarea rows={4} placeholder="… oder Text hier einfügen (höchstens 20 000 Zeichen werden verwendet)" value={t.text} disabled={!!sende || !!t.datei}
                      onChange={(e) => setzeText(heft, { text: e.target.value })} />
                  </div>
                )}
                {wartet ? (
                  <p className="fk-warten" role="status">Vorschlag wird erstellt … {sekunden} s (meist 1–3 Minuten){' '}
                    <button type="button" className="fk-link" onClick={() => abbruch.current?.abort()}>Abbrechen</button></p>
                ) : (
                  <>
                    <p className="fk-klein">{HINWEIS_UPLOAD}</p>
                    <button type="button" className="fk-knopf haupt" disabled={!!sende} onClick={() => abschicken(heft)}>Änderungswünsche {HEFT_LABEL[heft]} abschicken</button>
                  </>
                )}
              </div>
            )
          })}

          {modus === 'vorschau' && !vorschauB && <p className="fk-fehler">Diesen Vorschlag gibt es nicht mehr.</p>}
          {vorschauB && (
            <div className="fk-vorschau">
              <div className="fk-buendel-kopf"><strong>Vorschlag {HEFT_LABEL[vorschauB.heft]}</strong> · {STATUS_LABEL[vorschauB.status]}</div>
              {vorschauB.status === 'fehler' && <p className="fk-fehler">{vorschauB.meldung ?? 'Der Vorschlag konnte nicht erstellt werden.'}</p>}
              {v?.hinweis && <p className="fk-klein">{v.hinweis}</p>}
              {v?.zahlen_warnungen?.map((w) => (
                <p key={w.zahl} className="fk-warn">Die Zahl {w.zahl} stand bisher {w.vorher}-mal in diesem Heft, nach dem Vorschlag nur noch {w.nachher}-mal. Bitte prüfen Sie, ob die Zahlen zusammenpassen.</p>
              ))}
              {anbieten && !v!.vollstaendig && (
                <p className="fk-warn">Diese Teile fehlen im Vorschlag und bleiben, wie sie sind: {v!.fehlend.map((p) => lesbar(null, p)).join('; ')}. Sie können den Rest übernehmen. Prüfen Sie die fehlenden Teile und passen Sie sie bei Bedarf selbst an.</p>
              )}
              {vorschauB.status === 'unvollstaendig' && (
                <p className="fk-warn">Der Vorschlag ist unvollständig und kann nicht übernommen werden, weil der markierte Teil oder alles Zugehörige fehlt: {v?.fehlend.map((p) => lesbar(null, p)).join('; ') || '–'}. Bitte schicken Sie die Änderungswünsche noch einmal ab, am besten mit kürzerem Kommentar.</p>
              )}
              {v && v.ersetzungen.length > 0 && (
                <ul>
                  {v.ersetzungen.map((e) => {
                    const k = `${e.datei}:${e.pfad}`
                    return (
                      <li key={k} className={entscheide[k] ? `fk-${entscheide[k]}` : ''}>
                        <button type="button" className="fk-link" onClick={() => zeigeBlock(e.datei, e.pfad)}>{lesbar(e.datei, e.pfad)}</button>
                        <div className="fk-klein">{e.begruendung}</div>
                        {anbieten && (
                          <span className="fk-wahl">
                            <button type="button" className={`fk-knopf${entscheide[k] === 'angenommen' ? ' an' : ''}`} onClick={() => setEntscheide((x) => ({ ...x, [k]: 'angenommen' }))}>Übernehmen</button>
                            <button type="button" className={`fk-knopf${entscheide[k] === 'verworfen' ? ' an' : ''}`} onClick={() => setEntscheide((x) => ({ ...x, [k]: 'verworfen' }))}>Verwerfen</button>
                            <span className="fk-zustand">{entscheide[k] === 'angenommen' ? '✓ übernommen' : entscheide[k] === 'verworfen' ? '✗ verworfen' : 'noch offen'}</span>
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
              {v && v.verworfen.length > 0 && (
                <details><summary className="fk-klein">{v.verworfen.length} Teil{v.verworfen.length === 1 ? '' : 'e'} des Vorschlags nicht übernommen</summary>
                  <ul>{v.verworfen.map((x, i) => <li key={i} className="fk-klein" title={x.grund}>{lesbar(x.datei, x.pfad)}: {grundKlartext(x.grund)}</li>)}</ul>
                </details>
              )}
              {anbieten && (
                <p className="fk-hinweis">Übernommen ist erst, was Sie mit «Entscheid speichern» sichern. Danach können Sie weiter markieren.</p>
              )}
              {anbieten && (
                <div className="fk-zeile fk-speichern">
                  <button type="button" className="fk-knopf" onClick={() => setEntscheide(Object.fromEntries(v!.ersetzungen.map((e) => [`${e.datei}:${e.pfad}`, 'angenommen' as Entscheid])))}>Alle übernehmen</button>
                  <button type="button" className="fk-knopf haupt" disabled={!Object.keys(entscheide).length} onClick={speichereEntscheid}>Entscheid speichern</button>
                  {offeneZahl > 0 && <span className="fk-klein">{offeneZahl} noch ohne Entscheid</span>}
                </div>
              )}
            </div>
          )}

          {verlauf.length > 0 && (
            <details className="fk-verlauf"><summary className="fk-klein">Frühere Änderungswünsche ({verlauf.length})</summary>
              <ul>{verlauf.map((b) => (
                <li key={b.id} className="fk-klein">
                  {new Date(b.created_at).toLocaleString('de-CH', { dateStyle: 'short', timeStyle: 'short' })} · {HEFT_LABEL[b.heft]} · {(b.kommentare[0]?.auftrag as string) === 'manuell'
                    ? <>Selbst bearbeitet: {lesbar(b.kommentare[0].datei, b.kommentare[0].pfad)}</>
                    : <>{STATUS_LABEL[b.status]} · {b.kommentare.length} Kommentar{b.kommentare.length === 1 ? '' : 'e'}</>}
                  {(b.status === 'vorschlag' || b.status === 'unvollstaendig') && b.id !== vorschauB?.id && <> · <a href={`?vorschau=${encodeURIComponent(b.id)}`}>Vorschau</a></>}
                </li>
              ))}</ul>
            </details>
          )}

          {fork.fassung && <button type="button" className="fk-link fk-loeschen" onClick={loescheFassung}>Fassung löschen</button>}
        </div>
      )}
    </section>

      {/* Ausserhalb der Leiste: sticky mit z-index würde den Dialog sonst unter die Kopfzeilen sperren. */}
      {auswahl && (
        <div className={`fk-pop${breit ? ' breit' : ''}`} role="dialog" aria-label="Block bearbeiten"
          style={{ left: Math.max(8, Math.min(auswahl.x, window.innerWidth - (breit ? 500 : 340))), top: breit ? 8 : Math.max(8, Math.min(auswahl.y + 12, window.innerHeight - (auftrag === 'eigener_text' ? 560 : auftrag === 'manuell' ? 360 : 400))) }}>
          <div className="fk-buendel-kopf"><strong>{lesbar(auswahl.datei, auswahl.pfad)}</strong></div>
          <label className="fk-klein">Was möchten Sie tun?
            <select value={auftrag} onChange={(e) => { setAuftrag(e.target.value as Wahl); setFehler(null) }}>
              {auswahl.auftraege.length + (auswahl.manuell ? 1 : 0) > 1 && <option value="">Bitte wählen …</option>}
              {auswahl.manuell && <option value="manuell">Selbst bearbeiten (ohne Modell)</option>}
              {auswahl.auftraege.map((a) => <option key={a} value={a}>{AUFTRAEGE[a].label} (mit Modell)</option>)}
            </select>
          </label>
          {auftrag === 'manuell' && <p className="fk-klein">Ändern Sie den Text direkt. Es geht nichts an ein Sprachmodell, und zusammenhängende Stellen (Lösungen, andere Hefte) passen Sie bei Bedarf selbst an.</p>}
          {auftrag && auftrag !== 'manuell' && <p className="fk-klein">{AUFTRAEGE[auftrag].beschreibung}</p>}
          {auftrag === 'manuell' && (
            eigen ? (
              <>
                {eigen.wahl && (
                  <label className="fk-klein"><strong>Andere Methodenkarte wählen</strong>
                    <select value="" disabled={speichert} onChange={(e) => { if (e.target.value) speichereManuell(e.target.value) }}>
                      <option value="">Karte behalten und Texte unten ändern</option>
                      {eigen.wahl.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                    </select>
                  </label>
                )}
                {eigen.stellen.map((s, i) => (
                  <label key={s.teile.join('.')} className="fk-klein">
                    {eigen.block && <strong>{stellenName(s.teile)}</strong>}
                    <textarea className="fk-manuell" rows={eigen.block ? Math.min(6, Math.ceil(s.wert.length / 60) || 1) : 6}
                      value={eigen.entwurf[i]} autoFocus={i === 0} onChange={(e) => setzeStelle(i, e.target.value)} />
                    {eigen.maxJe !== undefined && [...eigen.entwurf[i]].length > eigen.maxJe && <span className="fk-zuviel">{[...eigen.entwurf[i]].length} / {eigen.maxJe} Zeichen</span>}
                  </label>
                ))}
                {fehler && <p className="fk-fehler" role="alert">{fehler}</p>}
                <div className="fk-zeile fk-speichern">
                  {eigen.max !== undefined && <span className={`fk-klein${laenge > eigen.max ? ' fk-zuviel' : ''}`}>{laenge} / {eigen.max} Zeichen</span>}
                  {eigen.stellen.some((s, i) => eigen.entwurf[i] !== s.original) && (
                    <button type="button" className="fk-link" onClick={() => setEigen({ ...eigen, entwurf: eigen.stellen.map((s) => s.original) })}>Original einsetzen</button>
                  )}
                  <button type="button" className="fk-link" onClick={() => setAuswahl(null)}>Abbrechen</button>
                  <button type="button" className="fk-knopf haupt"
                    disabled={speichert || zuViel || eigen.entwurf.some((t) => !t.trim()) || eigen.stellen.every((s, i) => eigen.entwurf[i] === s.wert)}
                    onClick={() => speichereManuell()}>{speichert ? 'Speichert …' : 'Speichern'}</button>
                </div>
              </>
            ) : <p className="fk-klein" role="status">Text wird geladen …</p>
          )}
          {/* UX-Test 15.11.2026: Beim eigenen Text stehen Text und Kommentar im selben Dialog. */}
          {auftrag === 'eigener_text' && popHeft && (
            <div className="fk-eigen">
              <label className="fk-klein"><strong>Ihr Text</strong> (Datei .docx/.pdf/.txt, höchstens 5 MB){' '}
                <input type="file" accept=".docx,.pdf,.txt" onChange={(e) => dateiGewaehlt(popHeft, e.target)} />
              </label>
              <textarea rows={5} placeholder="… oder Ihren Text hier einfügen" value={popText?.text ?? ''} disabled={!!popText?.datei}
                onChange={(e) => setzeText(popHeft, { text: e.target.value })} />
            </div>
          )}
          {auftrag !== 'manuell' && (
            <>
              <label className="fk-klein">{auftrag === 'eigener_text' ? <strong>Was soll mit Ihrem Text passieren?</strong> : <strong>Was soll anders werden?</strong>}
                <textarea rows={4} maxLength={KOMMENTAR_MAX} placeholder={auftrag === 'eigener_text' ? 'z. B. «Situation und Aufgaben auf diesen Zeitungsartikel stützen» (Pflicht)' : 'Ihr Kommentar (Pflicht)'}
                  value={kommentar} onChange={(e) => setKommentar(e.target.value)} autoFocus />
              </label>
              <p className="fk-klein">{HINWEIS_OPENAI}</p>
              <div className="fk-zeile">
                <span className="fk-klein">{kommentar.length} / {KOMMENTAR_MAX}</span>
                <button type="button" className="fk-link" onClick={() => setAuswahl(null)}>Abbrechen</button>
                <button type="button" className="fk-knopf haupt" disabled={!auftrag || !kommentar.trim() || popEigenFehlt} onClick={zumBuendel}>Hinzufügen</button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}

// Nur Bildschirm: die Downloads rendern getrennt und tragen keine dieser Attribute.
const FK_CSS = `
.fk-leiste { margin: 0 16px 8px; border: 1px solid #d1d5db; border-top: 3px solid var(--brand); border-radius: 8px; background: #fff; font: 13px/1.45 system-ui, sans-serif; color: #1f2937; }
.fk-kopf { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 8px 12px; }
.fk-modus { color: #6b7280; flex: 1; }
.fk-inhalt { padding: 0 12px 10px; display: grid; gap: 8px; max-height: 45vh; overflow: auto; }
/* Nur beim Markieren: unter der Dokumentzeile (z 20) kleben, dafür flacher. */
.fk-leiste.fest { position: sticky; z-index: 19; box-shadow: 0 6px 16px rgba(0,0,0,.14); }
.fk-leiste.fest .fk-inhalt { max-height: 25vh; overscroll-behavior: contain; }
@media (max-width: 880px) {
  .fk-leiste.fest .fk-kopf { gap: 4px 10px; padding: 6px 10px; }
  .fk-leiste.fest .fk-inhalt { max-height: 20vh; }
}
.fk-hinweis { margin: 0; padding: 6px 10px; background: var(--brand-tint); border-radius: 6px; color: var(--brand-dark); }
.fk-klein { font-size: 12px; color: #4b5563; }
.fk-fehler { margin: 0; padding: 6px 10px; border: 1px solid #9ca3af; border-left: 4px solid #374151; border-radius: 6px; background: #f3f4f6; }
.fk-warn { margin: 0; padding: 6px 10px 6px 24px; border-left: 4px solid #6b7280; background: #f9fafb; }
p.fk-warn { padding-left: 10px; }
.fk-buendel, .fk-vorschau { border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px 10px; display: grid; gap: 6px; }
.fk-buendel ul, .fk-vorschau ul, .fk-verlauf ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; }
.fk-chip { font-size: 11px; padding: 1px 6px; border-radius: 999px; background: var(--brand-tint); color: var(--brand-dark); }
.fk-knopf { border: 1px solid #d1d5db; background: #fff; border-radius: 6px; padding: 3px 10px; cursor: pointer; font: inherit; }
.fk-knopf.an { border-color: var(--brand); background: var(--brand-tint); color: var(--brand-dark); }
.fk-knopf.haupt { background: var(--brand); border-color: var(--brand); color: #fff; justify-self: start; }
.fk-knopf:disabled { opacity: .5; cursor: not-allowed; }
.fk-link { border: 0; background: none; padding: 0; color: var(--brand-dark); text-decoration: underline; cursor: pointer; font: inherit; text-align: left; }
.fk-loeschen { justify-self: start; color: #374151; }
.fk-wahl, .fk-zeile { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.fk-angenommen > .fk-link { font-weight: 600; }
.fk-verworfen > .fk-link { color: #9ca3af; text-decoration: line-through; }
.fk-eigen { display: grid; gap: 6px; }
.fk-eigen textarea, .fk-pop textarea, .fk-pop select { width: 100%; box-sizing: border-box; border: 1px solid #d1d5db; border-radius: 6px; padding: 6px; font: inherit; }
.fk-warten { margin: 0; color: var(--brand-dark); }
.fk-notiz { margin: 0; padding: 6px 10px; border-left: 4px solid var(--brand); background: var(--brand-tint); border-radius: 6px; color: var(--brand-dark); }
.fk-zustand { font-size: 12px; color: #4b5563; }
.fk-angenommen .fk-zustand { color: var(--brand-dark); font-weight: 600; }
.fk-speichern { position: sticky; bottom: -10px; background: #fff; padding: 8px 0; border-top: 1px solid #e5e7eb; z-index: 1; }
.fk-pop textarea { margin-top: 2px; }
.fk-pop textarea.fk-manuell { width: 100%; box-sizing: border-box; border: 1px solid var(--brand); border-radius: 6px; padding: 6px; font: inherit; resize: vertical; }
.fk-zuviel { color: #b91c1c; font-weight: 600; }
.fk-pop.breit { width: min(480px, calc(100vw - 16px)); }
.fk-pop label { display: grid; gap: 2px; }
/* «Problem melden» schwebt unten rechts und deckte «Entscheid speichern» ab (UX-Test 15.11.2026). */
body:has(.fk-leiste[data-modus="vorschau"]) .qf-fab { right: auto; left: 1.25rem; }
.fk-pop { position: fixed; z-index: 60; width: 320px; background: #fff; border: 1px solid #d1d5db; border-top: 3px solid var(--brand); border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,.18); padding: 10px; display: grid; gap: 6px; max-height: calc(100vh - 16px); overflow: auto; font: 13px/1.45 system-ui, sans-serif; color: #1f2937; }
@media screen {
  [data-fk-markieren] [data-fk-waehlbar] { cursor: pointer; }
  [data-fk-waehlbar] { outline: 1.5px dashed #6b7280; outline-offset: 1px; }
  [data-fk-hl] { outline: 2px solid var(--brand-tint); background-color: var(--brand-tint) !important; }
  [data-fk-mark] { outline: 2px dashed var(--brand); outline-offset: 1px; }
  [data-fk-hover] { outline: 2px solid var(--brand); outline-offset: 1px; }
  [data-fk-sel] { outline: 3px solid var(--brand-dark); outline-offset: 1px; }
}
@media print { .fk-leiste, .fk-pop { display: none !important; } }
`
