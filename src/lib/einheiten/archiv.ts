// Archivpakete: frühere Fassungen von Einheiten (3er-Sets, 8-Seiten-Hefte) als ZIP im
// privaten Supabase-Bucket `einheiten-archiv`. Die Liste erzeugt
// scripts/archiv-pakete-index.mjs, hochgeladen wird mit scripts/archiv-pakete-hochladen.mjs.
import pakete from '../../data/einheiten-archiv.json'

export const ARCHIV_BUCKET = 'einheiten-archiv'

export interface ArchivPaket {
  datei: string
  ordner: string
  titel: string
  thema_nr: number | null
  kompetenz: string | null
  fassung: string
  stand: string | null
  bytes: number
  nachfolgerin: string | null
}

export const archivPakete = pakete as ArchivPaket[]

export function archivPaket(datei: string): ArchivPaket | undefined {
  return archivPakete.find((p) => p.datei === datei)
}
