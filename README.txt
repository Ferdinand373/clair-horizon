CLAIR HORIZON — V1.7 STABILISÉE

Cette version conserve toutes les améliorations de la V1.6 et simplifie le passage d’une envie planifiée vers Clair Matin.

CONTENU DE LA V1.7 STABILISÉE
- Bouton « Ajouter à Clair Matin » dans toute envie déjà planifiée
- Aucun réglage d’adresse pour Clair Matin
- Aucun copier-coller dans l’utilisation normale
- Le titre, la date, l’heure, le lieu et la catégorie sont transmis directement
- Une envie sur plusieurs jours indique aussi sa date de fin
- Protection contre les doublons
- Après l’envoi, la carte affiche « Clair Matin ✓ »
- Le bouton devient ensuite « Ouvrir dans Clair Matin »

FONCTIONNEMENT
Clair Horizon et Clair Matin étant publiés sous la même adresse GitHub Pages, ils peuvent partager localement cette tâche sur l’appareil. Les données restent privées dans le navigateur.

STABILITÉ ET DONNÉES
- Migration automatique depuis V1.6 et toutes les versions précédentes
- Les envies, photos, souvenirs, réglages et sauvegardes existants sont conservés
- Toutes les fonctions de planification sur plusieurs jours de la V1.6 sont conservées

INSTALLATION GITHUB PAGES
Remplacer tous les fichiers de l’ancienne version : index.html, sw.js, manifest.json, VERSION.txt, README.txt et le dossier assets.
Ouvrir ensuite l’application une fois en ligne, la fermer, puis la rouvrir afin que le nouveau cache soit pris en compte.

DONNÉES
La V1.7 récupère automatiquement les données précédentes lorsque l’adresse GitHub Pages reste identique.

VÉRIFICATIONS DE STABILISATION
- Structure du fichier et syntaxe JavaScript contrôlées
- Migration V1.5/V1.6 conservée
- Premier démarrage désormais enregistré immédiatement
- Doublons Clair Matin normalisés avec un identifiant unique
- Une replanification remet correctement la tâche à faire
- Écriture vers Clair Matin relue avant confirmation
- Cache hors connexion renouvelé pour éviter l’affichage d’une ancienne version
