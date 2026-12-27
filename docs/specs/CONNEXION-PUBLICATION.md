# Spec technique — Connexion et publication d’un sujet

Statut : **validée**. Validation : approbation explicite de l’utilisateur dans
la conversation, le 23 décembre 2026. Cette validation couvre uniquement le
périmètre décrit ci-dessous.

## 1. Exigences produit

Références : [PRD](../PRD.md), exigences R04 et R07.

Un membre possédant déjà un compte se connecte au blog officiel, consulte son
profil, peut se déconnecter et crée un sujet texte dans une catégorie existante.
Après une réponse API 201, le sujet retourné est immédiatement présenté et
accessible sur le détail et la liste publique. L’auteur est déterminé par la
session membre côté serveur. Les refus et indisponibilités n’effacent pas la
saisie et ne sont jamais présentés comme une publication réussie.

## 2. Périmètre

**Inclus**

- Connexion d’un compte existant par email et mot de passe via
  `POST /api/v1/auth/login`; lecture de la session via `GET /api/v1/auth/me`;
  invalidation via `POST /api/v1/auth/logout`.
- Cookie de session HttpOnly, SameSite=Lax, Secure en production ou sur HTTPS,
  avec une durée issue de `expires_in`; Bearer membre uniquement pour les appels
  API privés.
- Navigation adaptée à la session : connexion, compte, déconnexion.
- Création de sujets via `POST /api/v1/topics` avec exactement
  `{title, body, category_id}` et catégories existantes obtenues de l’API.
- Publication immédiate du sujet reçu en 201, accès à son détail et à la liste.
- Gestion accessible des erreurs et des états en cours, succès, refus et
  indisponibilité; protection same-origin/CSRF des mutations.
- Tests synthétiques et simulés seulement; aucune vraie connexion, écriture API
  ni publication.

**Exclus**

- Inscription, commentaires, médias, fonctionnalités admin/modération,
  déploiement et toute modification de clé technique ou de configuration secrète.
- Toute utilisation de `ESTM_BLOG_API_KEY`; cette clé n’est pas une session de
  membre. Le fichier `.env` ne doit pas être ouvert, lu, affiché, transmis,
  testé ou modifié.
- Les comptes réels et appels authentifiés vers l’API réelle.

## 3. Décisions techniques

### Architecture et contrats

- Conserver les pages App Router serveur par défaut. Les appels à
  l’authentification, au profil et aux écritures passent par des Route Handlers
  Next.js côté serveur; le jeton ne franchit jamais cette frontière.
- Isoler transport, validation des réponses et erreurs API dans la couche
  `src/features`; garder les règles de saisie dans le domaine et les composants
  d’interface dans leurs responsabilités actuelles. Aucun patron logiciel
  additionnel n’est requis.
- Le login envoie `{email,password}` à `POST /api/v1/auth/login` et valide
  `TokenRead {access_token, expires_in, token_type}`. Le type de jeton est
  contrôlé avant usage; `access_token` reste exclusivement côté serveur.
- `GET /api/v1/auth/me` lit l’identité du membre avec
  `Authorization: Bearer <access_token>`. Une session invalide ou expirée est
  effacée et renvoie vers `/login`.
- Le logout demande `POST /api/v1/auth/logout` avec une échéance de 5 secondes,
  puis efface le cookie même si l’API est indisponible; le site ne conserve pas
  de session locale après l’action. Un 401 distant signifie que la session
  distante est déjà invalidée. Tout autre échec distant renvoie un statut non
  succès explicite avec `localSessionCleared: true`, sans token; l’interface
  signale l’échec puis permet de terminer la navigation de déconnexion locale.
- `GET /api/v1/categories` alimente la sélection. La création transmet
  exclusivement les champs `{title,body,category_id}` via Bearer membre; aucun
  auteur fourni par le navigateur, aucune clé technique.
- Une réponse 201 est validée et son `TopicRead` devient la source immédiate du
  détail affiché; le dépôt de sujets est ensuite relu sans cache partagé pour
  que la liste et les liens publics reflètent la publication.
- Les valeurs acceptées sont titre 4–180 caractères, corps 10–20 000 caractères
  et catégorie existante. Les validations serveur demeurent l’autorité.

