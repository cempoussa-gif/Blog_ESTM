# Spec technique — Connexion et création de sujets

Statut : **brouillon — validation utilisateur requise**. Ce document ne vaut pas
approbation du lot et n’autorise pas son implémentation.

## 1. Exigences produit

Références : [PRD](../PRD.md), exigences R04 et R07.

Un membre déjà inscrit se connecte sur le site, retrouve la page demandée, puis
peut publier un sujet texte dans une catégorie existante. Son nom est affiché
comme auteur. Après déconnexion ou expiration de session, il doit se reconnecter
pour écrire. Un refus de publication laisse le texte disponible pour correction.

## 2. Périmètre

**Inclus**

- Connexion d’un membre existant, lecture du profil et gestion de sa session.
- Accès au compte et à la déconnexion depuis la navigation.
- Chargement des catégories existantes et formulaire de création de sujet.
- Création via `POST /api/v1/topics` avec la session Bearer du membre.
- Gestion des états, erreurs et conservation de la saisie lors d’un refus.
- Redirection après succès vers le détail du sujet créé.

**Exclus**

- Inscription (PRD R08), commentaires, médias et gestion des comptes ou de
  l’administration.
- Toute clé API, clé technique ou autre credential pour ces parcours.
- Mise en ligne et activation d’une intégration en production.
- Toute modification hors de ce document pour le présent travail de cadrage.

**Hypothèse métier à confirmer :** « poster » signifie créer un sujet avec titre,
contenu et catégorie. La création de commentaires est exclue de ce lot.

## 3. Décisions techniques proposées — à confirmer

### Architecture et contrat API

- Les routes serveur Next.js seraient placées dans `src/app` et l’intégration
  dans `src/features`. Les composants resteraient serveur par défaut.
- Le formulaire chargerait les catégories réelles depuis
  `GET /api/v1/categories`.
- La connexion appellerait `POST /api/v1/auth/login` avec `{email,password}`.
  Le succès fournit `token_type`, `access_token` et `expires_in`.
- `GET /api/v1/auth/me` fournit le profil du membre. `POST /api/v1/auth/logout`
  termine la session (réponse attendue : 204).
- La création enverrait `{title,body,category_id}` à `POST /api/v1/topics`.
  Le titre doit contenir 4 à 180 caractères, le corps 10 à 20 000 caractères
  et l’identifiant de catégorie être positif. Le succès attendu est 201 avec
  un `TopicRead`; son identifiant sert à naviguer vers `/topics/{id}`.
- Bien que l’endpoint de création accepte également une API key, ce lot
  n’utiliserait que le Bearer de la session membre. Ne jamais joindre une clé
  technique au Bearer.

### Session et sécurité

Les options ci-dessous sont des propositions de conception, à valider avant
implémentation :

- Conserver le Bearer exclusivement côté serveur, dans un cookie `HttpOnly`,
  jamais dans `localStorage` ni accessible au JavaScript client.
- Cookie proposé : `Secure` en production HTTPS, `SameSite=Lax` sauf raison
  documentée d’utiliser une valeur plus stricte, `Path=/` et durée alignée sur
  `expires_in`.
- Vérifier l’`Origin` et appliquer une protection CSRF à toutes les mutations.
- Après connexion, ne rediriger que vers un chemin local sûr; ne pas accepter
  une destination externe fournie par le client.
- À la déconnexion, demander l’invalidation à l’API et effacer le cookie local.
  Un refus 401 lors d’une création bloque celle-ci et conduit à la connexion
  avec un chemin de retour sûr.

### États et comportement du formulaire

Prévoir des états distincts : inactif, validation, chargement, erreur et succès.
Les erreurs doivent être accessibles et associées aux champs concernés. Un
refus 403, 422, 429 ou une indisponibilité conserve titre, contenu et catégorie
pour permettre correction ou nouvelle tentative. Aucun succès fictif ne doit
être présenté. Le verrouillage d’une soumission en cours évite les doubles clics.

