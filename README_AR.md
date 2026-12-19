# VEXOO — version avec espace Admin privé

## Ce que contient cette version
- Le formulaire public VEXOO d'origine est conservé.
- `/admin/` est une page distincte, non indexée, avec connexion Supabase Auth.
- Autorisation basée sur une liste blanche `admin_users` vérifiée par la base.
- Consultation des demandes, recherche, filtres, fiche détaillée, statuts, suppression confirmée, export CSV/JSON.
- Actualisation automatique via Supabase Realtime.
- RLS : les visiteurs peuvent uniquement envoyer le formulaire. Seuls les comptes ajoutés à `admin_users` peuvent lire, modifier ou supprimer les demandes.

## 1. Configurer Supabase
1. Ouvrez votre projet Supabase existant.
2. Dans **Project Settings → API**, copiez le Project URL et la clé `anon/public`.
3. Créez `config.js` à la racine du site en copiant `config.example.js`, puis remplacez les deux valeurs.
4. Dans **SQL Editor**, exécutez `supabase_setup.sql`. La migration ajoute les colonnes sans supprimer `answers` ni les demandes déjà enregistrées.
5. Dans **Authentication → Users**, créez votre compte personnel avec email et mot de passe.
6. Copiez son UUID puis exécutez dans SQL Editor :
   `insert into public.admin_users(user_id) values ('VOTRE-UUID');`
   Ne donnez jamais cette autorisation à un compte client.

## 2. Fichier de configuration
Le dépôt inclut `config.example.js` comme modèle. Pour déployer, créez `config.js` avec :
```js
const SUPABASE_URL = "https://VOTRE-PROJET.supabase.co";
const SUPABASE_ANON_KEY = "VOTRE_CLE_ANON_PUBLIC";
```
La clé anon/public est destinée au navigateur et protégée par RLS. **Ne placez jamais la clé service_role dans le frontend.** Ajoutez `config.js` à `.gitignore` si vous ne souhaitez pas publier cette configuration.

## 3. Déploiement
Publiez le dossier complet sur Vercel, Netlify ou un hébergement statique. La route sera :
- Site public : `/`
- Administration : `/admin/`

Aucune compilation n'est nécessaire. Assurez-vous que l'hébergeur sert `admin/index.html` sur `/admin/`.

## 4. Limite importante constatée dans le projet fourni
Le ZIP reçu contient un formulaire de demande de création de site (nom, email, téléphone, ville, type de site, budget, besoins, etc.) et une table `orders` avec `answers` JSONB. Il ne contient pas de catalogue VEXOO de vêtements, panier e-commerce, variantes taille/couleur, prix de produits ou formulaire de livraison. J'ai donc conservé les données réelles du formulaire existant et construit l'admin pour ces demandes. Je n'ai pas inventé de commandes e-commerce ni de chiffre d'affaires. Pour gérer les commandes de vêtements VEXOO, il faudra le vrai projet e-commerce et son schéma de données.

## 5. Tests avant production
Après avoir configuré votre vrai projet Supabase :
- Envoyer une demande depuis `/` et vérifier sa présence dans `/admin/`.
- Tester un compte non inscrit dans `admin_users` : connexion refusée.
- Tester changement de statut, suppression, recherche et export.
- Vérifier les règles RLS dans Supabase et le fonctionnement mobile.
Les identifiants Supabase réels ne sont pas inclus dans le ZIP, donc les tests de connexion à votre instance et le déploiement ne peuvent pas être effectués depuis cette session.


## Identifiant de connexion demandé
L'adresse `hmdyalhanay@gmail.com` est préremplie dans la page `/admin/`.
Le mot de passe n'est volontairement pas enregistré dans les fichiers du site :
il doit être défini dans Supabase Authentication. Après création du compte,
ajoutez son UUID à `public.admin_users` comme indiqué ci-dessus.
Pour votre sécurité, choisissez un mot de passe unique et différent de celui
qui a été partagé dans une conversation.
