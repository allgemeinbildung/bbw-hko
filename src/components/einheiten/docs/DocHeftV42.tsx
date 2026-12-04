import type { ComponentType, ReactNode } from 'react'
import { A4Page, sitColors } from './chrome'
import type { DocSProps } from './DocS'
import { heftNs, type HeftSeiteProps } from './heft-v42/gemeinsam'
import { Seite1, Seite2, Seite3, Seite4 } from './heft-v42/seiten-1-4'
import { Seite5, Seite6, Seite7, Seite8 } from './heft-v42/seiten-5-8'
import { KLASSEN_12, SEITEN_12 } from './heft-v42/seiten-12'
import { heftDocCode, istEba } from '../../../lib/einheiten/v42-profil'

/**
 * Heft v4.2 (template `heft_8page_v42`) — Leitfaden docs/upgrade-v4.2 §3.
 *
 * Genau acht Seiten in fester Folge, in beiden Modi dieselben: das Heft ist ein
 * gefalteter A3-Bogen, Doppelseite 6–7 legt die Methoden neben die Arbeitsfläche.
 * Hier steht nur die Hülle (Seitenrahmen, Zähler, Namensraum). Was auf eine Seite
 * kommt, entscheidet die Seite selbst — darum nichts Seitenspezifisches in dieser Datei.
 *
 * Eingang ist DocS(): die Weiche dort leitet jedes v4.2-Heft hierher.
 */

/** Feste Seitenfolge, Index + 1 = Seitenzahl. */
const SEITEN: ComponentType<HeftSeiteProps>[] = [Seite1, Seite2, Seite3, Seite4, Seite5, Seite6, Seite7, Seite8]

interface HeftPageCommon {
  sit: DocSProps['sit']
  abteilung?: string
  kompetenzNr?: string
  abgedeckteKompetenzen?: string[]
}

/**
 * Seitenrahmen — Muster DocSPage in DocS.tsx: Komponente auf Modulebene, nie im
 * Render-Body erzeugt, sonst hängt React bei jedem Tastenanschlag das Heft neu ein.
 */
function HeftPage({ common, nr, total, klasse, children }: { common: HeftPageCommon; nr: number; total: number; klasse: string; children: ReactNode }) {
  const { sit } = common
  return (
    <A4Page
      sit={sit.buchstabe}
      abteilung={common.abteilung}
      docCode={heftDocCode(sit)}
      docTitel={sit.titel}
      sitLetter={sit.buchstabe}
      pageNum={nr}
      pageTotal={total}
      kompetenzNr={common.kompetenzNr || sit.nrlp?.nr}
      abgedeckteKompetenzen={common.abgedeckteKompetenzen || sit.nrlp?.nr_primary}
    >
      <div className={`a4-page-body v42-seite ${klasse}`}>{children}</div>
    </A4Page>
  )
}

export function DocHeftV42({ sit, set, abteilung, mode, edits, onEdit, kompetenzNr, abgedeckteKompetenzen }: DocSProps) {
  const common: HeftPageCommon = { sit, abteilung, kompetenzNr, abgedeckteKompetenzen }
  const seite: HeftSeiteProps = { sit, set, mode, edits, onEdit, ns: heftNs(sit) }
  // Heft 12 (`heft_form: "12"`, docs/heft-12/PROJEKT.md §1) — EBA bleibt immer bei acht Seiten.
  const zwoelf = sit.heft_form === '12' && !istEba(sit)
  const seiten = zwoelf ? SEITEN_12 : SEITEN
  const klasse = (i: number) => (zwoelf ? `${KLASSEN_12[i]} v42-h12-s${i + 1}` : `v42-s${i + 1}`)
  return (
    <div className={istEba(sit) ? 'v42-heft v42-eba' : zwoelf ? 'v42-heft v42-h12' : 'v42-heft'} style={sitColors(sit)}>
      {seiten.map((Seite, i) => (
        <HeftPage common={common} nr={i + 1} total={seiten.length} klasse={klasse(i)} key={i}>
          <Seite {...seite} />
        </HeftPage>
      ))}
    </div>
  )
}