**Inconnue à résoudre avant validation finale :** le contrat consulté ne précise
pas de mécanisme d’idempotence. Un verrouillage d’interface évite les soumissions
concurrentes, mais ne garantit pas à lui seul l’absence de doublon si la réponse
est perdue après création côté serveur. La stratégie de reprise dans ce cas
(idempotence API ou réconciliation avant nouvelle tentative) doit être confirmée.

## 4. Critères d’acceptation proposés

Chaque critère reste **non vérifié** tant que le lot n’a pas été approuvé,
implémenté et testé.

1. **Connexion valide** — Quand un membre saisit des identifiants valides,
   l’application appelle l’endpoint de connexion, ouvre la page demandée via un
   chemin de retour sûr et ne rend pas le jeton accessible au JavaScript.
2. **Identifiants invalides** — Le formulaire affiche une erreur accessible et
   reste affiché sans exposer de détails sensibles.
3. **Compte et navigation** — Une session valide permet d’afficher le membre
   courant dans la navigation et de déclencher la déconnexion.
4. **Déconnexion** — Le site demande la déconnexion à l’API, efface sa session
   locale et exige une nouvelle connexion avant toute création.
5. **Catégories** — Le formulaire présente les catégories obtenues depuis l’API,
   sans catégorie fictive.
6. **Publication réussie** — La requête contient titre, corps et identifiant de
   catégorie et utilise uniquement le Bearer membre. Une réponse 201 redirige
   vers le détail du sujet; l’auteur affiché provient de la réponse API.
7. **Refus ou indisponibilité** — Pour 403, 422, 429 ou indisponibilité, la
   saisie est conservée et reste corrigeable/réessayable. Une double soumission
   concurrente est bloquée; le comportement sans doublon après réponse
   incertaine dépend de la stratégie d’idempotence/réconciliation à confirmer.
8. **Session expirée** — Un 401 bloque la création et mène à la connexion avec
   un chemin de retour sûr.
9. **Utilisabilité** — Les formulaires fonctionnent au clavier, rendent le focus
   visible, associent les erreurs aux champs et restent utilisables à 375 px.

## 5. Limites et preuves

**Sources consultées et preuve contractuelle**

- PRD local, exigences R04 et R07 : parcours de connexion, déconnexion,
  création dans une catégorie et conservation du texte après refus.
- [`docs/api-integration.md`](../api-integration.md) : routes d’authentification,
  profil, déconnexion, catégories et sujets; identité Bearer membre et règles
  de conservation des secrets.
- OpenAPI public vivant, version **0.5.0**, consulté le **23 décembre 2026** :
  schémas de requête/réponse, limites de champs et codes indiqués dans cette
  spec. Le contrat local mentionne v0.4.0 : cet écart de version est un point
  documentaire à confirmer ou mettre à jour avant implémentation.

Ces documents et schémas prouvent la forme du contrat publiée, pas le
fonctionnement de l’environnement d’exécution ni une intégration réelle. Une
recette API nécessitera un compte fictif autorisé dans un environnement de test.
Elle est indisponible tant que cet environnement et ce compte ne sont pas
préparés; ne pas demander de mot de passe ou de clé dans le chat. Aucun secret,
aucune donnée réelle et aucun fichier `.env` n’ont été consultés ou utilisés.

**Vérification indépendante :** à effectuer après validation et réalisation du
lot, critère par critère. Preuves prévues : tests Vitest d’intégration avec API
simulée et attributs de cookie; tests Testing Library des états du formulaire;
parcours Playwright connexion → création → détail → déconnexion avec compte
fictif. Ensuite, contrôles du dépôt : `npm run check:agent-config`,
`npm run check:architecture`, lint, typage, tests unitaires, build et E2E.
Aucun test ni contrôle n’est exécuté pour ce brouillon.

## 6. Validation

**Validation utilisateur : en attente.** Aucun approbateur ni date de validation
n’est enregistré. L’hypothèse sur le sens de « poster », les choix de sécurité,
la gestion des reprises ambiguës et l’écart de version API doivent être examinés
avant toute implémentation.
