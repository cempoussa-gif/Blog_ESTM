# Spec documentaire — Design system ESTM pour le blog

Statut : **validée — validation explicite de l’utilisateur le 26 décembre 2026 à 15:18 ; implémentation de la démo autorisée dans le périmètre ci-dessous.**

Cette spécification définit la direction visuelle du système et sa démonstration isolée. La validation
autorise les livrables inclus dans ce lot ; elle n’autorise pas le restyle des autres parcours du blog.

## 1. Exigences produit

Références : [PRD](../PRD.md), exigences R02, R05 et R06.

Le blog doit rester lisible, cohérent, utilisable au clavier et sur téléphone. La direction proposée
doit rendre les actions reconnaissables sans dépendre uniquement de la couleur, distinguer clairement
les états de chargement, vide, succès et erreur, et préserver les libellés accessibles des catégories
définies par le PRD.

Positionnement vérifié sur le site officiel ESTM : école supérieure, technologies, management,
actualités du campus, promotion de programmes IA et big data et marque ESTM. Cette proposition vise
une continuité institutionnelle sobre, sans reproduire automatiquement toute la page publique.

## 2. Périmètre

### Inclus

- Règles visuelles proposées : palette, typographie, espacements, rayons, ombres, mouvement,
  focus et composants atomiques/moléculaires/organismes réutilisables.
- Principes de composition pour les listes de sujets, cartes, formulaires, navigation, commentaires,
  messages, états vides, chargements et erreurs.
- Contrats documentaires des tokens à envisager et critères de validation WCAG/UX.
- Ajout des tokens de marque, de palette, de statuts et de typographie réutilisables à la source
  canonique `src/styles/tokens.css`.
- Les sept feuilles CSS du design system, la page App Router `/design-system` (et un layout de
  segment uniquement si nécessaire pour isoler l’import CSS), avec ses démonstrations visuelles.
- Mise à jour directe de `docs/atomic-design.md` pour documenter les alias et la page de démo.
- Tests navigateur ciblés de la démo, du clavier et des débordements responsive, si Playwright
  est disponible.

### Exclus

- Toute modification des pages existantes du blog, notamment Blog, authentification, sujets,
  commentaires, compte et création.
- Toute modification des données, API, modèles ou logique métier.
- Toute modification de fichiers `.env`, secrets ou configuration.
- Toute modification documentaire hors de la présente spécification et du guide Atomic Design.
- Toute prétention d’avoir extrait des couleurs du fichier image du logo ou d’avoir observé
  des composants Flowbite aujourd’hui.

### Résolution de l’ambiguïté de périmètre

La rédaction antérieure excluait le CSS et les pages tout en exigeant leur livraison. Pour ce lot,
**les livrables explicitement énumérés dans « Inclus » et la structure de démonstration sont inclus** :
tokens, sept CSS scoped, route/page Next.js, éventuel layout dédié, documentation Atomic Design et
tests E2E ciblés. L’exclusion vise uniquement les styles et pages déjà existants, les autres routes,
les données et le comportement métier. La démo reste isolée sous `.estm-design-system`.

## 3. Décisions validées

### Direction graphique

Direction validée : continuité institutionnelle claire et sobre, inspirée de la palette officielle
vérifiée sur la feuille de styles ESTM et adaptée aux tâches du blog. Elle privilégie :

- une couleur principale forte pour la navigation, les actions principales et les liens ;
- une surface claire et neutre pour soutenir une lecture dense ;
- du vert secondaire pour les accents institutionnels positifs ;
- du cyan réservé aux détails décoratifs ou à une surface avec texte foncé ;
- des états sémantiques distincts, non officielles tant qu’elles ne sont pas validées ;
- des cartes discrètes, des bords fins, des ombres faibles et des espacements réguliers ;
- aucune dépendance à une police distante; typographie locale ou système par défaut.

Les options graphiques plus expressives restent hors de ce lot.

### Source des preuves

