-- Migration additive (aucune perte de donnees) : ajoute les champs
-- "Nom du convoyeur" et "Prenom du convoyeur" demandes sur le formulaire
-- de rapport. Executez ce script sur votre base hosch_db existante.

USE hosch_db;

-- ALTER TABLE rapports ADD COLUMN convoyeur_nom VARCHAR(150) DEFAULT NULL AFTER branch_id;
-- ALTER TABLE rapports ADD COLUMN convoyeur_prenom VARCHAR(150) DEFAULT NULL AFTER convoyeur_nom;
