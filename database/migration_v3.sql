-- ============================================================
-- migration_v3.sql
-- Image de fond (optionnelle) pour les blocks et les convoyeurs
-- (les sites utilisent deja la colonne societes.logo_url)
-- Peut etre execute plusieurs fois sans erreur.
-- ============================================================

-- branches.image_url
SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE branches ADD COLUMN image_url VARCHAR(500) DEFAULT NULL',
        'SELECT 1'
    )
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'branches'
      AND COLUMN_NAME = 'image_url'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- convoyeurs.image_url
SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE convoyeurs ADD COLUMN image_url VARCHAR(500) DEFAULT NULL',
        'SELECT 1'
    )
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'convoyeurs'
      AND COLUMN_NAME = 'image_url'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;