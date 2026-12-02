# Nom du site, idées et retours — Studio 2.2.0

## 1. Le vrai nom de chaque site, sans signature imposée

Chaque projet affiche par défaut, en bas de ses pages :

**Le nom réel du projet · Créé avec bloclibre**

- Le nom vient du champ en haut du studio ou de **Thème → Identité → Nom du projet**. Le changer actualise la mention sur toutes les pages.
- Il ne vient pas du titre SEO d’une page, ni d’un faux domaine ou d’un texte de démonstration fixe.
- Dans **Thème → Nom & signature**, deux cases permettent de retirer **le nom** et **« Créé avec bloclibre »** séparément.
- Si vous retirez les deux, la ligne disparaît entièrement. Aucun lien visible n’est obligatoire.
- Les choix sont propres à chaque projet : sauvegarde locale, historique, JSON importé/exporté, aperçu, HTML, fragment et ZIP les conservent. La page 404 du ZIP suit aussi ces choix.
- Un clic sur la ligne dans le canevas ouvre les réglages du thème.

Le nom / logo du **bloc Navigation** reste personnalisable indépendamment. Remplacez aussi les noms de démonstration dans vos contenus. La notice technique MIT, non visible dans la page, reste dans le code distribué même quand les deux mentions visibles sont retirées.

Si une URL publique du **constructeur** est disponible, « Créé avec bloclibre » mène à sa page **Idées & retours**. Hors ligne ou sans adresse publique utilisable, c’est un texte simple, pas un faux lien. L’URL de publication du **site client** n’est jamais utilisée comme destination de la page des idées.

### MIT et « Créé par Joavant »

