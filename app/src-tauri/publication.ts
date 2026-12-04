/**
 * (04/12) Publication de la coquille PC, appelée par `.github/workflows/app-tauri.yml` (Node 24 lit le TypeScript).
 *
 *   node src-tauri/publication.ts config <sortie.json>
 *     Écrit la configuration fusionnée au build (`tauri build --config`). Avec la clé PUBLIQUE des mises à jour
 *     (`TAURI_CLE_PUBLIQUE`, variable du dépôt) : artefacts de mise à jour signés. Sans elle : build simple, la coquille
 *     ne cherche pas de mise à jour (voir `main.rs`).
 *
 *   node src-tauri/publication.ts manifeste <dossier nsis> <sortie.json>
 *     Écrit `latest.json` (version, date, signature du `.sig` produit par Tauri, adresse de l'installeur).
 *
 * Aucune clé privée ne passe ici : Tauri lit `TAURI_SIGNING_PRIVATE_KEY` lui-même, depuis les secrets.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { DEPOT_PUBLIC } from '../src/coquillePc.ts'

export interface Manifeste {
  version: string
  notes: string
  pub_date: string
  platforms: { 'windows-x86_64': { signature: string; url: string } }
}

const SEMVER = /^\d+\.\d+\.\d+$/

/** Étiquette de la Release d'une version. */
export function etiquette(version: string): string {
  return `v${version}`
}

/** Nom de l'installeur NSIS que Tauri produit pour une version (`productName` + version). */
export function nomInstalleur(version: string): string {
  return `PokeGrind_${version}_x64-setup.exe`
}

/** Adresse de l'installeur versionné d'une Release (celle que la mise à jour télécharge). */
export function urlInstalleur(version: string, depot: string = DEPOT_PUBLIC): string {
  return `https://github.com/${depot}/releases/download/${etiquette(version)}/${nomInstalleur(version)}`
}

export function manifeste(o: { version: string; signature: string; date: Date; notes?: string; depot?: string }): Manifeste {
  if (!SEMVER.test(o.version)) throw new Error(`version invalide : ${o.version}`)
  const signature = o.signature.trim()
  if (!signature) throw new Error('signature vide : la build a-t-elle reçu TAURI_SIGNING_PRIVATE_KEY ?')
  if (Number.isNaN(o.date.getTime())) throw new Error('date invalide')
  return {
    version: o.version,
    notes: o.notes ?? `PokéGrind PC ${o.version}`,
    pub_date: o.date.toISOString(),
    platforms: { 'windows-x86_64': { signature, url: urlInstalleur(o.version, o.depot) } },
  }
}

/** Configuration fusionnée au build : mise à jour signée seulement si la clé publique est connue. */
export function configBuild(clePublique: string | undefined): Record<string, unknown> {
  const cle = clePublique?.trim()
  if (!cle) return { bundle: { createUpdaterArtifacts: false } }
  return { bundle: { createUpdaterArtifacts: true }, plugins: { updater: { pubkey: cle } } }
}

function versionDeLaConf(): string {
  const conf = JSON.parse(readFileSync(new URL('./tauri.conf.json', import.meta.url), 'utf8')) as { version: string }
  return conf.version
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [commande, a, b] = process.argv.slice(2)
  if (commande === 'config' && a) {
    const conf = configBuild(process.env.TAURI_CLE_PUBLIQUE)
    writeFileSync(a, JSON.stringify(conf, null, 2))
    console.log(conf.plugins ? 'Mise à jour signée : activée.' : 'Mise à jour : désactivée (pas de clé publique).')
  } else if (commande === 'manifeste' && a && b) {
    const version = versionDeLaConf()
    const signature = readFileSync(join(a, `${nomInstalleur(version)}.sig`), 'utf8')
    writeFileSync(b, JSON.stringify(manifeste({ version, signature, date: new Date() }), null, 2))
    console.log(`latest.json écrit pour ${version}.`)
  } else if (commande === 'version') {
    console.log(versionDeLaConf())
  } else {
    console.error('usage : publication.ts config <sortie> | manifeste <dossier nsis> <sortie> | version')
    process.exit(2)
  }
}
