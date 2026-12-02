# Validation de bloclibre Studio 2.1.1

Vérifications réalisées sur la livraison du 19 novembre 2026, avec Chromium automatisé via Playwright, Node 20 et Python 3.13.

Ce document décrit des tests réellement exécutés. Il ne constitue pas une garantie de fonctionnement de tout navigateur ou de tout contenu importé.

## Assemblage et analyse statique

- Reconstruction de `index.html` et de `communaute.html` à partir des sources ; configuration publique optionnelle locale préservée.
- Syntaxe du JavaScript assemblé et de chaque source vérifiée avec `node --check`.
- Recherche des références non définies, doublons de clés / paramètres et branches inaccessibles avec ESLint, sur le bundle assemblé : aucune erreur après déclaration des API navigateur.
- Pas de CDN, police distante, requête d’API ou compte nécessaire au démarrage.

## Parcours utilisateur — 19 scénarios

1. Démarrage Studio, 31 blocs disponibles et absence de dépendance réseau tierce.
2. Édition depuis l’inspecteur et historique des modifications.
3. Navigation, renommage des pages et réécriture des liens internes.
4. Ajout, duplication, suppression et annulation d’une suppression de page.
5. Insertion d’une section complète modifiable.
6. Enregistrement et réinsertion d’un composant indépendant.
7. Thème global et styles avancés d’un bloc.
8. Import / optimisation et insertion d’une image depuis la médiathèque.
9. Copier / coller un bloc via le menu contextuel.
10. Palette de commandes et ajout d’un compte à rebours.
11. Mode focus et ambiance sombre indépendante du site.
12. Création d’un second projet depuis le modèle hackathon et bibliothèque locale.
13. Rechargement et restauration de session IndexedDB.
14. Aperçu interactif multipage et menu mobile.
15. Audit local avant publication.
16. Export HTML autonome et ZIP de site.
17. Réimport d’un projet Studio comme nouveau projet.
18. Migration d’un ancien JSON v1.
19. Interface mobile à 390 px : panneaux accessibles et absence de débordement horizontal.

## Vérifications approfondies — 18 groupes

- **7 points de départ, 14 pages, 42 rendus publics** : chaque page aux largeurs 1 120, 768 et 390 px, sans image de démonstration cassée ni débordement.
- Rejet de schémas invalides, types hérités du prototype, 401 blocs, 26 pages, scripts et URL actives.
- Ajout, rendu et ouverture de l’inspecteur de chacun des **31 types**.
- Persistance de longues données d’images : galerie, couverture, fond, et document local après normalisation / rechargement.
- Interactions publiques : onglets au clavier, FAQ, copie de code, agrandissement d’image, compte à rebours et indication honnête du contact email.
- Nettoyage des SVG : scripts, événements, contenu actif et références externes retirés ; gradients locaux préservés.
- Duplication avec ancres uniques et liens internes réécrits ; limite d’imbrication.
- Changement de page d’accueil, modification des éléments partagés et annulation entre pages.
- Vrais glisser-déposer : bloc imbriqué, section complète, média et déplacement.
- Versions : création de points manuels, restauration, annulation et rétention de huit points maximum.
- Export avec PDF, médias locaux, brouillon exclu, `noindex`, canoniques et sitemap.
- Isolation des projets par chemin de déploiement.
- IndexedDB indisponible : secours localStorage et bibliothèque après rechargement.
- **Régression stockage** : gros projet + IndexedDB indisponible ⇒ alerte visible, jamais de faux succès ; JSON téléchargeable.
- localStorage indisponible : sauvegarde / restauration via IndexedDB seul.
- Tous les stockages indisponibles : travail en mémoire et versions explicitement indisponibles.
- Application autonome ouverte en `file://` avec réseau coupé.
- Respect de la préférence de réduction des animations.

## ZIP réellement extrait et servi — 3 scénarios

- CRC du ZIP, chemins et présence des ressources, dédoublonnage de l’image de test, absence du JSON privé et du brouillon, sitemap / robots / `noindex` vérifiés.
- Site servi sous un sous-chemin : chargement des CSS, du script partagé et des images sans ressource absente ni requête tierce imposée.
- Téléchargement réel du PDF avec son nom personnalisé, navigation mobile entre les pages publiées et formulaire présent.

## Derniers cas limites — 4 scénarios

- Échap depuis le contenu de l’iframe d’aperçu ferme correctement la fenêtre.
- Un lien `page.html#ancre` change de page et défile jusqu’à la cible dans l’aperçu.
- Import local d’un SVG nettoyé, encodage base64 borné et persistance après rechargement.
- JavaScript désactivé sur le site final : les contenus d’onglets sont lisibles, la navigation reste visible et le formulaire ne fait pas de requête HTTP de soumission.

## Nouveautés 2.1 — 17 groupes reproductibles

