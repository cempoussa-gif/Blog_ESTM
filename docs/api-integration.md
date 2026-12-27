# Intégration et identité

## Trois responsabilités

- **Site web** — affiche l’inscription, la connexion, le compte courant et la déconnexion sur son propre domaine. Les pages utilisent les fonctions serveur de Next.js pour les opérations privées.
- **Service central ESTM** — conserve les comptes et les droits. Un compte créé depuis le site doit figurer une seule fois dans l’administration centrale. Cette liste reste réservée à l’administration.
- **Configuration du déploiement** — chaque application possède sa propre configuration serveur. Une clé technique identifie son titulaire. Elle ne représente jamais le membre connecté et ne permet pas de créer des comptes.

## Intégration existante hors R11 (base documentaire v0.4.0)

Adresse de base de production : https://api-blog-estm.artist-dev.com

| Fonction | Requête | Identité |
| --- | --- | --- |
| Catégories et sujets | GET /api/v1/categories et GET /api/v1/topics | Publique |
| Détail et discussion | GET /api/v1/topics/{topic_id} et GET /api/v1/topics/{topic_id}/comments | Publique |
| Connexion | POST /api/v1/auth/login | Identifiants du membre |
| Profil et déconnexion | GET /api/v1/auth/me et POST /api/v1/auth/logout | Session Bearer du membre |
| Publication | POST /api/v1/topics et POST /api/v1/topics/{topic_id}/comments | Session du membre pour préserver l’auteur |

Le chemin local /topics/[slug] utilise les données de démonstration. Pour les données distantes, résoudre le lien vers l’identifiant attendu par le service, y compris lors d’une ouverture directe.

## Création d’un compte tiers — contrat public v0.5.1 (R11 uniquement)

Le contrat OpenAPI public v0.5.1 expose `POST /api/v1/admin/users`. Pour le
parcours R11 du blog, l’appel serveur utilise exclusivement
`Authorization: Bearer <session super_admin>`; une clé technique n’est jamais
utilisée. Le service central vérifie le rôle `super_admin`.

Le schéma `AdminAccountCreate` exige `email`, `display_name`, `role` et
`password_mode`; il définit aussi `password` comme champ facultatif ou nul.
Le parcours du blog envoie les cinq champs avec `password_mode: "manual"` et
un mot de passe défini par le super-admin. Il n’autorise dans `role` que
`member` ou `student` (bien que le contrat central connaisse également le rôle
`super_admin`).

Seul le statut `201` avec un corps valide `AdminAccountRead` confirme la
création. Cette réponse exige `id` (integer), `email` (string ou null),
`display_name` (string), `role` (`UserRole`), `is_active` (boolean) et
`created_at` (date-time). La réponse navigateur reste minimale et ne contient
que `id`, `email`, `display_name`, `role` et `created_at`. Un statut différent
ou un `201` malformé ne confirme aucune création.

Les erreurs documentées comprennent `400`, `401`, `403`, `404`, `409`, `422`,
`502` et `503`, avec un corps `ErrorResponse` selon le contrat. Le blog affiche
des messages sûrs, sans détails amont. Le timeout technique de cinq secondes
et l’erreur réseau sont des résultats incertains : le compte peut déjà exister,
aucun retry automatique n’est effectué et les champs saisis sont conservés.

R11 autorise uniquement la création d’un compte tiers par un
`super_admin`. Ce parcours ne fait pas du blog un outil général de gestion des
comptes; les autres opérations restent dans l’administration centrale.

## Inscription des membres — contrat de la prochaine version

La version 0.4.0 actuellement publiée gère les comptes précréés et les invitations. Vérifier la présence des deux opérations dans le contrat de l’environnement cible avant d’activer l’inscription. Un serveur sans ces routes doit proposer la connexion aux comptes existants, sans simuler une création.

Les deux formulaires restent sur le site. Envoyer du JSON sans clé technique ni session privilégiée.

1. Envoyer `{"email":"membre@example.com"}` à `POST /api/v1/auth/signup`. Une réponse 202 ne confirme pas qu’un compte a été créé. Indiquer que le code sera envoyé si l’adresse est disponible. Il est valable dix minutes.
2. Recueillir le code reçu, le nom affiché et un mot de passe de 12 caractères minimum, différent du nom et de l’adresse. Envoyer les champs `email`, `code`, `display_name` et `password` à `POST /api/v1/auth/signup/confirm`. Ne pas envoyer de rôle. Seule la réponse 201 avec `{"role":"member"}` confirme la création.
3. Ouvrir la connexion sur le site avec `POST /api/v1/auth/login`. La session du membre sert à signer ses contributions. Il n’a accès ni aux clés personnelles des développeurs ni à l’annuaire administratif.
4. Traiter 400 comme un code invalide, expiré ou déjà consommé. Pour 502 ou 503, informer de l’indisponibilité de l’envoi ou de l’inscription.

Pour la recette, vérifier avec un compte fictif la connexion, la déconnexion et le refus de réutilisation du code. L’administration centrale vérifie la présence unique du membre depuis son propre espace.

## Configuration et tests

Configurer ESTM_BLOG_API_URL côté serveur. ESTM_BLOG_API_KEY est facultative et réservée aux opérations techniques prévues. Les requêtes publiques n’en ont pas besoin. Ne jamais envoyer une clé et un jeton de session ensemble. Garder les secrets hors de Git, des journaux, du JavaScript client et des variables NEXT_PUBLIC_.

Conserver le jeton du membre côté serveur et utiliser un cookie de session HttpOnly, Secure en HTTPS et SameSite adapté. Protéger les mutations contre les requêtes intersites. Invalider la session à la déconnexion et isoler les réponses privées du cache partagé.

Traiter séparément 401 (reconnexion), 403 (droits), 404 (introuvable), 422 (saisie), 429 (attente) et les indisponibilités. Pour les médias, consulter GET /api/v1/media/policy. Les limites de taille et de format ne constituent pas un service d’envoi. Prévoir les refus 413 et 415 lorsque le transfert sera disponible.
