// (27/11) Coquille PC (lot N1, reprise du prototype) : une fenêtre WebView2 (Windows).
// Pas de code natif de jeu : le moteur tourne dans un Web Worker, comme dans le navigateur.
//
// (04/12, distribution aux joueurs) La fenêtre ouvre le SITE (`https://v2.pokegrind.fr/?coquille=pc`) au lieu d'un
// build embarqué. Le serveur refuse un client dont l'empreinte des règles diffère de la sienne (MEMOIRE.md § 6) : un
// build figé dans l'installeur serait refusé au premier changement du moteur, donc plusieurs fois par jour. Le site,
// lui, est toujours à jour ; son service worker garde le jeu hors ligne après la première ouverture, et la connexion
// par Discord revient dans la même fenêtre. La page distante n'a AUCUN accès aux commandes natives (pas de `remote`
// dans `capabilities/`) : seule la coquille, côté Rust, cherche ses mises à jour.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};
use tauri_plugin_updater::UpdaterExt;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let handle = app.handle().clone();
            if mise_a_jour_configuree(&handle) {
                tauri::async_runtime::spawn(async move {
                    if let Err(e) = chercher_mise_a_jour(handle).await {
                        eprintln!("mise à jour : {e}");
                    }
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("la coquille Tauri n'a pas pu démarrer");
}

/// Une build sans clé publique (PR, build locale) ne cherche pas de mise à jour : elle ne pourrait rien vérifier.
fn mise_a_jour_configuree(app: &AppHandle) -> bool {
    app.config()
        .plugins
        .0
        .get("updater")
        .and_then(|u| u.get("pubkey"))
        .and_then(|p| p.as_str())
        .is_some_and(|p| !p.trim().is_empty())
}

/// Au démarrage : s'il existe une version plus récente, le joueur choisit de l'installer tout de suite ou plus tard.
/// L'installeur (signature vérifiée par le plugin) remplace l'application et la relance.
async fn chercher_mise_a_jour(app: AppHandle) -> tauri_plugin_updater::Result<()> {
    let Some(maj) = app.updater()?.check().await? else {
        return Ok(());
    };
    let texte = format!(
        "La version {} de PokéGrind est disponible (vous avez la {}).\n\nVotre partie est sauvegardée : l'installation prend quelques secondes, puis le jeu se relance.",
        maj.version, maj.current_version
    );
    let app2 = app.clone();
    app.dialog()
        .message(texte)
        .title("Mise à jour de PokéGrind")
        .buttons(MessageDialogButtons::OkCancelCustom("Installer".into(), "Plus tard".into()))
        .show(move |installer| {
            if !installer {
                return;
            }
            tauri::async_runtime::spawn(async move {
                match maj.download_and_install(|_, _| {}, || {}).await {
                    Ok(()) => app2.restart(),
                    Err(e) => eprintln!("installation de la mise à jour : {e}"),
                }
            });
        });
    Ok(())
}
