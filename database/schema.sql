CREATE DATABASE IF NOT EXISTS hosch_db;
USE hosch_db;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'technicien') NOT NULL DEFAULT 'technicien',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE societes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(150) NOT NULL,
  logo_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE branches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  societe_id INT NOT NULL,
  parent_branch_id INT DEFAULT NULL,
  nom VARCHAR(150) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (societe_id) REFERENCES societes(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_branch_id) REFERENCES branches(id) ON DELETE CASCADE
);

CREATE TABLE convoyeurs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  nom VARCHAR(150) NOT NULL,
  schema_image_url VARCHAR(500),
  qr_code_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
);

CREATE TABLE rapports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  convoyeur_id INT NOT NULL,
  type ENUM('intervention', 'controle', 'anomalie') NOT NULL,
  date_rapport DATE NOT NULL,
  contact_nom VARCHAR(150),
  contact_fonction VARCHAR(150),
  contact_numero VARCHAR(50),
  intervention_texte TEXT,
  remarque TEXT,
  autorisation_image_url VARCHAR(500),
  photo_url VARCHAR(500),
  video_url VARCHAR(500),
  pdf_url VARCHAR(500),
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (convoyeur_id) REFERENCES convoyeurs(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action ENUM('create', 'update', 'delete') NOT NULL,
  table_name VARCHAR(100) NOT NULL,
  record_id INT,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- بيانات أولية للسوسيتيهات
INSERT INTO societes (nom) VALUES ('JORF LASFAR'), ('Daoui'), ('SAFIEC'), ('TAQA'), ('HOLCIM');

-- فروع JORF LASFAR
INSERT INTO branches (societe_id, nom) VALUES
(1, 'PORT'), (1, 'JPH'), (1, 'Soufr'), (1, 'Downstream');

-- فروع Daoui
INSERT INTO branches (societe_id, nom) VALUES
(2, 'Laverie'), (2, 'Parc Lwafi'), (2, 'Sidi Chnan');
