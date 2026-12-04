/**
 * (04/12) La coquille PC (Tauri, `app/src-tauri/`) distribuée aux joueurs.
 *
 * Le dépôt du jeu est privé (et la forge exige une connexion) : ses Releases ne se téléchargent pas sans compte. Les
 * installeurs et le manifeste de mise à jour sont donc publiés dans un dépôt PUBLIC qui ne contient que des Releases,
 * alimenté par `.github/workflows/app-tauri.yml`. Procédure (clé de signature des mises à jour, jeton) :
 * `docs/coquille-pc.md`.
 */

/** Dépôt public des Releases de la coquille PC. */
export const DEPOT_PUBLIC = 'Poke-Idle/pokegrind-pc'

/** Nom stable de l'installeur, joint à chaque Release : le lien « dernière version » ne change jamais. */
export const INSTALLEUR_STABLE = 'PokeGrind-setup.exe'

/** Le site que la coquille ouvre ; `?coquille=pc` lui dit qu'il tourne dans la coquille. */
export const ADRESSE_DU_JEU = 'https://v2.pokegrind.fr/?coquille=pc'

/** Lien direct vers l'installeur de la dernière version publiée. */
export function urlDerniereVersion(depot: string = DEPOT_PUBLIC): string {
  return `https://github.com/${depot}/releases/latest/download/${INSTALLEUR_STABLE}`
}

/** Manifeste lu par le plugin de mise à jour de Tauri (`plugins.updater.endpoints` de `tauri.conf.json`). */
export function urlManifeste(depot: string = DEPOT_PUBLIC): string {
  return `https://github.com/${depot}/releases/latest/download/latest.json`
}

const CLE_COQUILLE = 'pg-coquille-pc'

/**
 * Vrai si la page tourne dans la coquille PC. Le paramètre `?coquille=pc` n'est là qu'à l'ouverture : un retour de
 * Discord (`#/discord?code=…`) le perd, d'où la mémoire de session (propre à la fenêtre).
 */
export function dansLaCoquillePc(adresse: string = typeof location === 'undefined' ? '' : location.search): boolean {
  let memo = false
  try {
    if (new URLSearchParams(adresse).get('coquille') === 'pc') sessionStorage.setItem(CLE_COQUILLE, '1')
    memo = sessionStorage.getItem(CLE_COQUILLE) === '1'
  } catch {
    memo = new URLSearchParams(adresse).get('coquille') === 'pc'
  }
  return memo
}