Tous figurent dans **`tests/community.cjs`**. Les navigations vers GitHub et les destinations de don sont interceptées : aucun compte, issue ou paiement n’est créé par les tests.

1. Détection du dépôt sous `github.io` (dépôt de projet, site utilisateur, URL directe), priorité manuelle, domaines personnalisés, refus d’URL actives / identifiants et encodage des paramètres d’issue.
2. Vrai nom du projet, actualisation immédiate depuis l’en-tête et Thème ; nom et attribution activés par défaut.
3. Suppression indépendante des deux mentions : aucun conteneur résiduel dans le canevas, HTML, fragment, ZIP et après rechargement.
4. Annulation / rétablissement, aller-retour JSON, migration d’un ancien projet Studio 2 sans ces options.
5. Même nom réel sur toutes les pages, distinct du titre SEO, dans l’aperçu, le fragment et le ZIP ; 404 comprise. Aucun fichier de configuration du créateur ni JSON privé ajouté aux exports du site client.
6. Accès depuis le studio, absence de faux envoi sans dépôt, dons inactifs sans URL, copie locale et Échap depuis l’iframe.
7. Configuration HTTPS validée, caractères HTML neutralisés dans le JS téléchargeable, pack communauté limité aux fichiers publics et lien d’attribution vers le créateur.
8. Persistance séparée du projet, URL du client ignorée pour le soutien, issue réellement préremplie avec invitation explicite à relire et publier sur GitHub.
9. Brouillon trop long : copie / issue vide sans faux préremplissage ; activation puis révocation d’une véritable destination HTTPS de don, aucune transaction locale.
10. Accès depuis le rail, le menu, Thème et la palette de commandes.
11. Page publique servie sur un sous-chemin `github.io` simulé : détection, dons inactifs et absence de débordement à 320, 390, 768 et 1 280 px.
12. Fichier public de configuration pris en compte sans recompilation dans le studio et la page publique ; ancien aperçu local invalidé après modification des valeurs publiées.
13. Régression corrigée : suppression de l’accueil, successeur effectivement publié, réécriture vers `index.html` avec ancres et annulation.
14. Migration v1 avec vrai nom, clic sur la signature vers Thème, indépendance des options d’un projet à l’autre et page blanche.
15. Ouverture locale hors ligne et fichier de configuration optionnel absent : studio fonctionnel, aucun lien public fabriqué.
16. Stockage local bloqué : état limité à la session clairement affiché ; page communauté et réglages utilisables à 390 px tactile.
17. JavaScript désactivé : explication visible, aucun faux formulaire ; aucun POST ni erreur JavaScript.

## Crédits Joavant — 5 groupes reproductibles (2.1.1)

Vérifiés avec **`tests/creator.cjs`** :

1. Portfolio indépendant du dépôt d’idées, de l’URL du constructeur et des dons ; aucune URL déduite à tort à partir du portfolio. Ancienne configuration sans portfolio et URL malveillantes correctement traitées.
2. **Créé par Joavant** avec `https://joavant.github.io/portfolio/` dans le studio, À propos et Idées & soutien ; lien dans un nouvel onglet avec `noopener noreferrer`. Aucune requête externe avant le clic ; navigation de test interceptée.
3. Portfolio configurable, retirable et réinitialisable ; validation HTTPS, persistance et téléchargement public sans modifier les autres destinations.
4. Joavant ajouté aux notices, crédit des contributeurs conservé, conditions MIT inchangées ; notes techniques présentes dans les HTML, fragments, ZIP et 404, signatures visibles toujours facultatives et JSON de travail distinct.
5. Page publique responsive à 320, 390, 768 et 1 280 px ; valeurs par défaut utilisables sans fichier de configuration ; nom et lien visibles dans la page de secours sans JavaScript ; aucune erreur JS.

**66 scénarios / groupes principaux** (19 + 18 + 3 + 4 + 17 + 5) ont terminé sans erreur JavaScript. Les suites initiales et les cas limites ont été réexécutés sur la version 2.1.1. Les crédits ont aussi été relus sur captures ordinateur et mobile.

Le dossier `tests/` contient **11 scénarios de fumée + 17 groupes communauté + 5 groupes crédits**, portables et sans fichier personnel. `npm test` assemble, analyse puis lance ces trois suites ; elles ne dépendent pas des autres scripts internes utilisés pendant la réalisation.

## Ce qui n’est pas couvert

- Safari, Firefox, appareils physiques, extensions de navigateur et tous les contextes privés / d’entreprise.
- Audit complet WCAG, sécurité formelle ou certification SEO.
- Livraison d’un email : le composant utilise `mailto`, pas un serveur. Aucune promesse d’envoi n’est affichée.
- Disponibilité de médias / liens distants, installation d’un client email ou publication effective dans un compte GitHub.
- Collaboration simultanée, très gros projets arbitraires ou résistance à une fermeture forcée avant sauvegarde.

L’upload et la publication restent entièrement sous votre contrôle.