### Session et sécurité

- Cookie de session `HttpOnly`, `SameSite=Lax`, `Path=/`, durée `Max-Age`
  dérivée de `expires_in`; `Secure` si production ou requête HTTPS.
- Le token n’est jamais accessible au JS, localStorage, URL, HTML rendu ou logs.
  Les réponses privées sont `no-store`.
- Vérifier l’origine de même site sur toutes les mutations locales (connexion,
  publication, déconnexion); rejeter une origine absente ou non correspondante.
- Un Server Component ne modifie pas les cookies. Si `/me` renvoie 401 durant
  son rendu, la page redirige vers le Route Handler interne
  `/api/auth/session-expired`; ce handler expire le cookie sur sa réponse, puis
  renvoie vers `/login` avec un `next` limité à un chemin local sûr. La route de
  purge ne retourne jamais directement vers une URL fournie par le navigateur;
  un retour désignant `/login` est réduit à `/` pour empêcher une boucle.
- Redirections post-login limitées à un chemin local sûr. La publication sans
  session et toute réponse API 401 renvoient à la connexion avec un retour sûr.
- La soumission est verrouillée durant la requête afin d’empêcher doubles clics
  et soumissions concurrentes. Le contrat ne documente pas de clé d’idempotence :
  en cas de réponse réseau incertaine après traitement distant, le client ne peut
  garantir l’absence d’un doublon si la personne retente; aucune promesse
  d’idempotence API n’est ajoutée.

### États et expérience

| État | Déclencheur | Vue et action | Focus / reprise |
|---|---|---|---|
| Déconnecté | Aucun cookie valide | Connexion accessible | Erreur d’identifiants liée au formulaire; réessayer |
| Session chargée | `/me` répond 200 | Compte et déconnexion; accès à la création | Navigation clavier native |
| Chargement | Envoi login/publication/logout | Texte d’attente; action concernée verrouillée | Pas de double soumission |
| Validation/refus | 401, 403 ou 422 | Message explicite, champs conservés | Erreur textuelle associée; corriger/réessayer |
| Limitation | 429 | Message adapté; saisie conservée, aucun faux succès | Nouvelle tentative possible |
| Panne réseau de publication | `fetch` rejeté avant toute réponse HTTP | « Impossible de joindre le service de publication »; aucun détail technique | Saisie conservée; nouvelle tentative possible |
| Erreur 5xx de publication | Réponse HTTP 5xx reçue de l’API | « Le service de publication a répondu avec une erreur »; statut HTTP amont conservé, aucun détail technique | Saisie conservée; nouvelle tentative possible |
| Logout distant indisponible | Erreur ou échéance de 5 s; sauf 401 | Cookie local expiré; statut non-success explicite et mention d’échec distant | Action « Terminer la déconnexion » puis navigation locale |
| Succès publication | API renvoie 201 et sujet valide | Afficher le sujet reçu, ouvrir son détail et le retrouver dans la liste | Titre de page/résultat perceptible, navigation utilisable |
| Session expirée | `/me` renvoie 401 pendant le rendu serveur | Route Handler expire le cookie avant la redirection vers `/login` | Après connexion, retour sûr vers le parcours demandé; aucun cycle de redirection |

Les contrôles natifs HTML sont privilégiés. Toute erreur de champ nomme le
champ concerné et est reliée par `aria-describedby`; les messages généraux sont
annoncés sans retirer la saisie.

## 4. Critères d’acceptation

1. **C01 — Connexion et confidentialité** : déconnecté, `/login` permet la
   saisie email/mot de passe; identifiants invalides produisent une erreur
   explicite. Succès traite le `TokenRead`, pose un cookie HttpOnly avec
   échéance attendue, et n’expose pas le token au navigateur.
2. **C02 — Compte et déconnexion** : avec une session membre valide, le compte
   reflète `GET /me`, la navigation présente compte/déconnexion; logout appelle
   l’API avec une échéance de 5 secondes et efface le cookie même en cas
   d’erreur amont. Un 204 ou un 401 distant est traité comme accompli; un autre
   échec renvoie un état non-success explicite, indique que la session locale
   est effacée sans exposer le token, et l’interface permet de terminer la
   déconnexion locale en signalant l’échec distant.
