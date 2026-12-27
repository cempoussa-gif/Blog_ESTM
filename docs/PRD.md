# Blog ESTM — Expérience web

## Finalité

Une personne qui découvre le blog peut consulter les publications du campus, ouvrir une discussion et y participer sous sa propre identité. Elle accomplit tout le parcours sur le même site, de la première visite à la déconnexion.

## Parcours et critères de réussite

- **R01 — Lire.** Sans compte, le visiteur parcourt les sujets publiés, ouvre un sujet et lit les commentaires associés. Un lien introuvable propose un retour à la liste.
- **R02 — Explorer.** Chaque sujet indique sa catégorie par son nom et sa couleur. Les huit catégories sont Actualités ESTM, Vie étudiante, Technologie, Management & entrepreneuriat, Projets étudiants, Carrières & stages, Événements et Ressources & conseils.
- **R03 — Protéger les personnes.** Les visiteurs voient les informations publiques des auteurs. Les coordonnées privées, identifiants de connexion et secrets restent confidentiels.
- **R04 — Se connecter.** Depuis le site, un membre saisit son adresse et son mot de passe puis retrouve la page demandée. Son compte et la déconnexion sont accessibles depuis la navigation. Après déconnexion ou expiration, une nouvelle connexion est nécessaire pour écrire.
- **R05 — Naviguer.** La liste, le détail et les formulaires sont utilisables au clavier et sur téléphone. Le focus est visible. Un chargement, un résultat vide et une erreur ont chacun un affichage distinct.
- **R06 — Se repérer.** La direction graphique est libre. Les pages partagent une identité cohérente, des textes lisibles et des actions reconnaissables sans dépendre de la couleur.
- **R07 — Participer.** Un membre peut créer un sujet dans une catégorie existante et commenter une discussion. Son nom apparaît sur sa contribution. En cas de refus, le texte reste disponible pour correction et une nouvelle tentative ne doit pas créer de doublon.
- **R08 — S’inscrire.** Le visiteur crée son compte depuis le site, sans passer par un portail technique ni fournir de clé. Chaque inscription confirmée fait apparaître exactement un compte dans la liste centrale de l’administration ESTM. Une adresse déjà utilisée ne crée pas de second compte. En cas d’indisponibilité, le site ne confirme pas une création fictive.
- **R09 — Médias.** Pour une publication avec vidéo, le membre choisit un extrait de 30 secondes maximum dans une source de 60 secondes maximum. Les médias indisponibles ou en traitement laissent le texte lisible.
- **R10 — Retrouver les données.** Un sujet publié reste accessible après rechargement et depuis une autre visite. Un contenu masqué disparaît des vues publiques. Une panne est signalée sans remplacer les publications par des exemples.
- **R11 — Ajouter un compte tiers.** Seul un membre authentifié avec le rôle `super_admin` peut ajouter depuis le blog un compte tiers de rôle `member` ou `student`. Il est interdit de créer un autre compte `super_admin` depuis le blog. Chaque création confirmée correspond à un compte unique géré par l’API centrale, qui reste l’autorité pour les données et les droits. En cas de refus ou d’indisponibilité, le blog n’annonce pas de création fictive.

## Limites du site

À l’exception de l’ajout de compte tiers défini par R11, la gestion des comptes d’autrui appartient à l’espace central : import, activation ou désactivation, édition, modération administrative et gestion des clés techniques. R11 ne permet pas à tous les membres de créer des comptes et ne délègue pas au blog la gestion des données ou des droits, qui restent autoritativement gérés par l’API centrale.

**Décision de cadrage — 26 décembre 2026 :** l’utilisateur a explicitement approuvé l’ajout de comptes de rôle `member` et `student` par un `super_admin` depuis le blog, et interdit la création d’un autre `super_admin` depuis le blog. Le 26 décembre 2026, l’utilisateur a décidé que le `super_admin` définit lui-même le mot de passe lors de la création du compte tiers (mode `manual`).
