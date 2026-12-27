# Spec technique — Ajout d’un compte tiers par un super administrateur

Statut : **validée — 26 décembre 2026 à 14:30**.

## 1. Exigences produit

Référence : [PRD](../PRD.md), exigence R11.

Seul un membre authentifié avec le rôle `super_admin` peut demander l’ajout
depuis le blog d’un compte tiers de rôle `member` ou `student`. Une création
est annoncée comme réussie uniquement après confirmation de l’API centrale; un
même compte ne doit pas être créé deux fois. Les données et droits des comptes
demeurent sous l’autorité de cette API.

## 2. Périmètre

**Inclus**

- Un parcours côté blog réservé à la session d’un membre `super_admin`.
- Création via `POST /api/v1/admin/users`, avec le Bearer de cette session.
- Retour clair sur succès, refus, conflit et indisponibilité, sans faux succès.
- Protection CSRF des mutations et confidentialité des identifiants.
- Vérification entièrement locale avec API mockée; aucun appel API réel.

**Exclus**

- Import de comptes, activation/désactivation, édition ou autre gestion de
  comptes existants.
- Administration de sujets ou modération, gestion de clés techniques, et
  modification des droits ou données dans le blog.
- Utilisation d’une ApiKey, d’une clé technique ou d’une variable `.env`.

## 3. Décisions techniques

### Contrat API et identité

- L’API centrale expose `POST /api/v1/admin/users`. La requête utilise
  exclusivement `Authorization: Bearer <session super_admin>`; ne jamais
  utiliser une ApiKey ni un secret de déploiement pour représenter le membre.
- Le corps comprend les champs `email`, `display_name`, `role`,
  `password_mode` et `password`. L’interface expose uniquement
  `password_mode: "manual"`; le mot de passe est requis côté front et le
  payload suit le contrat de création. Ne pas ajouter de seuil de longueur ni
  de règle de composition qui ne figure pas dans ce contrat. Les contraintes
  effectivement documentées par l’API restent à appliquer.
- Le contrat de rôle observé énumère `member`, `student` et `super_admin`.
  Décision produit : le `super_admin` peut attribuer uniquement les rôles
  `member` et `student` depuis le blog. Le serveur rejette `super_admin` même
  si une requête forgée tente de le fournir; le masquer ou l’omettre du
  sélecteur ne suffit pas.
- Le transport central exige HTTPS. HTTP est admis uniquement vers
  `localhost`, `127.0.0.1` ou `[::1]` en développement/test hors production;
  tout HTTP distant et tout HTTP en production sont refusés avant `fetch`.
- Le contrat OpenAPI public v0.5.1 définit `POST /api/v1/admin/users` avec une
  réponse `201` `AdminAccountRead`. Les champs requis sont `id` (integer),
  `email` (string ou null), `display_name` (string), `role`, `is_active`
  (boolean) et `created_at` (date-time). Le blog valide tous ces champs et
  n’accepte comme rôle de confirmation que `member` ou `student`.
  La réponse locale ne conserve que `id`, `email`, `display_name`, `role`
  et `created_at`, sans renvoyer le mot de passe, le Bearer ni le corps amont.
- Réponses attendues : `201` création confirmée; `401` session absente/invalide;
  `403` permission insuffisante; `409` compte en conflit; `422` données rejetées;
  `502` ou `503` service central indisponible. Les messages d’erreur affichés
  restent sûrs et n’exposent pas de détails internes.
- Après `201` seulement, afficher la confirmation. Un `409`, une erreur ou une
  absence de réponse ne doit jamais être présentée comme une réussite. Ne pas
  effectuer de nouvelle tentative automatique après résultat incertain. Une
  erreur réseau peut survenir après la création côté central : prévenir que
  le compte peut déjà exister et qu’une nouvelle tentative peut réémettre la
  création; aucune garantie d’idempotence n’est établie. Ne jamais placer le
  mot de passe dans l’URL.
- Le `POST` amont a une limite technique de cinq secondes. Un timeout est un
  résultat incertain, distinct d’une erreur réseau : conserver les champs,
  ne montrer aucun succès, signaler que le compte peut déjà exister et ne
  jamais relancer automatiquement la mutation.

### Frontières, sécurité et expérience

- Vérifier la session et le rôle côté serveur sur chaque mutation; le contrôle
  visuel seul ne constitue pas une autorisation. Garder la session côté serveur
  et ne jamais envoyer son Bearer au navigateur.
- Vérifier l’origine de même site et rejeter les mutations intersites.
- Le mot de passe est transmis uniquement du formulaire au Route Handler, puis
  au service central dans le `POST`. Il n’est jamais écrit en cookie,
  `sessionStorage`, `localStorage`, URL, HTML rendu ou journal. Ne jamais
  journaliser ni rendre le Bearer, une ApiKey ou une réponse contenant des
  secrets. Les données personnelles saisies ne sont pas incluses dans les
  messages d’erreur techniques.
- À la confirmation `201`, effacer le mot de passe du formulaire. Après `422`,
  le conserver pour permettre la correction. En cas d’erreur réseau au
  résultat incertain, ne pas réessayer automatiquement; informer du risque
  qu’un compte ait déjà été créé et qu’un nouvel envoi puisse retenter sa
  création. Ne jamais inclure le secret dans l’URL.
- Patron : aucun patron additionnel proposé. Une mutation serveur directe
  derrière la frontière de session existante est suffisante; une abstraction
  ou une stratégie de modes n’est pas nécessaire pour l’unique mode exposé.

## 4. Critères d’acceptation proposés

