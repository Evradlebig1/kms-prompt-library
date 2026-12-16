# KMS PROMPT LIBRARY — V03
Bibliothèque de prompts IA de KMS DIGITAL LEARNING. HTML, CSS, JavaScript, Bootstrap 5, Supabase. Aucune compilation.

## 1. Architecture
| Fichier | Rôle |
|---|---|
| index.html | page unique (routes `#/…`, sans erreur 404) |
| assets/app.js | site public et administration |
| assets/style.css | charte, modes clair/sombre |
| assets/data.js | contenu de secours tant que Supabase n'est pas configuré |
| assets/config.js | URL et clé publique Supabase |
| supabase/schema.sql, seed.sql | base, sécurité, données de départ |
| admin/ | redirection vers l'administration |
| sw.js | cache pour une ouverture rapide |

Base : `items(id, kind, active, data)` contient prompts, catégories, plateformes, ressources, produits, vidéos, réseaux et paramètres. `admins` liste les comptes autorisés.

## 2. Tester sur votre ordinateur
Ouvrez `index.html` (internet requis pour Bootstrap). Le site public fonctionne ; l'administration demande Supabase.

## 3. Configurer Supabase
1. Créez un projet sur supabase.com (offre gratuite).
2. SQL Editor : exécutez `supabase/schema.sql`, puis `supabase/seed.sql` (5 prompts, 10 catégories, 8 plateformes, 5 réseaux).
   Base V02 déjà installée : exécutez uniquement `supabase/update_v03.sql`.
3. Authentication : désactivez les inscriptions publiques, puis Users > Add user (email et mot de passe fort, compte confirmé).
4. Donnez-lui les droits (SQL Editor, avec votre email) :
   `insert into admins select id from auth.users where email='vous@exemple.com';`
5. Project Settings > API : copiez l'URL et la clé **anon public** dans `assets/config.js`. Jamais la clé `service_role`.
6. Authentication > URL Configuration : « Site URL » et « Redirect URLs » = l'adresse de votre site (pour le mot de passe oublié).

## 4. Publier sur GitHub Pages
1. Créez le dépôt public `kms-prompt-library`.
2. Add file > Upload files : envoyez le contenu décompressé, puis Commit.
3. Settings > Pages > Deploy from a branch > main / (root). GitHub redéploie à chaque commit, sans workflow à écrire.
4. Adresse : `https://utilisateur.github.io/kms-prompt-library/` ; administration : `…/admin/`.
5. Remplacez `VOTRE-NOM` dans `sitemap.xml` et `robots.txt`.

## 5. Utiliser l'administration
- **Prompts** : ajouter, modifier, dupliquer, prévisualiser, publier, dépublier, archiver, supprimer. « Recommandé » l'affiche dans les prompts populaires.
- **Catégories, plateformes, ressources** : ajouter, modifier, activer/désactiver, supprimer. Renommer une catégorie ou plateforme ne modifie pas les prompts existants : mettez-les à jour.
- **Mes produits** : titre, type, prix, lien Chariow ou autre, image, texte du bouton.
- **Vidéos YouTube** : collez le lien de la vidéo.
- **Réseaux sociaux** : ajoutez le lien (obligatoire) ; un réseau sans lien reste caché. L'icône suit le nom.
- **Paramètres** : nom, slogan, logo, couleurs, contact, pied de page, blocs de l'accueil.
- **Mon profil** : changer le mot de passe.

## 6. Mettre à jour
Le contenu se gère dans l'admin, sans toucher au code. Pour une nouvelle version, remplacez les fichiers sur GitHub en **conservant votre config.js**.

## Cache
Après une mise à jour des fichiers, rechargez deux fois la page pour voir la nouvelle version. Lors d'une prochaine version, changez `kms-v03` dans `sw.js`. Le contenu public est gardé sur l'appareil et actualisé à chaque visite.

## 7. Sécurité
- Les droits sont vérifiés par la base (RLS), pas seulement par l'interface.
- Les textes affichés sont échappés, les liens limités à http(s), les suppressions confirmées.
- Le compteur de copies est public : il est indicatif et peut être gonflé.

## 8. Liste de contrôle après mise en ligne
- [ ] En navigation privée : un brouillon reste invisible.
- [ ] Copier un prompt sur téléphone.
- [ ] Connexion, ajout, modification, suppression d'un prompt.
- [ ] « Mot de passe oublié » reçu et fonctionnel.
- [ ] Un compte non admin voit « Accès refusé ».

## 9. Limites
- Aperçu WhatsApp/Facebook identique pour toutes les pages (limite des routes `#`), sans image.
- Images par URL (utilisez des fichiers légers).
- Un projet Supabase gratuit inactif peut être mis en pause.
