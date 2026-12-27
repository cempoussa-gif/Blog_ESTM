---

# Spec technique — Commenter un sujet

Statut : **validée**. Validation : approbation explicite de l’utilisateur,
le 23 décembre 2026 à 09:31. Cette validation couvre uniquement le périmètre
décrit ci-dessous.

Références : [PRD](../PRD.md), exigences R01, R04, R05, R07 et R10 ;
[SOCLE](SOCLE.md) ; [intégration API](../api-integration.md) ;
[Connexion et publication](CONNEXION-PUBLICATION.md).

## 1. Exigences produit

Un membre connecté ajoute un commentaire simple directement sur la page du
sujet. Aucun niveau de réponse imbriqué n’est présenté ou accepté.

Le visiteur non connecté voit un accès vers la connexion avec un retour limité
au sujet courant. Après une réponse API 201 valide, le nouveau commentaire est
immédiatement ajouté à la discussion avec l’auteur et l’horodatage reçus de
l’API. Toute erreur conserve la saisie et ne confirme aucun succès.

## 2. Périmètre

**Inclus**

- Route locale `POST /api/topics/[topicId]/comments`.
- Formulaire de commentaire sur le détail du sujet pour une session membre
  valide.
- `POST /api/v1/topics/{topic_id}/comments` avec Bearer du membre et payload
  exact `{body}`.
- Contrat serveur : garde same-origin/CSRF, cookie de session HttpOnly,
  validation locale de 1 à 5000 caractères, retour sans cache.
- États accessible vide, chargement, erreur, succès, refus et indisponibilité.
- Tests synthétiques Vitest/Testing Library, contrôles route/transport,
  architecture, lint, typecheck, suite, build et E2E seulement si disponible.

**Exclus**

- Réponses imbriquées, édition/suppression, modération/admin, inscription,
  médias, écriture de sujets, publication réelle et déploiement.
- Toute utilisation de `ESTM_BLOG_API_KEY`, des valeurs `NEXT_PUBLIC_*` pour
  des secrets, des comptes réels ou des appels externes authentifiés.
- Lecture/modification/test du fichier `.env`.

## 3. Décisions techniques

### Solution directe

- Conserver les Server Components par défaut. Le détail charge le sujet, les
  commentaires publics et la session, puis fournit les données au formulaire.
- Ajouter un composant client unique pour le formulaire et la mise à jour locale
  de la discussion. Aucun effet/service/cache partagé n’est requis pour la
  soumission; un effet local ne synchronise que la restauration du brouillon de
  session après 401.
- Ajouter un repository serveur `createComment` pour isoler le transport API et
  valider strictement `CommentRead`. Aucun autre accès réseau n’est placé dans
  le composant client.
- Ajouter un Route Handler local qui vérifie l’origine, lit uniquement le cookie
  de session, valide `{body}`, transmet seulement ce champ au service central
  avec le Bearer membre et ne joint jamais une clé technique.

Alternative utile écartée : utiliser directement `fetch` depuis le navigateur
vers le service central. Écartée pour préserver le Bearer et la session hors du
bundle client.

Aucun nouveau patron logiciel n’est requis. Le résultat local est ajouté à
l’état du composant après validation du 201 ; il n’est pas optimiste et ne
modifie aucun cache Next partagé.

### Contrat CommentRead

Le client local accepte seulement une réponse 201 dont le JSON peut être mappé
dans `Comment` : identifiant entier positif, `body` string, `created_at`
string, `author` facultativement nul mais si présent conforme à
`PublicUser`. Une réponse invalide est un échec sans commentaire ajouté.

### Sécurité

- Same-origin obligatoire avec l’en-tête `Origin` comme les autres mutations.
- Le Bearer vient uniquement du cookie `estm_member_session`.
- Aucun auteur, `parent_id`, clé API, identifiant de membre ou secret dans le
  payload navigateur/local.
- Toute réponse privée utilise `Cache-Control: no-store`.
- 401 efface le cookie côté serveur et renvoie au login avec un `next` sûr vers
  le sujet courant.
- À la réception du 401 de soumission, le navigateur conserve uniquement le
  texte du commentaire en `sessionStorage`, sous une clé liée au `topicId`.
  Le retour sur ce même sujet restaure le texte une seule fois puis supprime
  l’entrée; un 201 la supprime également. Les autres erreurs gardent le texte
  dans le champ sans écrire dans le stockage. Le texte n’est jamais ajouté à
  l’URL et aucun token/session n’est stocké côté navigateur.
