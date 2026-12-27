# Spec technique — Application du design system ESTM aux pages du blog

Statut : **validée — confirmation explicite de l’utilisateur le 27 décembre 2026 ; implémentation autorisée dans le périmètre ci-dessous.**

La [spec validée du design system ESTM](DESIGN-SYSTEM-ESTM.md) autorise sa galerie isolée,
mais exclut expressément les routes existantes. Cette spec fixe le lot distinct, confirmé par
l’utilisateur le 27 décembre 2026, pour appliquer la direction aux pages réelles sans modifier
leurs parcours métier.

## 1. Exigences produit

Références : [PRD](../PRD.md), R01–R07 et R10–R11. R08 et R09 ne sont concernés que si
des éléments correspondants sont déjà affichés sur les pages incluses.

**Résultat attendu :** les routes actuelles du blog partagent la palette, les tokens et les
composants visuels approuvés, tout en conservant leur contenu, leurs routes et comportements.

## 2. Périmètre

### Inclus

Routes réelles incluses :

- `/` — `src/app/page.tsx`
- `/topics/[slug]` — `src/app/topics/[slug]/page.tsx`
- `/login` — `src/app/login/page.tsx`
- `/account` — `src/app/account/page.tsx`
- `/account/create` — `src/app/account/create/page.tsx`
- `/topics/new` — `src/app/topics/new/page.tsx`
- page introuvable — `src/app/not-found.tsx`

Le lot couvre les styles partagés et les états visuels existants sur ces pages : navigation,
liste et détail, formulaires, commentaires, ainsi que chargement, vide ou erreur, s’ils existent.
Le contenu, les routes et les comportements actuels sont conservés.

Surfaces CSS confirmées après inspection des sélecteurs existants : `src/app/globals.css`,
`src/app/member-pages.module.css`, `src/app/topics/[slug]/topic.module.css`,
`src/app/not-found.module.css` et les feuilles CSS modules des composants utilisés par ces pages
(navigation, catégories, cartes, listes et formulaires).

### Exclus

- La galerie `/design-system` et son restylage.
- Logique API, authentification ou permissions ; contenu, données et fonctionnalités nouvelles.
- Flux média qui n’existe pas déjà sur les pages concernées.
- Changement de marque ou de palette approuvée, dépendance ou police externe.
- Toute lecture ou modification de `.env`, secrets ou configuration.

## 3. Décisions techniques

- Réutiliser la direction et les tokens canoniques existants de `src/styles/tokens.css`,
  documentés par le [guide Atomic Design](../atomic-design.md) ; ne pas recopier leurs valeurs.
- N’ajouter un token que si un rôle réutilisable nécessaire est absent et distinct. Les bordures
  décoratives peu contrastées ne sont pas réutilisées pour les champs : un rôle de bordure de
  contrôle distinct est nécessaire pour leur visibilité.
- Garder isolés les styles scoped de la démo ; ne pas les déprotéger sans nécessité justifiée.
- Préférer les feuilles CSS modules déjà présentes et conserver les Server Components par défaut.
  N’introduire ni abstraction ni wrapper inutile.
- Employer la demande Flowbite comme inspiration générale de hiérarchie, grille, espacement,
  composants et adaptation responsive, sans reprendre code/assets, sélecteurs ou dépendance.
- Les données de catégories restent des données métier et ne sont pas remplacées par la palette.

## 4. Critères d’acceptation

1. **APP-01 — Cohérence visuelle :** sur chaque route incluse, comparer les styles rendus à
   la direction validée ; les couleurs, la typographie, les espaces et les composants
   réutilisés sont cohérents avec les tokens approuvés.
2. **APP-02 — Comportements préservés :** vérifier les parcours auxquels les pages participent
   pour R01, R02, R03, R04, R05, R07, R10 et R11 ; aucun contenu, accès, comportement ou résultat
   fonctionnel n’est modifié par le restylage.
3. **APP-03 — Responsive :** afficher chaque route à 320, 375, 768 et 1024 px CSS ; aucun
   débordement horizontal ne coupe le contenu ni les commandes utilisables.
4. **APP-04 — Clavier et formulaires :** parcourir les commandes au clavier ; l’ordre reste
   cohérent, le focus est visible, et les champs, aides et erreurs existants restent lisibles
   et associés correctement.
5. **APP-05 — Accessibilité visuelle :** vérifier le contraste texte/fond selon WCAG AA et
   le respect de `prefers-reduced-motion` ; l’information et les actions ne reposent pas
   uniquement sur la couleur.
6. **APP-06 — Preuves :** après implémentation, exécuter lint, typage, tests, build et les
   E2E ciblés pertinents ; vérifier l’architecture si les changements touchent ses règles.
   Faire examiner indépendamment les critères par Bineta.

## 5. Limites

- La galerie `/design-system` est exclue, même si sa palette approuvée sert de référence.
- R08/R09 ne sont pas ajoutés au périmètre fonctionnel ; ils ne sont à considérer que si les
  pages actuelles présentent déjà leurs éléments.
- Les tests peuvent nécessiter un service API ou une session authentifiée pour observer les vues
  protégées ; toute route inaccessible dans l’environnement de test devra être signalée comme une
  limite, sans contourner son contrôle d’accès.

## 6. Validation

**Confirmation utilisateur : reçue le 27 décembre 2026.** L’utilisateur a confirmé le périmètre
complet de cette spec et autorisé le restylage des sept routes listées : `/`,
`/topics/[slug]`, `/login`, `/account`, `/account/create`, `/topics/new` et la page 404.
La direction institutionnelle sobre et la palette déjà validées dans
[DESIGN-SYSTEM-ESTM.md](DESIGN-SYSTEM-ESTM.md) et `src/styles/tokens.css` sont la référence.
Cette confirmation n’autorise aucune modification de `/design-system`, des parcours métier,
du contenu, de l’API, de l’authentification, des permissions, des dépendances ou des données.

## 7. Vérification indépendante

**Bineta — à réaliser :** relier chaque critère APP-01–APP-06 à une preuve observable ou le
marquer non vérifié, en distinguant défaut et limite de preuve. Les contrôles d’implémentation de
Haby sont rapportés séparément et ne constituent pas une revue indépendante.
