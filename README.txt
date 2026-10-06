CLAIR HORIZON — V1.9.1

LIVRES, CINÉMA & CULTURE
L’accès culturel de l’accueil réutilise les catégories existantes et les filtres
de Mes curiosités. Il inclut aussi Podcast, Musique, Cinéma et les envies Autre
ou sans type, afin de retrouver les curiosités encore à préciser.
Le type reste facultatif. Auteur, Réalisateur ou Artiste / créateur s’adapte
au type choisi ; le nom, la note personnelle et le lien restent facultatifs.
La recherche retrouve le titre et le créateur, y compris sans accents.
Les anciennes fiches et souvenirs restent modifiables sans ajout obligatoire.
Le stockage clair_horizon_v1_8 et les contrats Clair Sync / projects sont conservés.

SOURCES ET VÉRIFICATIONS
Base récupérée du dépôt Ferdinand373/clair-horizon au commit
5e1d2a3ffd8e67e1cd8e22e18db6d57451649fba ; index.html identique à celui
publié sur https://ferdinand373.github.io/clair-horizon/ le 6 octobre 2026.
Aucun ancien ZIP n’a servi de base.
Vérification : npm test, npm run lint, npm run build.
Essais navigateur : npm run test:ui (Playwright et Microsoft Edge requis).
Ces essais utilisent un profil temporaire, des données fictives et bloquent
les services externes. Ils ne modifient pas les données personnelles.
Le format iPhone est vérifié à 390 et 320 pixels sous Edge ; Safari réel et
une synchronisation distante authentifiée ne font pas partie de ces essais.

LIAISON EXISTANTE AVEC CLAIR MATIN

Cette version remplace la fausse liaison directe de la V1.8 par une liaison réellement fiable entre deux applications installées séparément sur iPhone.

UTILISATION
1. Dans une envie planifiée, toucher « Préparer pour Clair Matin ».
2. Ouvrir Clair Matin depuis son icône.
3. Toucher « Importer depuis Clair Horizon ».
4. Autoriser « Coller » si l’iPhone le demande.

Le second import de la même envie met la tâche à jour sans doublon. Les données de Clair Horizon sont conservées depuis les versions précédentes.

INSTALLATION
Remplacer dans le dépôt clair-horizon : index.html, manifest.json, sw.js, README.txt, VERSION.txt et le dossier assets.