Après validation, chaque critère est vérifié par des tests locaux mockés puis
revérifié indépendamment par Bineta.

1. **C01 — Session et permission** : avec une API mockée, une requête sans
   session valide obtient l’état `401`; une session non `super_admin` obtient
   `403`; un `super_admin` peut atteindre le traitement. Aucun contrôle côté
   navigateur seul ne permet de contourner ces refus.
2. **C02 — Bearer et CSRF** : la requête mockée vers le service central utilise
   uniquement le Bearer de la session `super_admin`, jamais une ApiKey; une
   mutation d’origine étrangère est rejetée. Aucun appel réel n’est effectué.
3. **C03 — Corps, mot de passe et rôles** : le payload transmet les champs
   contractuels `email`, `display_name`, `role`, `password_mode: "manual"` et
   `password`; le formulaire requiert le mot de passe et suit les contraintes
   documentées par l’API, sans seuil de longueur ni règle de composition
   inventés. Seuls `member` et `student` sont attribuables. Tout autre rôle,
   notamment `super_admin`, est rejeté côté serveur; le masquer ou l’omettre
   du sélecteur ne suffit pas.
4. **C04 — Création unique confirmée** : le test mocké vérifie qu’une soumission
   en cours ne déclenche pas une seconde requête et qu’une réponse `201` est la
   seule qui affiche un succès. Un conflit `409` reste un état non-success.
   L’unicité effective du compte relève de l’API centrale; le test mocké ne
   prétend pas la prouver. Aucun mécanisme d’idempotence non contractuel n’est
   promis.
5. **C05 — Refus, correction et indisponibilité** : `401`, `403`, `422`, `502`
   et `503` sont distingués en états non-success, sans confirmation fictive ni
   divulgation de détails internes. Après `422`, le mot de passe reste dans le
   formulaire pour correction. Pour une erreur réseau au résultat incertain,
   aucune tentative automatique n’est faite; l’interface avertit que le
   compte peut déjà avoir été créé et qu’un nouvel envoi peut retenter sa
   création.
6. **C06 — Confidentialité et effacement** : le mot de passe va uniquement au
   Route Handler puis au service central dans le `POST`; il n’est écrit ni en
   cookie, `sessionStorage`, `localStorage`, URL, HTML rendu ou journal.
   Après confirmation `201`, il est effacé du formulaire. Les tests locaux
   vérifient aussi l’absence du Bearer et des clés dans les réponses
   navigateur, le rendu, les URL et les journaux. Aucun fichier `.env` n’est
   lu, recherché ou modifié.

## 5. Limites et inconnues

- Le choix `manual` est résolu : l’interface n’expose pas `generated`.
  Appliquer les contraintes de mot de passe effectivement définies par le
  contrat de création; ne pas en inventer si le contrat ne les spécifie pas.
- Les tests mockés peuvent vérifier l’unicité des soumissions côté blog et le
  traitement de `201`/`409`; ils ne prouvent pas l’unicité réelle dans le
  service central.
- La politique d’attribution est limitée aux rôles `member` et `student`
  conformément à la décision produit. Aucune garantie d’idempotence n’est
  inventée. Aucune API réelle ni donnée réelle n’a été utilisée; les preuves
  prévues sont locales et mockées.
- Les implémentations locales utilisent uniquement des données synthétiques,
  des mocks Vitest et des appels réseau simulés. Aucun appel API réel ni
  création de compte réel n’est autorisé par le lot.

## 6. Validation

**Décision utilisateur du 26 décembre 2026 :** le super_admin définit
lui-même le mot de passe du nouveau compte; le mode exposé est `manual`.
**Validation explicite de la spec complète le 26 décembre 2026 à 14:30.**
**Statut : validée — implémentation autorisée dans le périmètre R11.**

## 7. Vérification indépendante

À effectuer par Bineta après validation et réalisation du lot, critère par
critère, avec preuves locales mockées. Tout résultat non testé sera signalé
« non vérifié ». Une suite mockée prouvera le comportement du front et de sa
frontière serveur, pas le fonctionnement réel du service central.

## 8. Réalisation exacte

- Navigation : `src/components/organisms/site-navigation/site-navigation.tsx`
  ajoute « Créer un compte tiers » uniquement si `member.role === "super_admin"`.
- Page serveur : `src/app/account/create/page.tsx` vérifie `/me`, redirige une
  session absente et appelle `forbidden()` pour tout membre non super_admin.
- Formulaire : `src/components/organisms/admin-account-form/` conserve les
  données saisies en erreur et efface seulement le mot de passe après `201`.
- Route : `src/app/api/admin/users/route.ts` vérifie l’origine, le cookie, `/me`,
  le rôle et le payload avant tout appel central.
- Transport : `src/features/auth/admin-account-repository.ts` envoie uniquement
  le corps contractuel (`email`, `display_name`, `role`, `password_mode`,
  `password`) en `POST` avec le Bearer, `cache: "no-store"`, sans clé.
  HTTPS est requis sauf HTTP loopback hors production. Le délai technique est
  de cinq secondes et ne déclenche aucun retry.
- Réponse locale : seul un statut central `201` dont le JSON valide
  `AdminAccountRead` produit une confirmation minimale avec `id`, `email`,
  `display_name`, `role` et `created_at`. Une réponse malformée n’est pas un
  succès; les mots de passe, jetons et détails amont ne sont jamais retournés.
- Confidentiel : aucune donnée personnelle réelle ni règle de longueur ou de
  composition inventée n’est ajoutée; seul le caractère requis est appliqué.
