USE hosch_db;

-- ============================================================
-- 1. USERS - MOT DE PASSE OUBLIE
-- ============================================================

SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) DEFAULT NULL',
        'SELECT 1'
    )
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'reset_token'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE users ADD COLUMN reset_token_expires DATETIME DEFAULT NULL',
        'SELECT 1'
    )
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'reset_token_expires'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- ============================================================
-- 2. CONVOYEURS
-- ============================================================

-- societe_id
SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE convoyeurs ADD COLUMN societe_id INT NULL AFTER id',
        'SELECT 1'
    )
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'convoyeurs'
      AND COLUMN_NAME = 'societe_id'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- Remplir societe_id depuis la branche
-- ATTENTION : la colonne s'appelle branche_id
UPDATE convoyeurs c
JOIN branches b ON c.branche_id = b.id
SET c.societe_id = b.societe_id
WHERE c.societe_id IS NULL;


-- Vérifier s'il reste des convoyeurs sans société
SELECT
    COUNT(*) AS convoyeurs_sans_societe
FROM convoyeurs
WHERE societe_id IS NULL;


-- Rendre societe_id obligatoire seulement si toutes
-- les lignes ont une société
SET @null_count = (
    SELECT COUNT(*)
    FROM convoyeurs
    WHERE societe_id IS NULL
);

SET @sql = IF(
    @null_count = 0,
    'ALTER TABLE convoyeurs MODIFY societe_id INT NOT NULL',
    'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- branche_id est déjà NOT NULL dans ta base.
-- Nous le laissons donc tel quel.


-- Ajouter FK convoyeurs -> societes si elle n'existe pas
SET @fk_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'convoyeurs'
      AND CONSTRAINT_NAME = 'fk_convoyeurs_societe'
      AND CONSTRAINT_TYPE = 'FOREIGN KEY'
);

SET @sql = IF(
    @fk_exists = 0,
    'ALTER TABLE convoyeurs
     ADD CONSTRAINT fk_convoyeurs_societe
     FOREIGN KEY (societe_id)
     REFERENCES societes(id)
     ON DELETE CASCADE',
    'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- ============================================================
-- 3. RAPPORTS
-- ============================================================

-- Ajouter societe_id
SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE rapports ADD COLUMN societe_id INT NULL AFTER convoyeur_id',
        'SELECT 1'
    )
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'rapports'
      AND COLUMN_NAME = 'societe_id'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- Ajouter branch_id
SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE rapports ADD COLUMN branch_id INT NULL AFTER societe_id',
        'SELECT 1'
    )
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'rapports'
      AND COLUMN_NAME = 'branch_id'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- ============================================================
-- 4. REMPLIR LES NOUVELLES COLONNES DES RAPPORTS
-- ============================================================

UPDATE rapports r
JOIN convoyeurs c ON r.convoyeur_id = c.id
SET
    r.societe_id = c.societe_id,
    r.branch_id = c.branche_id
WHERE r.societe_id IS NULL;


-- ============================================================
-- 5. convoyeur_id devient optionnel
-- ============================================================

ALTER TABLE rapports
MODIFY convoyeur_id INT NULL;


-- ============================================================
-- 6. societe_id devient obligatoire
-- ============================================================

SELECT
    COUNT(*) AS rapports_sans_societe
FROM rapports
WHERE societe_id IS NULL;


SET @null_count = (
    SELECT COUNT(*)
    FROM rapports
    WHERE societe_id IS NULL
);

SET @sql = IF(
    @null_count = 0,
    'ALTER TABLE rapports MODIFY societe_id INT NOT NULL',
    'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- ============================================================
-- 7. FOREIGN KEY RAPPORTS -> SOCIETES
-- ============================================================

SET @fk_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'rapports'
      AND CONSTRAINT_NAME = 'fk_rapports_societe'
      AND CONSTRAINT_TYPE = 'FOREIGN KEY'
);

SET @sql = IF(
    @fk_exists = 0,
    'ALTER TABLE rapports
     ADD CONSTRAINT fk_rapports_societe
     FOREIGN KEY (societe_id)
     REFERENCES societes(id)
     ON DELETE CASCADE',
    'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- ============================================================
-- 8. FOREIGN KEY RAPPORTS -> BRANCHES
-- ============================================================

SET @fk_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = 'hosch_db'
      AND TABLE_NAME = 'rapports'
      AND CONSTRAINT_NAME = 'fk_rapports_branch'
      AND CONSTRAINT_TYPE = 'FOREIGN KEY'
);

SET @sql = IF(
    @fk_exists = 0,
    'ALTER TABLE rapports
     ADD CONSTRAINT fk_rapports_branch
     FOREIGN KEY (branch_id)
     REFERENCES branches(id)
     ON DELETE CASCADE',
    'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- ============================================================
-- 9. VERIFICATION FINALE
-- ============================================================

DESCRIBE users;

DESCRIBE convoyeurs;

DESCRIBE rapports;

DESCRIBE branches;