Le studio, sa fenêtre **À propos** et la page **Idées & retours** affichent **« Créé par Joavant »**, avec un lien vers [son portfolio](https://joavant.github.io/portfolio/). Il ne charge pas le portfolio avant que le visiteur ne clique.

Joavant figure également dans les notices de copyright du projet et des composants exportés ; la mention des contributeurs existants est conservée. **Les conditions MIT ne changent pas** : aucune clause d’affichage visible obligatoire n’est ajoutée. Les deux options de signature des sites clients restent indépendantes de ces crédits du constructeur.

## 2. Publier la page Idées & retours

Publiez les fichiers fournis **ensemble, dans le même dossier du constructeur** :

```text
index.html              Le constructeur, déjà assemblé
communaute.html         La page publique « Idées & retours »
bloclibre.config.js     Ses réglages publics
.nojekyll
LICENSE
```

La page sera accessible, par exemple, à `https://pseudo.github.io/constructeur/communaute.html`. Cet exemple doit être remplacé par votre véritable adresse.

Dans le studio, l’icône **ampoule**, le menu du projet, la rubrique Thème et la recherche **Ctrl / Cmd + K** permettent de l’ouvrir. Cet espace est consacré aux idées, aux améliorations et aux signalements de bugs ou d’accessibilité.

Les trois fichiers principaux sont déjà prêts. Aucun `npm install`, compte bloclibre, backend ou compilation n’est nécessaire pour les publier. `index.html` contient aussi la page de présentation pour la fenêtre interne ; si le fichier de configuration optionnel est absent, le studio reste utilisable avec ses valeurs par défaut.

## 3. Configurer vos destinations depuis le studio

1. Ouvrez le **menu à côté du nom du projet → Configurer mon installation**, ou **Idées & retours → Configurer mon installation**.
2. Renseignez, si nécessaire :
   - **Votre nom ou signature** : Joavant par défaut, utilisé dans les crédits du studio et de la page des idées.
   - **Lien vers votre portfolio** : `https://joavant.github.io/portfolio/`, déjà renseigné à la demande du créateur. Ce lien rend son nom cliquable ; vous pouvez le modifier ou le vider sans toucher aux autres destinations.
   - **URL publique du constructeur** : l’adresse de votre studio, **pas** celle d’un site créé avec l’outil.
   - **Dépôt GitHub pour les idées** : le dépôt où vous souhaitez recevoir les demandes.
3. Cliquez **Appliquer** pour vérifier le résultat **dans ce navigateur**.
4. Cliquez **Configuration .js**, puis remplacez **`bloclibre.config.js`** à la racine de votre dépôt par le fichier téléchargé.
5. Publiez les fichiers vous-même sur GitHub Pages et rechargez la page pour vérifier les destinations.

**Appliquer n’écrit pas sur GitHub.** Cela ne change que l’aperçu local. La configuration publiée dans le fichier est celle que les autres visiteurs verront. Un changement de cette configuration invalide un ancien aperçu local enregistré avec d’autres valeurs. **Réinitialiser l’aperçu** remet votre navigateur sur les valeurs du fichier publié.

Le bouton **Télécharger le pack communauté .zip** prépare une petite archive avec la page, la configuration, la licence et un guide. Il n’inclut **aucun projet JSON, média de travail ou historique**. Ce pack complète le constructeur Studio 2.2 ; il ne le remplace pas. Pour mettre à jour une installation antérieure, remplacez également son `index.html` par celui de cette version.

Ces réglages sont **publics**. Ils ne sont pas des réglages administrateur protégés par un compte : les visiteurs ne peuvent modifier que leur propre aperçu local, jamais votre hébergement. N’y placez **aucun mot de passe, token, clé API ou donnée privée**.

## 4. Ou modifier directement le fichier public

Le nom et le portfolio de Joavant sont déjà renseignés. Le dépôt des idées et l’URL du constructeur ne sont pas inventés : ils restent vides tant que leur détection ou leur configuration ne les renseigne pas.

```js
window.BLOCLIBRE_CREATOR = {
  creatorName: "Joavant",
  portfolioUrl: "https://joavant.github.io/portfolio/",
  publicUrl: "",
  githubRepository: "",
};
```

Vous pouvez modifier ce fichier, le publier puis recharger le studio et la page communauté, **sans recompiler**. Les champs d’URL renseignés doivent être des URL HTTPS complètes, sans identifiant ni mot de passe.

- `portfolioUrl` : portfolio personnel du créateur. Il ne sert jamais de dépôt GitHub pour les idées, ou d’adresse du constructeur.
- `publicUrl` : répertoire du constructeur, par exemple `https://pseudo.github.io/constructeur/`.
- `githubRepository` : dépôt GitHub, par exemple `https://github.com/pseudo/constructeur`.

### Détection GitHub Pages

Avec `githubRepository: ""` :

- `https://pseudo.github.io/constructeur/` détecte `https://github.com/pseudo/constructeur`.
- `https://pseudo.github.io/` détecte le dépôt utilisateur `https://github.com/pseudo/pseudo.github.io`.
- Les liens directs vers `index.html` ou `communaute.html` suivent la même règle.
- Sur **un domaine personnalisé**, renseignez explicitement le dépôt GitHub : le nom de domaine ne permet pas de le deviner.

Une valeur manuelle valide a priorité. La détection reste une déduction à partir de l’adresse, **pas une vérification de l’existence du dépôt ni de l’activation d’Issues**. Vérifiez ces deux points. Si votre studio est servi depuis un dossier inhabituel, renseignez manuellement ses destinations.

## 5. Comment les idées sont reçues

La page aide le visiteur à rédiger : type de demande, titre, besoin, amélioration souhaitée et exemple public facultatif.

1. **Voir les demandes** ouvre les GitHub Issues existantes.
2. **Préparer sur GitHub** ouvre une nouvelle issue avec le titre et le texte préremplis.
3. Le visiteur doit **se connecter à GitHub, relire et publier lui-même**. Un compte GitHub est nécessaire pour publier ; il n’est pas nécessaire pour créer un site dans le studio.
4. Vous recevez et suivez la demande dans votre dépôt GitHub, selon vos réglages de notifications.

Activez **Issues** dans les réglages de votre dépôt. Aucun token ni API GitHub n’est utilisé. Ouvrir un brouillon **n’est pas envoyer une idée** : aucun succès d’envoi n’est simulé. La page avertit que le contenu publié sera public et qu’il ne faut pas communiquer de secrets.

Sans dépôt détecté ou configuré, le bouton GitHub est **désactivé** et une explication apparaît. **Copier le brouillon** reste disponible, sans transmettre le texte à un service. Si le brouillon est trop long pour une URL, la page propose de le copier puis d’ouvrir une issue vide. Si les fenêtres sont bloquées, un lien de secours reste visible.

Aucun vote, compteur de demandes ou délai de réalisation fictif n’est affiché. Le suivi et les réactions se font sur les vraies issues.

## 6. Mettre à jour une installation existante

1. Gardez une sauvegarde JSON de chaque projet important, sans la publier.
2. Remplacez les trois fichiers publics **`index.html`**, **`communaute.html`** et **`bloclibre.config.js`** par ceux de cette version.
3. Si votre ancien fichier contenait déjà votre dépôt GitHub ou votre URL publique, recopiez ces valeurs dans les quatre champs de la nouvelle configuration.
4. Publiez les fichiers, puis rechargez le studio et la page des idées. Un rechargement forcé peut être utile si le navigateur conserve l’ancienne page en cache.
5. Vérifiez le lien **Voir les demandes** et préparez un brouillon sans le publier si vous souhaitez seulement tester.

Les projets, médias et sauvegardes locales ne sont pas supprimés par cette mise à jour. Les champs inconnus d’une ancienne configuration ne sont ni utilisés ni réexportés. Le nom du site, les deux options de signature et les crédits Joavant restent indépendants de la page des idées.
