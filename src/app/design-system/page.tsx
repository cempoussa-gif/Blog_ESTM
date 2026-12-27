export default function DesignSystemPage() {
  return (
    <div className="ds-page">
      <a className="ds-skip-link" href="#ds-main">
        Aller au contenu de la démonstration
      </a>
      <header>
          <nav
            aria-label="Navigation principale de démonstration"
            className="ds-nav ds-nav--sticky"
          >
            <a className="ds-brand" href="#intro">
              <span aria-hidden="true" className="ds-brand-mark">
                E
              </span>
              <span>ESTM</span>
            </a>
            <ul className="ds-nav-links">
              <li>
                <a aria-current="page" href="#intro">
                  Accueil
                </a>
              </li>
              <li>
                <a href="#formations">Formations</a>
              </li>
              <li>
                <details className="ds-nav-dropdown" open>
                  <summary>Découvrir</summary>
                  <ul>
                    <li>
                      <a href="#departements">Départements</a>
                    </li>
                    <li>
                      <a href="#actualites">Actualités</a>
                    </li>
                  </ul>
                </details>
              </li>
            </ul>
          </nav>
          <p className="ds-caption ds-subsection">
            Barre horizontale avec lien actif et position sticky; faites défiler pour observer son
            maintien.
          </p>
          <section aria-labelledby="mobile-menu-title" className="ds-mobile-menu ds-subsection">
            <h2 className="ds-section-heading" id="mobile-menu-title">
              Menu mobile — aperçu visuel
            </h2>
            <ul>
              <li>
                <a href="#intro">Accueil</a>
              </li>
              <li>
                <a href="#formations">Formations</a>
              </li>
              <li>
                <a href="#actualites">Actualités du campus</a>
              </li>
            </ul>
          </section>
      </header>

      <main className="ds-main" id="ds-main" tabIndex={-1}>
          <section aria-labelledby="intro-title" className="ds-hero" id="intro">
            <p className="ds-eyebrow">Design system · démonstration isolée</p>
            <h1 id="intro-title">Une identité claire pour apprendre et entreprendre.</h1>
            <p className="ds-lead">
              Une galerie statique de composants ESTM, pensée pour une lecture sereine, des
              repères cohérents et une navigation accessible.
            </p>
            <div className="ds-button-row">
              <a className="ds-button ds-button--primary" href="#formations">
                Explorer les formations
              </a>
              <a className="ds-button ds-button--outline" href="#actualites">
                Lire les actualités
              </a>
            </div>
          </section>

          <section aria-labelledby="buttons-title" className="ds-section">
            <div className="ds-section-heading">
              <p className="ds-eyebrow">Actions</p>
              <h2 id="buttons-title">Boutons et états</h2>
              <p className="ds-muted">
                Survolez ou parcourez au clavier les actions actives pour voir leurs états
                interactifs; les exemples désactivé et chargement restent statiques.
              </p>
            </div>
            <div className="ds-button-row">
              <button className="ds-button ds-button--primary" type="button">
                Primaire
              </button>
              <button className="ds-button ds-button--secondary" type="button">
                Secondaire
              </button>
              <button className="ds-button ds-button--outline" type="button">
                Contour
              </button>
              <button className="ds-button ds-button--ghost" type="button">
                Fantôme
              </button>
              <button
                aria-label="Recherche (aperçu visuel)"
                className="ds-button ds-button--outline ds-icon-button"
                type="button"
              >
                <span aria-hidden="true" className="ds-icon">
                  ⌕
                </span>
              </button>
              <button
                aria-describedby="disabled-description"
                className="ds-button ds-button--primary"
                disabled
                type="button"
              >
                Désactivé
              </button>
              <button
                aria-describedby="loading-description"
                className="ds-button ds-button--primary"
                disabled
                type="button"
              >
                Chargement…
              </button>
            </div>
            <p className="ds-caption ds-subsection" id="disabled-description">
              Exemple désactivé : inscription fermée, action indisponible.
            </p>
            <p className="ds-caption ds-subsection" id="loading-description">
              Échantillon de chargement statique; l’action n’est reliée à aucun traitement.
            </p>
          </section>

          <section aria-labelledby="cards-title" className="ds-section" id="formations">
            <div className="ds-section-heading">
              <p className="ds-eyebrow">Contenu</p>
              <h2 id="cards-title">Cartes</h2>
            </div>
            <div className="ds-grid ds-grid--three">
              <article className="ds-card ds-card--featured">
                <span className="ds-badge ds-badge--accent">Formation</span>
                <h3>Sciences des données</h3>
                <p className="ds-muted">
                  Parcours appliqué autour de l’analyse, de l’IA et des outils numériques.
                </p>
                <a href="#departements">Découvrir le programme</a>
              </article>
              <article className="ds-card" id="actualites">
                <span className="ds-tag">Vie du campus</span>
                <h3>Rencontre des projets étudiants</h3>
                <p className="ds-muted">
                  Un temps de partage pour présenter les idées et les réalisations de la promotion.
                </p>
                <a href="#footer">Lire l’actualité</a>
              </article>
              <article className="ds-card ds-card--stat">
                <span className="ds-stat-number">12+</span>
                <h3>Parcours de formation</h3>
                <p className="ds-muted">Un indicateur de démonstration, sans donnée de production.</p>
              </article>
              <article className="ds-card">
                <p className="ds-eyebrow">Témoignage</p>
                <blockquote>
                  « Les projets menés en équipe m’ont aidée à relier les cours aux besoins du
                  terrain. »
                </blockquote>
                <p className="ds-caption">Awa · étudiante, exemple éditorial</p>
              </article>
              <article className="ds-card" id="departements">
                <span className="ds-badge ds-badge--brand">Département</span>
                <h3>Management &amp; entrepreneuriat</h3>
                <p className="ds-muted">
                  Développer une vision de gestion, d’innovation et de création de projets.
                </p>
              </article>
              <article className="ds-card">
                <span className="ds-badge ds-badge--brand">Département</span>
                <h3>Technologies numériques</h3>
                <p className="ds-muted">
                  Explorer les systèmes, le développement logiciel et les données.
                </p>
              </article>
            </div>
          </section>

          <section aria-labelledby="forms-title" className="ds-section">
            <div className="ds-section-heading">
              <p className="ds-eyebrow">Saisie</p>
              <h2 id="forms-title">Champs et validation</h2>
              <p className="ds-muted">
                Les champs sont des contrôles HTML natifs; l’erreur est un exemple textuel et ne
                déclenche aucune validation métier.
              </p>
            </div>
            <div className="ds-form-grid">
              <div className="ds-field">
                <label htmlFor="demo-name">Nom complet</label>
                <input autoComplete="name" id="demo-name" name="name" placeholder="Ex. Awa Diop" />
                <span className="ds-caption">Aide : saisissez votre nom.</span>
              </div>
              <div className="ds-field">
                <label htmlFor="demo-program">Programme</label>
                <select defaultValue="" id="demo-program" name="program">
                  <option disabled value="">
                    Choisir un programme
                  </option>
                  <option value="data">Sciences des données</option>
                  <option value="management">Management</option>
                </select>
              </div>
              <div className="ds-field">
                <label htmlFor="demo-message">Message</label>
                <textarea
                  id="demo-message"
                  name="message"
                  placeholder="Écrivez votre message"
                  rows={3}
                />
              </div>
              <div className="ds-field">
                <label htmlFor="demo-email">Adresse e-mail · erreur exemple</label>
                <input
                  aria-describedby="demo-email-error"
                  aria-invalid="true"
                  autoComplete="email"
                  id="demo-email"
                  name="email"
                  placeholder="nom@exemple.test"
                  type="email"
                />
                <span className="ds-error" id="demo-email-error">
                  Adresse e-mail : vérifiez le format saisi.
                </span>
              </div>
              <fieldset className="ds-fieldset">
                <legend>Préférences · cases à cocher</legend>
                <label className="ds-check-row" htmlFor="demo-news">
                  <input id="demo-news" name="news" type="checkbox" />
                  <span>Recevoir les nouvelles du campus</span>
                </label>
                <label className="ds-check-row" htmlFor="demo-events">
                  <input id="demo-events" name="events" type="checkbox" />
                  <span>Être informé des événements</span>
                </label>
              </fieldset>
              <fieldset className="ds-fieldset">
                <legend>Type de parcours · choix unique</legend>
                <label className="ds-check-row" htmlFor="demo-undergraduate">
                  <input
                    id="demo-undergraduate"
                    name="demo-level"
                    type="radio"
                    value="undergraduate"
                  />
                  <span>Licence</span>
                </label>
                <label className="ds-check-row" htmlFor="demo-graduate">
                  <input
                    id="demo-graduate"
                    name="demo-level"
                    type="radio"
                    value="graduate"
                  />
                  <span>Master</span>
                </label>
              </fieldset>
            </div>
          </section>

          <section aria-labelledby="feedback-title" className="ds-section">
            <div className="ds-section-heading">
              <p className="ds-eyebrow">Retours</p>
              <h2 id="feedback-title">Badges, tags et alertes</h2>
            </div>
            <div className="ds-grid ds-grid--two">
              <div className="ds-card">
                <h3>Badges et tags</h3>
                <div className="ds-inline-list">
                  <span className="ds-badge ds-badge--brand">Inscription ouverte</span>
                  <span className="ds-badge ds-badge--accent">Campus</span>
                  <span className="ds-tag">Technologie</span>
                  <span className="ds-tag">Vie étudiante</span>
                </div>
              </div>
              <div className="ds-card">
                <h3>États nommés</h3>
                <div className="ds-grid">
                  <div className="ds-alert ds-alert--success">
                    <strong>Succès.</strong> Exemple de confirmation.
                  </div>
                  <div className="ds-alert ds-alert--warning">
                    <strong>Attention.</strong> Exemple de vigilance.
                  </div>
                  <div className="ds-alert ds-alert--error">
                    <strong>Erreur.</strong> Vérifiez les informations indiquées.
                    {" "}
                    <a href="#demo-email">Aller au champ à corriger</a>
                  </div>
                  <div className="ds-alert ds-alert--info">
                    <strong>Information.</strong> Consultez les détails de cette démonstration.
                  </div>
                </div>
              </div>
            </div>
            <article aria-labelledby="empty-state-title" className="ds-card ds-subsection">
              <p className="ds-eyebrow">État vide · exemple statique</p>
              <h3 id="empty-state-title">Aucun événement à afficher pour le moment.</h3>
              <p className="ds-muted">
                Ce message explique l’absence de contenu et propose une autre destination.
              </p>
              <a href="#actualites">Consulter les actualités du campus</a>
            </article>
            <div className="ds-notice ds-subsection">
              <strong>Notification · exemple statique</strong>
              <p>Les mises à jour de la démonstration sont présentées ici, sans envoi réel.</p>
            </div>
          </section>

          <section aria-labelledby="content-elements-title" className="ds-section">
            <div className="ds-section-heading">
              <p className="ds-eyebrow">Navigation et contenu</p>
              <h2 id="content-elements-title">Éléments d’interface</h2>
            </div>
            <div className="ds-grid ds-grid--two">
              <article className="ds-card">
                <h3>Fil d’Ariane</h3>
                <nav aria-label="Fil d’Ariane de démonstration">
                  <ol className="ds-breadcrumbs">
                    <li>
                      <a href="#intro">Accueil</a>
                    </li>
                    <li>
                      <a href="#formations">Formations</a>
                    </li>
                    <li aria-current="page">Sciences des données</li>
                  </ol>
                </nav>
              </article>
              <article className="ds-card">
                <h3>Pagination</h3>
                <nav aria-label="Pagination de démonstration">
                  <ul className="ds-pagination">
                    <li>
                      <a aria-label="Page précédente" href="#formations">
                        ‹
                      </a>
                    </li>
                    <li>
                      <a aria-current="page" href="#formations">
                        1
                      </a>
                    </li>
                    <li>
                      <a href="#actualites">2</a>
                    </li>
                    <li>
                      <a href="#departements">3</a>
                    </li>
                    <li>
                      <a aria-label="Page suivante" href="#actualites">
                        ›
                      </a>
                    </li>
                  </ul>
                </nav>
              </article>
              <article className="ds-card">
                <h3>Accordéon natif</h3>
                <details className="ds-accordion">
                  <summary>Comment fonctionne cet exemple ?</summary>
                  <p>
                    Il s’agit de l’élément HTML details : son ouverture et sa fermeture sont natives
                    et pilotables au clavier.
                  </p>
                </details>
              </article>
              <article className="ds-card">
                <h3>Onglets · aperçu visuel statique</h3>
                <div className="ds-tabs">
                  <span className="ds-tab ds-tab--selected">Présentation</span>
                  <span className="ds-tab">Programme</span>
                  <span className="ds-tab">Débouchés</span>
                </div>
                <p className="ds-caption ds-subsection">
                  Échantillon visuel uniquement; ces éléments ne sont pas des onglets interactifs.
                </p>
              </article>
            </div>
            <article className="ds-card ds-subsection">
              <h3>Table responsive</h3>
              <div className="ds-table-wrap">
                <table className="ds-table">
                  <caption className="ds-caption">
                    Exemples de départements, sans données opérationnelles.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Département</th>
                      <th scope="col">Domaine</th>
                      <th scope="col">Présentation</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Technologies numériques</th>
                      <td>Développement et données</td>
                      <td>Exemple de ligne pour vérifier la redistribution du contenu.</td>
                    </tr>
                    <tr>
                      <th scope="row">Management</th>
                      <td>Gestion et entrepreneuriat</td>
                      <td>Deuxième entrée illustrative du tableau.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>
          </section>

          <section aria-labelledby="modal-title" className="ds-section">
            <div className="ds-section-heading">
              <p className="ds-eyebrow">Surface superposée</p>
              <h2 id="modal-title">Modal · aperçu statique</h2>
            </div>
            <div className="ds-modal-sample">
              <div aria-labelledby="modal-sample-title" className="ds-modal-card">
                <span className="ds-badge ds-badge--accent">Démonstration visuelle</span>
                <h3 id="modal-sample-title">Rencontrons-nous sur le campus</h3>
                <p>
                  Une fenêtre de contenu présentée en aperçu; elle ne bloque pas la page et ne
                  simule aucune interaction de dialogue.
                </p>
                <a className="ds-button ds-button--primary" href="#footer">
                  Voir les coordonnées
                </a>
              </div>
            </div>
          </section>
      </main>

      <footer className="ds-footer" id="footer">
          <p className="ds-eyebrow">ESTM · Enseignement supérieur</p>
          <h2>Construire les compétences de demain.</h2>
          <p>
            Exemple de pied de page avec une identité typographique, une information concise et
            des liens accessibles.
          </p>
          <div className="ds-inline-list">
            <a href="#intro">Retour à l’accueil</a>
            <a href="#formations">Formations</a>
            <a href="#actualites">Actualités</a>
          </div>
      </footer>
    </div>
  );
}
