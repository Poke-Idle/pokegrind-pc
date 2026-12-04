# PokéGrind pour Windows

Téléchargements de la version PC de PokéGrind, un fan-game Pokémon gratuit et sans publicité :
**[télécharger la dernière version](https://github.com/Poke-Idle/pokegrind-pc/releases/latest/download/PokeGrind-setup.exe)**.

Au premier lancement, Windows peut afficher « Windows a protégé votre ordinateur » : l'application n'a pas de
certificat payant. Cliquer sur « Informations complémentaires », puis sur « Exécuter quand même ». Les versions
installées se mettent ensuite à jour seules.

## Ce dépôt

Il ne sert qu'à construire et publier la coquille PC (une fenêtre qui ouvre le jeu, https://v2.pokegrind.fr).
Le dossier `app/` est **recopié automatiquement** depuis le dépôt du jeu : ne pas le modifier ici, les changements
seraient écrasés. Le workflow `.github/workflows/coquille.yml` construit la coquille sous Windows et publie chaque
nouvelle version en Release.
