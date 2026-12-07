HOSCH Maroc — Système de Gestion des Convoyeurs

Application web Full Stack de gestion des convoyeurs industriels, développée avec React, Node.js, Express et MySQL.

📌 Description

HOSCH Maroc est une application web conçue pour faciliter la gestion et le suivi des convoyeurs au sein des sites industriels.

La plateforme centralise les informations relatives aux sociétés, aux sites, aux blocs et aux convoyeurs. Elle permet également de gérer les interventions, les contrôles et les anomalies à travers une interface moderne et intuitive.

L’application intègre un système d’authentification et de gestion des rôles afin de contrôler l’accès aux différentes fonctionnalités selon le profil de l’utilisateur.

✨ Fonctionnalités

* 🔐 Authentification sécurisée des utilisateurs
* 👥 Gestion des utilisateurs et des rôles (Admin / Technicien)
* 🏢 Gestion des sociétés et des branches
* 📍 Gestion des sites industriels
* 🏗️ Organisation des blocs et des équipements
* ⚙️ Gestion et suivi des convoyeurs
* 📋 Gestion des rapports d’intervention
* 🔍 Suivi des contrôles et des anomalies
* 📄 Génération et gestion de documents PDF
* 📁 Gestion et consultation des documents
* 🔒 Contrôle d’accès selon les autorisations des utilisateurs
* 🎨 Interface moderne, responsive et adaptée à un environnement industriel

🛠️ Technologies utilisées

Technologie	Utilisation
React	Interface utilisateur (Frontend)
JavaScript	Logique de l’application
Node.js	Environnement d’exécution Backend
Express.js	API REST et gestion des routes
MySQL	Base de données relationnelle
JWT	Authentification et gestion des sessions
REST API	Communication entre Frontend et Backend
Multer	Gestion des fichiers téléversés
HTML / CSS	Structure et design de l’interface
Git / GitHub	Gestion des versions
Vercel	Déploiement du Frontend
Bonto	Hébergement du Backend

🏗️ Architecture

Le projet adopte une architecture Full Stack séparant le Frontend, le Backend et la base de données.

Il est organisé en trois parties principales :

* frontend/ : application React responsable de l’interface utilisateur et de l’interaction avec l’API.
* backend/ : API REST développée avec Node.js et Express.js. Elle gère l’authentification, les utilisateurs, les sociétés, les sites, les convoyeurs, les rapports et les documents.
* database/ : fichiers liés à la structure et à la configuration de la base de données MySQL.

Cette séparation facilite la maintenance, l’évolution et l’organisation du projet.

🗄️ Base de données

L’application utilise MySQL pour stocker et organiser les données nécessaires au fonctionnement de la plateforme.

La base de données permet notamment de gérer les informations relatives aux :

* 👤 Utilisateurs et rôles
* 🏢 Sociétés et branches
* 📍 Sites industriels
* 🏗️ Blocs et équipements
* ⚙️ Convoyeurs
* 📋 Rapports d’intervention
* 🔍 Contrôles et anomalies
* 📁 Documents associés

Le Backend assure la communication entre l’application React et la base de données à travers des routes API.

👥 Gestion des rôles et autorisations

L’application distingue deux principaux profils :

Administrateur (Admin)

* Gestion des utilisateurs.
* Accès aux différentes fonctionnalités de l’application.
* Modification et suppression des informations selon les autorisations.
* Gestion des sociétés, des sites et des équipements.

Technicien (Technician)

* Consultation des informations nécessaires à son travail.
* Ajout de sites, de blocs et de convoyeurs selon les autorisations définies.
* Gestion et suivi des opérations liées aux rapports d’intervention, de contrôle et d’anomalie.

Les permissions sont contrôlées selon le rôle de l’utilisateur.

🔐 Sécurité

La sécurité constitue un élément important du projet.

Les mécanismes utilisés comprennent :

* Authentification basée sur JWT.
* Vérification des autorisations selon le rôle de l’utilisateur.
* Protection des routes Backend.
* Utilisation de jetons d’accès pour les requêtes protégées.
* Gestion séparée des informations sensibles à travers les variables d’environnement.

Les informations de connexion à la base de données, les clés secrètes JWT et les identifiants de services ne doivent jamais être publiés sur GitHub.

Les fichiers contenant des données sensibles doivent être exclus du repository à l’aide du fichier .gitignore.

🎨 Interface utilisateur

L’interface a été conçue pour proposer une expérience claire et adaptée à un environnement industriel.

Elle se caractérise notamment par :

* Un thème sombre avec des éléments graphiques orange.
* Une navigation organisée entre les différents modules.
* Des interfaces dédiées à la gestion des sites et des convoyeurs.
* Des formulaires pour la saisie des informations.
* Des espaces dédiés aux rapports et aux documents.
* Une interface responsive adaptée aux différentes tailles d’écran.

🚀 Installation

Prérequis

Pour exécuter le projet localement, il est nécessaire d’avoir :

* Node.js et npm
* MySQL Server
* Un éditeur de code (Visual Studio Code recommandé)
* Git

1. Cloner le repository

git clone https://github.com/SaraBajia/hosch_app.git

2. Configurer la base de données

* Créer la base de données MySQL.
* Importer les fichiers SQL disponibles dans le dossier database/.
* Vérifier également le fichier documents.sql s’il est nécessaire à la configuration de la base de données.

3. Configurer le Backend

cd backend
npm install

Créer le fichier .env à partir des paramètres attendus par le Backend.

Configurer notamment les informations de connexion à MySQL et les variables nécessaires à l’authentification JWT.

Démarrer le serveur :

npm run dev

4. Configurer le Frontend

Ouvrir un nouveau terminal :

cd frontend
npm install
npm run dev

Le Frontend démarre avec le serveur de développement Vite.

Vérifier la configuration de l’URL de l’API afin que le Frontend puisse communiquer avec le Backend.

📁 Organisation du projet

hosch_app/
│
├── backend/
│   ├── routes/
│   ├── uploads/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   └── ...
│   └── package.json
│
├── database/
│
├── documents.sql
├── .gitignore
└── README.md

Remarque : cette arborescence présente les principaux éléments du projet. Les sous-dossiers peuvent varier selon la version du repository.

🎯 Objectifs du projet

* Centraliser la gestion des convoyeurs industriels.
* Faciliter l’organisation des sociétés et des sites.
* Améliorer le suivi des équipements et des opérations.
* Simplifier la gestion des interventions, des contrôles et des anomalies.
* Mettre en place une gestion des accès selon les rôles.
* Faciliter la consultation et la gestion des documents.
* Appliquer une architecture Full Stack séparant le Frontend et le Backend.

👩‍💻 Auteur

Sara El Bajia

Projet Full Stack — Système de Gestion des Convoyeurs pour HOSCH Maroc.

Technologies : React, Node.js, Express.js et MySQL.

⸻

⭐ Merci de visiter ce projet !