| Élément | Observation vérifiable | Limite |
|---|---|---|
| Feuille de styles ESTM | [https://www.estm.sn/mdb/css/style.css](https://www.estm.sn/mdb/css/style.css) | Référence consignée le 26 décembre 2026 dans le cadrage initial ; cette boucle corrective n’a effectué aucune requête réseau. |
| Navigation | La feuille de styles citée contient la classe `.bg-estm` | Cette observation ne permet pas de déduire une bibliothèque ou un système de composants complet. |
| Couleur principale officielle | `.bg-estm` et `.bg-estm_1` utilisent `#18428a` | Les ratios documentés ci-dessous portent sur les paires testées, pas sur tous les contextes du site officiel. |
| Vert officiel | `.bg-estm_2` utilise `#26693d` | L’usage sur le blog reste une décision validée séparément. |
| Accent officiel observé | `#4ad1e5` apparaît sur une icône compteur | N’établit pas à lui seul un usage de texte ni un rôle général sur le site. |
| Marque | La page officielle référence une image présentée comme logo | Aucun examen de l’image ni attribution de couleurs internes au logo n’est revendiqué. |
| Positionnement | Page officielle : école supérieure technologie/management, campus, programmes IA/big data | Ne prouve pas les couleurs internes du logo |

### Palette proposée

Les valeurs ci-dessous ont été explicitement validées par l’utilisateur le 26 décembre 2026 à
15:18. Les couleurs sémantiques et neutres restent des choix du design system, non des couleurs
officielles ESTM ; seuls le bleu primaire et le vert secondaire sont corroborés par la feuille de
styles officielle citée dans le tableau de preuve.

| Décision | Valeur validée | Rôle | Statut |
|---|---|---|---|
| Marque principale | `#18428A` | Navigation, liens, boutons primaires | Validée ; valeur de stylesheet officielle observée |
| Marque au survol | `#14366F` | État hover du primaire | Validée ; dérivée, non officielle |
| Marque secondaire | `#26693D` | Accent secondaire institutionnel | Validée ; valeur officielle observée |
| Accent cyan | `#4AD1E5` | Décoration ou surface avec texte foncé | Validée ; valeur observée, jamais couleur de texte |
| Fond de page | `#F6F8FC` | Canvas neutre de la démo | Validée, non officielle |
| Surface | `#FFFFFF` | Cartes, formulaires, navigation | Validée, non officielle |
| Texte principal | `#172B4D` | Titres et contenu | Validée, non officielle |
| Texte secondaire | `#475467` | Métadonnées et aide | Validée, non officielle |
| Bordure | `#D0D5DD` | Séparations décoratives | Validée, non officielle ; ratio 1.47:1 sur blanc ; ne sert jamais seule à identifier un contrôle |
| Succès | `#256B3D` | Confirmation positive | Validée, sémantique non officielle |
| Avertissement | `#8A4B08` | État nécessitant attention | Validée, sémantique non officielle |
| Erreur | `#B42318` | Erreur, refus, validation | Validée, sémantique non officielle |
| Information | `#175CD3` | Conseil ou statut informatif | Validée, sémantique non officielle |

Les couleurs de catégories ne doivent pas être remplacées par des couleurs génériques de marque :
elles restent des données métier fixes, avec un libellé lisible indépendamment de la teinte.

### Typographie proposée

- Famille souhaitée en tête de pile : `Inter`, suivie des familles système déjà disponibles ;
- aucun téléchargement ou dépendance externe n’est autorisé sans lot séparé ;
- `Inter` n’est pas téléchargée par cette proposition : si elle n’est pas déjà disponible dans
  l’environnement, la pile retombe sur les familles système ;
- le système doit définir une taille de corps lisible, des titres à hiérarchie nette et des lignes
  suffisamment longues pour les articles ;
- les petits caractères restent réservés aux métadonnées de faible criticité ;
- les variantes grasses servent aux actions et titres, pas à remplacer les niveaux de sémantique HTML.

Pile validée : `Inter, system-ui, sans-serif`, sans téléchargement externe. Les tokens typographiques
du design system sont ajoutés à `tokens.css`; les changements restent scoppés à la démo.

### Espacement, formes et profondeur

- Une échelle régulière doit être réutilisée pour l’espacement interne, externe et vertical.
- Les exceptions locales ponctuelles ne justifient pas un nouveau token.
- Rayon proposé : une surface discrète, sans effet volumique ; les boutons peuvent avoir un rayon
  cohérent avec les cartes mais rester clairement accessibles au pointeur et au clavier.
- Ombre proposée : faible, uniquement pour les surfaces qui exigent une séparation perceptible.
- Mouvement proposé : court, avec une transition fonctionnelle simple et respect de
  `prefers-reduced-motion`.
- Breakpoints et contraintes techniques telles que `0`, `100%` ou grilles CSS ne sont pas des
  valeurs à convertir automatiquement en tokens.

### Architecture visuelle proposée

La solution directe reste une composition React actuelle du blog. Aucun niveau Atomic ne doit être
ajouté uniquement pour reproduire une liste des cinq niveaux.

| Niveau | Exemple de responsabilité | Entrées | Décision |
|---|---|---|---|
| Atome | action native, badge, point ou texte métier | contenu, variante, état | Extraire seulement si réutilisé ou testé |
| Molécule | `CategoryLabel`, `TopicCard`, champ de formulaire | données métier ou props locales | Unités de petite taille avec contrat simple |
| Organisme | navigation, liste de sujets, formulaire, liste de commentaires | collections ou événement local | Région autonome nommée ou reproductible |
| Template | structure liste/détail/formulaire | régions déjà résolues | Ne charge pas les données |
| Page App Router | paramètres, chargement, erreur et composition | repository / données serveur | Reste mince; gère les frontières serveur |

Le patron candidat est uniquement la composition. Aucun adaptateur, stratégie, contexte global,
lazy loading ou mémoïsation n’est proposé par cette spécification documentaire.

### Structure et décisions de la démonstration

La démonstration est une page native de l’App Router, rendue par Next.js à `/design-system`.
Le HTML rendu par Next.js constitue la démo : aucun fichier HTML autonome ni copie d’assets n’est
à créer. La structure cible proposée est :

```text
src/
├── app/
│   └── design-system/
│       └── page.tsx                 # Démo native de la route /design-system
└── styles/
    └── design-system/
        ├── variables.css            # Alias sémantiques --estm-* vers les tokens canoniques
        ├── reset.css                # Ajustements de base limités à la démo
        ├── typography.css           # Typographie de la démo
        ├── components.css           # Styles des composants présentés
        ├── layout.css               # Régions et compositions de la démo
        ├── responsive.css           # Adaptations responsive de la démo
        └── main.css                 # Point d’entrée des feuilles de la démo
```

| Livrable | Responsabilité et contrat |
|---|---|
| `src/styles/design-system/variables.css` | Déclare uniquement des alias sémantiques `--estm-*` qui référencent les tokens canoniques existants ou ajoutés dans `src/styles/tokens.css`. Ce fichier ne duplique pas leurs valeurs, notamment les valeurs hexadécimales. |
| `src/styles/design-system/reset.css` | Porte les seuls ajustements de base nécessaires à la démonstration, tous limités à `.estm-design-system`. |
| `src/styles/design-system/typography.css` | Définit la hiérarchie typographique de la démo, sous `.estm-design-system`, sans charger de police distante. |
| `src/styles/design-system/components.css` | Présente les styles des composants de démonstration, sans copier les sélecteurs ni les styles de Flowbite. |
| `src/styles/design-system/layout.css` | Compose les régions et exemples de la démo sans restyler les autres routes. |
| `src/styles/design-system/responsive.css` | Adapte uniquement la démo aux largeurs d’écran, avec les sélecteurs toujours scoppés sous `.estm-design-system`. |
| `src/styles/design-system/main.css` | Point d’entrée qui assemble les feuilles CSS de la démo. Il est importé uniquement par le layout du segment `design-system` (ou par sa page si aucun layout n’est retenu) — jamais par le layout racine ni par le CSS global de l’application. |
| `src/app/design-system/page.tsx` | Page App Router native fournissant la démonstration à `/design-system`; le HTML est généré par Next.js. Aucun fichier `.html` standalone ou asset dupliqué. |

**Source unique non négociable :** `src/styles/tokens.css` reste la source canonique des valeurs
visuelles réutilisables, conformément au checker d’architecture et aux modules du projet.
`variables.css` n’est qu’une couche d’alias sémantiques `--estm-*` vers les tokens officiels
existants ou étendus ; il ne redéfinit pas leurs valeurs. Toute nouvelle valeur de token ajoutée
ultérieurement est déclarée dans `src/styles/tokens.css`, puis référencée si besoin par un alias
`--estm-*`.

Tous les sélecteurs des feuilles de la démo sont descendants de `.estm-design-system`, y compris
les sélecteurs d’état et ceux employés dans les media queries. Aucun style global (`html`, `body`,
`*` hors de cette racine, ou sélecteur non scoppé) ne doit affecter l’application. Le point d’entrée
`main.css` n’est chargé que dans le segment de démonstration. Ce lot ne restyle aucune autre route
du blog.

La page de démonstration présente les exemples suivants :

| Zone | Exemples à montrer |
|---|---|
| Navigation | Navigation avec logo uniquement typographique, menu natif `details`, représentation visuelle du menu mobile et lien visuellement actif. Le logo reste typographique tant qu’aucun asset local n’est approuvé. |
| Actions | Boutons avec variantes et vues normal, survol, actif, focus, désactivé et chargement. |
| Cartes | Cartes formation, actualité, statistique, témoignage et départements. |
| Formulaires | Champs, `select`, `textarea`, cases à cocher, boutons radio et présentation d’erreurs textuelles associées aux champs. |
| Retours | Badges, alertes et notification. |
| Éléments de contenu | Dialog affiché ouvert comme échantillon, accordéon natif `details`, onglets présentant un état visuel, fil d’Ariane, pagination et tableau. |
| Régions de page | Hero et footer. |

Ces contrôles sont des démonstrations visuelles CSS, sans logique métier ni navigation fonctionnelle
requise. Les seuls comportements natifs attendus sont ceux des liens HTML et des éléments `details`.
Le menu mobile, les états des boutons, les onglets et le dialog ouvert en exemple ne requièrent pas
d’interaction métier ou JavaScript. Les sélecteurs et styles sont conçus pour cette démo et ne
reproduisent pas Flowbite ; aucune dépendance Flowbite n’est demandée.

### Composants et états de démonstration

La page est une galerie statique de styles et d’états, pas une implémentation des parcours
fonctionnels du blog. Les états chargement, erreur, validation, désactivé et notification sont des
échantillons non connectés à une API. Les liens, les éléments `details` et les contrôles natifs de
formulaire gardent uniquement leur comportement HTML natif. Aucun faux succès ou changement d’état
métier n’est simulé.

**Navigation**

- identité et lien racine accessibles ;
- liens au clavier avec focus visible ;
- état actif identifié par texte ou forme, pas seulement par couleur ;
- menu responsive redistribué sans perte d’information ni défilement bidimensionnel à 320 px.

**Carte de sujet**

- titre, extrait, catégorie, auteur et lien lisibles ;
- catégorie exprimée par son nom ;
- lien principal dont la zone interactive est identifiable ;
- état chargement/erreur/absent géré par la liste ou la page, pas simulé dans la carte.

**Bouton**

- état normal, survol, actif, focus, désactivé et chargement ;
- un bouton désactivé doit expliquer la condition manquante ;
- aucun double envoi pendant un traitement, sans masquer l’erreur ni le moyen de reprise.

**Formulaire**

- étiquette visible liée au champ ;
- aide et contrainte lisibles ;
- erreur en texte associée au champ concerné ;
- focus utile après une erreur ou une soumission ;
- saisie conservée après erreur lorsqu’un refus conserve la correction ;
- aucun rappel de mot de passe ou clé technique dans l’interface publique.

**Message de retour**

- distinctions visuelles et textuelles entre succès, avertissement, erreur et information ;
- action de reprise visible lorsque possible ;
- aucune couleur seule ;
- aucune stack trace, clé, jeton ou détail interne.

**Chargement, vide et erreur**

| État | Déclencheur | Vue attendue | Actions / reprise |
|---|---|---|---|
| Chargement | attente de données | indicateur lisible avec texte | attendre ou annuler si prévu |
| Succès | données reçues ou action confirmée | contenu ou confirmation | poursuivre selon la tâche |
| Vide | aucune donnée valide | texte utile expliquant l’absence | action pertinente si elle existe |
| Erreur | refus ou indisponibilité | message utile sans détail interne | réessayer, corriger ou revenir |

### Accessibilité et responsive

- Contraste texte/fond à vérifier avec un outil automatisé puis une revue visuelle.
- Focus visible, ordre clavier, cibles appropriées, sémantique native et annonces non intrusives.
- Vérifier 375 px comme environnement principal de la spé du socle et redistribuer à 320 px lorsque
  pertinent sans défilement horizontal ni perte d’information.
- Préférer les états natifs HTML; ajouter ARIA uniquement si la sémantique native ne suffit pas.
- Respecter `prefers-reduced-motion`; conserver toute information portée par une animation.
- Toute palette finale doit fournir une preuve WCAG AA pour texte normal, texte grand, composants
  interactifs et états de focus.

## 4. Critères d’acceptation

1. **DS-01 — Validation humaine** — Validation explicite de l’utilisateur, le 26/12/2026 à 15:18,
   de la direction, des valeurs et du périmètre décrits dans la présente spec.
2. **DS-02 — Sources distinctes** — La documentation distingue couleurs officielles observées,
   propositions dérivées et couleurs sémantiques non revendiquées comme officielles.
3. **DS-03 — Logo** — Aucun code ou document n’attribue au logo des couleurs non extraites.
4. **DS-04 — Tokens** — `src/styles/tokens.css` reste la source canonique contrôlée par le
   checker et consommée par les modules du projet. `variables.css` ne contient que des alias
   `--estm-*` vers les tokens existants ou étendus; aucune valeur hexadécimale n’y est dupliquée.
   Toute nouvelle valeur visuelle réutilisable est ajoutée dans `tokens.css`.
5. **DS-05 — Contrastes** — Documenter les ratios mesurés et respecter WCAG AA pour les usages texte
   et les contrôles importants; le cyan est décoratif ou porte du texte foncé. Le titre et l’eyebrow
   du footer sur fond sombre doivent chacun satisfaire au minimum 4.5:1.
6. **DS-06 — États de démonstration** — Les états visuels montrés sont explicitement nommés, lisibles
   sans couleur seule et ne prétendent pas représenter un parcours métier réellement actif.
7. **DS-07 — Clavier et responsive** — La page est utilisable au clavier, le focus est visible,
   et aucune largeur de 320, 375, 768 ou 1024 px ne provoque de débordement horizontal. Avec le
   menu `details` ouvert, son dropdown reste entièrement dans le viewport à chacune de ces largeurs.
8. **DS-08 — Périmètre** — Seuls les livrables inclus changent ; les routes et styles existants ne
   sont pas restylés, `.env` n’est pas lu ni modifié, aucune variable `NEXT_PUBLIC` ni API n’est
   introduite.
9. **DS-09 — Livrables de démo** — La structure comprend les sept CSS sous
   `src/styles/design-system/` et la page native `src/app/design-system/page.tsx`, servie à
   `/design-system`; aucun `.html` standalone ni asset dupliqué n’est créé.
10. **DS-10 — Isolation de la démo** — Tous les sélecteurs sont scoppés sous
    `.estm-design-system`; `main.css` n’est importé que par le layout du segment `design-system`
    (ou sa page si aucun layout n’est retenu). Aucune autre route n’est restylée.
11. **DS-11 — Contenu et interactions de démo** — La page montre tous les exemples listés dans
    « Structure et décisions de la démonstration ». Les contrôles sont CSS-only, sauf le
    comportement natif des liens, `details` et contrôles HTML ; le logo reste typographique et les
    styles ne copient pas Flowbite.

## 5. Limites et inconnues

- Aucune couleur interne n’est attribuée au logo à partir de son image.
- Le cyan officiel observé est décoratif dans ce système; il ne sert pas de couleur de texte.
- Le vert secondaire officiel n’est pas utilisé comme synonyme de tous les états de succès.
- Les dimensions, rayons, densités et ombres sont des décisions de tokens de support, sans
  modifier la palette validée.
- Aucune observation live de Flowbite n’est revendiquée; aucune ressource ni aucun style Flowbite
  n’est utilisé.
- Cette spécification n’atteste pas de validation visuelle indépendante; Bineta doit la réaliser.

### Mesure de contraste WCAG

Ratios calculés avec la formule relative-luminance WCAG 2.x pour les paires ci-dessous. Le seuil AA
est 4.5:1 pour le texte normal et 3:1 pour les composants non textuels nécessaires à leur
identification. Les tokens utilisés comme texte passent AA sur les fonds indiqués. La bordure
`#D0D5DD` (1.4743:1, soit 1.47:1 arrondi à deux décimales, sur blanc) est réservée aux séparations
décoratives et n’identifie jamais seule un contrôle; les contrôles utilisent une bordure de texte
secondaire et un focus primaire. L’accent cyan (1.82:1 sur blanc) n’est pas utilisé comme texte;
`#172B4D` sur cyan donne 7.75:1. Le footer emploie la couleur de surface claire pour son titre et
son eyebrow sur le fond `#172B4D`; le ratio de chacune de ces paires est indiqué ci-dessous.

| Premier plan | Fond | Ratio |
|---|---|---:|
| Primaire `#18428A` | Blanc | 9.61:1 |
| Primaire hover `#14366F` | Blanc | 11.75:1 |
| Secondaire `#26693D` | Blanc | 6.62:1 |
| Succès `#256B3D` | Blanc | 6.46:1 |
| Avertissement `#8A4B08` | Blanc | 6.79:1 |
| Erreur `#B42318` | Blanc | 6.57:1 |
| Information `#175CD3` | Blanc | 5.99:1 |
| Texte principal `#172B4D` | Canvas `#F6F8FC` | 13.26:1 |
| Texte secondaire `#475467` | Canvas `#F6F8FC` | 7.23:1 |
| Texte principal `#172B4D` | Cyan décoratif `#4AD1E5` | 7.75:1 |
| Bordure décorative `#D0D5DD` | Blanc | 1.47:1 — décorative; jamais seule pour identifier un contrôle |
| Texte du footer `#FFFFFF` | Fond du footer `#172B4D` | 14.10:1 — titre et eyebrow |
| Cyan `#4AD1E5` | Blanc | 1.82:1 — usage texte interdit |

### Revue corrective — boucle 1

| Point revu | Correction/documentation | Preuve locale attendue | Revue indépendante |
|---|---|---|---|
| Menu responsive | Dropdown ouvert maintenu dans le viewport ; pas de masquage d’overflow global | E2E mis à jour pour mesurer les quatre bords, `documentElement.scrollWidth` et la racine de démo à 320/375/768/1024 px ; exécution bloquée avant les tests par un serveur Next.js de développement déjà actif | À rejouer par Bineta |
| Footer et focus | Contraste explicite du titre/eyebrow ; débordement du hero supprimé pour ne pas couper le focus | Ratio indépendant calculé à 14.1020:1 ; assertions E2E ajoutées pour les couleurs CSS rendues et le focus, mais non exécutées dans le navigateur | À rejouer par Bineta |
| Alias des tokens | Les doublons canoniques ont été remplacés par des références ; rôles et palette validés conservés | Audit de `tokens.css` et `npm run check:architecture` réussi | À rejouer par Bineta |
| Sources et ratio de bordure | URL officielle datée, limites explicites ; ratio de bordure 1.47:1 et usage décoratif | Présente section « Source des preuves » et tableau WCAG | À examiner par Bineta |

L’audit des valeurs brutes encore égales relève `1.25rem` (taille lead / taille d’icône),
`1.5rem` (taille de titre / espacement), `1rem` (taille de corps / espacement), `0.25rem`
(espacement / petit rayon), `0.5rem` (espacement / rayon de surface), `0.75rem` (espacement /
grand rayon / point de catégorie) et `0.1875rem` (largeur / décalage d’anneau de focus). Ces
valeurs restent distinctes parce qu’elles représentent des rôles différents et n’ont pas de token
canonique de même rôle à référencer ; les alias redondants du système ESTM, eux, sont supprimés.

Le statut de cette spec demeure **validé** ; cette revue corrective ne modifie ni la direction
graphique ni le périmètre approuvés.

## 6. Validation

**Validation utilisateur : reçue le 26 décembre 2026 à 15:18.** La direction institutionnelle,
la palette détaillée ci-dessus, la pile typographique, l’isolation de la démo et les limites sont
acceptées. L’ambiguïté de périmètre est résolue à la section 2. Cette validation couvre uniquement
les livrables inclus et documentés ici; les autres routes et le comportement métier restent exclus.

## 7. Vérification indépendante

La validation de la direction par l’utilisateur n’est pas une revue indépendante du code. Les
preuves locales ci-dessous ont été produites par Haby; Bineta doit encore les rejouer ou les
examiner indépendamment :

| Critère | Preuve attendue | Preuve locale / état |
|---|---|---|
| DS-01 | Validation humaine datée et portée | Validé par l’utilisateur le 26/12/2026 à 15:18 |
| DS-02 | Distinction sourcée entre couleurs observées et décisions | Feuille officielle exacte, date de référence et limites consignées ; aucune requête réseau dans la boucle corrective |
| DS-03 | Aucune couleur attribuée au logo sur la base de son image | Aucun asset ni couleur dérivée du logo utilisés |
| DS-04 | Tokens canoniques et alias ; checker d’architecture | Alias corrigés ; `npm run check:architecture` réussi |
| DS-05 | Ratios mesurés, revue des usages texte et UI | Ratio bordure 1.47:1 décoratif ; calcul WCAG indépendant du footer 14.1020:1 ; assertions E2E ajoutées mais non exécutées ; revue visuelle indépendante attendue |
| DS-06 | États de galerie distincts sans faux comportement métier | Présence contrôlée dans le markup; interactions métier absentes |
| DS-07 | Playwright clavier, dropdown ouvert et 320/375/768/1024 px | Test mis à jour ; exécution Playwright bloquée avant les assertions par un serveur Next.js déjà actif sur localhost:3000 ; aucune largeur observée dans le navigateur |
| DS-08 | Diff limité au périmètre, aucune modification `.env` | Aucun fichier hors périmètre modifié par ce lot; changements préexistants au dépôt laissés intacts; `.env` non inspecté ni modifié |
| DS-09 | Sept CSS, route native, aucun HTML/asset dupliqué | Présence dans l’arborescence et build réussi; `/design-system` généré statiquement |
| DS-10 | Inspection des sélecteurs/imports et absence d’impact sur routes | Sélecteurs scoped et import de segment vérifiés; aucun style global modifié |
| DS-11 | Présence de tous les échantillons, interaction limitée au natif | Markup relu et build/typecheck verts ; E2E navigateur bloqué avant les assertions |

Contrôles exécutés : `npm run check:architecture`, `npm run lint`, `npm run typecheck`,
`npm test`, `npm run build` avec `ESTM_BLOG_API_URL` vide dans le processus, `git diff --check`
et tentative E2E ciblée. Le navigateur n’a pas rejoué les scénarios : Playwright a détecté un
serveur Next.js déjà actif et n’a pas démarré son serveur configuré ; aucun serveur existant n’a
été arrêté. `npm run check:agent-config` n’a pas été exécuté conformément au périmètre.