- Limite de `sessionStorage` : stockage propre à l’onglet, accessible aux
  scripts du même site et non durable (notamment effacé à la fermeture de
  l’onglet). Si le stockage est indisponible, la redirection login continue
  mais le brouillon peut être perdu; un brouillon non restauré reste limité à
  la session de cet onglet.
- 403, 404, 422, 429, 5xx, panne réseau et réponse 201 invalide ont des
  branches distinctes.

### États

| État | Déclencheur | Vue/action | Focus/reprise |
|---|---|---|---|
| Déconnecté | aucune session membre | lien vers la connexion avec retour au sujet | navigation clavier native |
| Validation | corps vide ou hors 1–5000 caractères | erreur liée au champ | saisie conservée, correction |
| Chargement | POST local accepté | message et bouton désactivé | aucun double envoi |
| 201 valide | commentaire mapé avec auteur/date | ajout immédiat dans la discussion | annnonce de succès, saisie remise à vide |
| Expiration de session | réponse 401 de soumission | texte seul sauvegardé puis login avec retour local sûr au sujet; au retour, restauration et suppression à usage unique | aucune valeur de session/token stockée |
| Refus | 403/404/422/429 | message textuel approprié | saisie conservée dans le champ |
| Panne | réseau sans réponse HTTP | message réseau distinct | saisie conservée |
| Erreur amont | réponse HTTP 5xx | message indisponibilité distinct | saisie conservée |
| Réponse invalide | 201 incomplet ou mal typé | refus du succès, message explicite | saisie conservée |

## 4. Critères d’acceptation

1. **C01 — Déconnecté** : aucun formulaire soumis pour le visiteur ; un lien
   vers `/login?next=<retour sûr>` permet le retour au sujet.
2. **C02 — Membre et payload** : le formulaire est accessible à une session
   valide, valide 1–5000 caractères et envoie exactement `{body}`. Le bearer
   est celui du cookie membre, pas une clé API.
3. **C03 — Succès immédiat** : seul un 201 valide ajoute le `CommentRead` reçu,
   avec texte, auteur API et date API. Aucun état partagé ou cache n’est modifié.
4. **C04 — Erreurs** : 401 conduit au login avec un `next` sûr vers le sujet,
   préserve le texte seul dans `sessionStorage` sous une clé liée au sujet,
   puis le restaure une seule fois et supprime l’entrée au retour. 403, 404,
   422, 429, 5xx et panne réseau conservent la saisie dans le champ sans faux
   succès. Le stockage de session est limité à l’onglet; si indisponible, le
   retour login continue mais le brouillon peut être perdu.
5. **C05 — Sécurité** : origin étrangère ou absente refusée ; aucun token/API
   key ne figure en réponse/UI/log/URL ni dans le stockage navigateur; aucune
   donnée autre que le texte du brouillon n’est écrite en `sessionStorage`.
6. **C06 — Exclusions** : aucun nested reply, edition/suppression,
   modération/admin, signup/média ni payload extra.
7. **C07 — Accessibilité** : étiquette, descriptions, erreurs liées, focus
   visible, états chargement/succès et largeur 375 px puis 320 px minimum.
8. **C08 — Tests** : Vitest/Testing Library couvrent 201, erreurs, saisie,
   concurrence, CSRF, session, réponse invalide et absence de clé. Build/E2E
   sont exécutés selon disponibilité sans trafic réel.

## 5. Limites et inconnues

- Le comportement réel du service central v0.5.1 n’est pas vérifié avec des
  données réelles. Toutes les recettes utilisent des réponses synthétiques.
- Le contrat ne fournit aucune clé d’idempotence. Le verrouillage React empêche
  les doubles clics pendant la requête, mais une panne réseau après création
  distante peut rester incertaine. Une nouvelle tentative ultérieure peut créer
  un doublon ; cette limite doit rester explicite sans promesse d’idempotence.
- E2E dépend de Playwright/Chromium et de routes simulées.
- Aucun déploiement n’est demandé.

## 6. Validation

Utilisateur — 23 décembre 2026 à 09:31. Approbation explicite du périmètre,
des erreurs, du no-nested-replies et de l’absence d’opération externe.

## 7. Vérification indépendante

À compléter par Bineta après implémentation. Chaque verdict sera relié à un
critère C01–C08 et à une preuve locale ou à une limite explicite.
