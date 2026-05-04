-- Migración 004:
--   • Quitar columna codigo (ya no se generan códigos únicos).
--   • Añadir columna wheel ('2' | '3' | '4'+).
--   • Partir premios en 3 listas independientes (prizes_2, prizes_3, prizes_4).
--   • Limpiar code_prefix (no se usa).
-- Aplicar: wrangler d1 execute ruleta-nina --remote --file=./migrations/004_three_wheels.sql

-- Recrear participants preservando datos.
CREATE TABLE participants_new (
  id      TEXT PRIMARY KEY,
  nombre  TEXT NOT NULL,
  email   TEXT NOT NULL,
  celular TEXT NOT NULL,
  wheel   TEXT NOT NULL DEFAULT '2'
            CHECK (wheel IN ('2','3','4')),
  premio  TEXT NOT NULL,
  estado  TEXT NOT NULL DEFAULT 'pendiente'
            CHECK (estado IN ('pendiente','redimido')),
  fecha   TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO participants_new (id, nombre, email, celular, wheel, premio, estado, fecha)
SELECT id, nombre, email, celular, '2', premio, estado, fecha FROM participants;

DROP TABLE participants;
ALTER TABLE participants_new RENAME TO participants;

CREATE INDEX idx_participants_email   ON participants(email);
CREATE INDEX idx_participants_celular ON participants(celular);
CREATE INDEX idx_participants_wheel   ON participants(wheel);
CREATE INDEX idx_participants_estado  ON participants(estado);
CREATE INDEX idx_participants_fecha   ON participants(fecha);

-- Copiar premios actuales como semilla para las 3 ruletas.
INSERT OR IGNORE INTO settings (key, value)
SELECT 'prizes_2', value FROM settings WHERE key = 'prizes';
INSERT OR IGNORE INTO settings (key, value)
SELECT 'prizes_3', value FROM settings WHERE key = 'prizes';
INSERT OR IGNORE INTO settings (key, value)
SELECT 'prizes_4', value FROM settings WHERE key = 'prizes';

-- Limpiar claves obsoletas.
DELETE FROM settings WHERE key IN ('prizes', 'code_prefix');