3. **C03 — Session expirée** : un 401 de `/me` lors du rendu serveur emprunte
   un Route Handler compatible avec App Router qui expire le cookie avant
   d’envoyer vers `/login` et préserve le retour local sûr. La route de purge
   refuse les retours externes; le login ne boucle pas avec une session expirée.
4. **C04 — Formulaire et catégories** : un membre peut ouvrir le formulaire,
   sélectionner une catégorie réellement obtenue de l’API et saisir des valeurs
   conformes aux limites. Aucun choix fictif n’est proposé si l’API échoue.
5. **C05 — Publication immédiate** : le POST porte uniquement
   `{title,body,category_id}` et le Bearer de membre. L’auteur est assigné par
   l’API. Après 201, le sujet reçu est visible sur la page de détail et dans la
   liste publique sans attendre une visite ultérieure.
6. **C06 — Erreurs et saisie** : 403, 422, 429, les réponses HTTP 5xx et les
   pannes réseau sont distingués en messages compréhensibles; en particulier,
   une panne `fetch` rejetée n’est pas assimilée à une réponse HTTP 503 reçue.
   Le statut HTTP 5xx amont est conservé. Les champs restent remplis et aucun
   succès fictif n’apparaît. Un 401 conduit à la connexion. Les envois
   concurrents sont bloqués pendant le traitement.
7. **C07 — Sécurité** : les mutations refusent une origine étrangère; aucun
   token ou clé technique ne figure dans les réponses navigateur, le rendu,
   localStorage, URL ou logs; aucune requête API n’utilise
   `ESTM_BLOG_API_KEY`. L’état de purge et les erreurs de logout ne divulguent
   pas le token.
8. **C08 — Accessibilité et largeur** : formulaires utilisables au clavier,
   labels et erreurs reliés aux champs, focus visible, mise en page utilisable à
   375 px (et sans perte de contenu à 320 px).
9. **C09 — Contrôles** : tests unitaires/intégration sur API mockée couvrent
   session, cookies, CSRF, erreurs, conservation de saisie, double soumission et
   publication 201; contrôles architecture, lint, typecheck, suite, build et
   E2E sont exécutés selon disponibilité, sans trafic d’écriture réel.

## 5. Limites et inconnues

- Le comportement réel de l’API n’est pas vérifié dans ce lot; toutes les
  réponses de test sont synthétiques. Un compte fictif de recette n’est pas
  fourni.
- La visibilité immédiate en liste repose sur la lecture fraîche de l’API après
  la réponse 201; les réponses de lecture sont sans cache partagé. La version
  0.5.1 citée par le brief ne spécifie pas de mécanisme de cohérence distinct.
- Sans idempotence contractuelle, une interruption réseau après création côté
  serveur laisse l’issue incertaine; le verrouillage couvre les doubles
  soumissions pendant une requête, pas les tentatives ultérieures.
- E2E dépend de la disponibilité de Chromium/Playwright et utilise uniquement
  des routes simulées. Aucun déploiement ni contrôle Bineta n’est effectué ici.

## 6. Validation

Utilisateur — 23 décembre 2026. Approbation explicite du périmètre et de la
visibilité immédiatement après réponse 201, dans la conversation. Cette
validation prévaut pour ce lot sur le brouillon
[`CONNEXION-CREATION-SUJETS.md`](CONNEXION-CREATION-SUJETS.md), qui proposait
une redirection seule après création; ce document préexistant est laissé intact.

Correctif de boucle 1 — 23 décembre 2026. L’utilisateur a borné cette
correction aux défauts reproductibles du nettoyage de session RSC et au timeout
du logout distant, sans changement du périmètre produit ni des critères
initiaux. Statut du lot conservé : **validée**.

Correctif de boucle 2 — 23 décembre 2026. Distinction contractuelle ajoutée
entre une panne réseau sans réponse HTTP et une réponse HTTP 5xx de l’API; le
statut amont est conservé. Aucun délai d’attente n’est configuré pour la
publication.

## 7. Vérification indépendante

À compléter par Bineta après l’implémentation. Consigner, critère par critère,
la preuve observée ou « non vérifié ». Un test local vert ne prouve ni le
fonctionnement du service central ni sa cohérence de lecture réelle.
