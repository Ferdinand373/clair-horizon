CLAIR HORIZON — V1.8 STABILISÉE

Cette version conserve toute la V1.7 et termine naturellement le parcours d’une envie :
ENVIE → PLANIFICATION → CLAIR MATIN → VÉCU.

NOUVEAUTÉS DE LA V1.8
- Après la date prévue, Clair Horizon demande simplement : « Ce moment a-t-il été vécu ? »
- Deux choix seulement : « Oui, ajouter à Vécu » ou « Reporter »
- La date du souvenir est préremplie avec la date réellement prévue
- Reporter propose automatiquement le lendemain en conservant l’heure et la durée
- Pour un séjour de plusieurs jours, la durée du séjour est conservée lors du report
- Si plusieurs moments attendent une confirmation, ils sont présentés un par un

CLAIR MATIN — LIAISON SÉCURISÉE
- Vérification avec la structure réelle de Clair Matin V5.4 : clé locale clairMatin_v5_4 et tableau tasks
- « Ajouter à Clair Matin » écrit la tâche directement, sans ouvrir une page web inutile
- Un second appui met la tâche à jour et ne crée pas de doublon
- Une replanification met automatiquement à jour une tâche déjà envoyée
- Retirer la date, remettre l’envie à l’horizon ou la supprimer retire aussi sa tâche Clair Matin
- Passer l’envie dans Vécu marque la tâche Clair Matin comme terminée
- En cas d’impossibilité d’écriture, les informations sont copiées comme solution de secours

DONNÉES ET MIGRATION
- Migration automatique depuis V1.7 et toutes les versions précédentes
- Les envies, photos, souvenirs, réglages et sauvegardes sont conservés
- « Plusieurs jours » et la date de fin sont conservés
- Les données restent privées dans le navigateur de l’appareil

INSTALLATION GITHUB PAGES
Remplacer tous les fichiers de l’ancienne version : index.html, sw.js, manifest.json, VERSION.txt, README.txt et le dossier assets.
Ouvrir ensuite l’application une fois en ligne, la fermer, puis la rouvrir afin que le nouveau cache soit pris en compte.

VÉRIFICATIONS DE STABILISATION
- Syntaxe HTML, CSS et JavaScript contrôlée
- Migration V1.7 → V1.8 testée
- Ajout, mise à jour et absence de doublon dans Clair Matin testés
- Replanification d’un moment simple et d’un séjour testée
- Passage dans Vécu et clôture de la tâche Clair Matin testés
- Retrait de date et suppression de la tâche associée testés
- Affichage iPhone et zones tactiles contrôlés
- Manifest et cache hors connexion renouvelés
