-- Esquema D1 (SQLite) para la Ruleta NINA
-- Ejecutar en local: npm run db:init:local
-- Ejecutar en remoto: npm run db:init:remote

CREATE TABLE IF NOT EXISTS participants (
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

CREATE INDEX IF NOT EXISTS idx_participants_email   ON participants(email);
CREATE INDEX IF NOT EXISTS idx_participants_celular ON participants(celular);
CREATE INDEX IF NOT EXISTS idx_participants_wheel   ON participants(wheel);
CREATE INDEX IF NOT EXISTS idx_participants_estado  ON participants(estado);
CREATE INDEX IF NOT EXISTS idx_participants_fecha   ON participants(fecha);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('prizes_2', '[{"label":"15% en jeans","weight":30},{"label":"10% en chaquetas","weight":25},{"label":"20% segunda prenda","weight":20},{"label":"Accesorio gratis","weight":15},{"label":"Premio sorpresa","weight":10}]'),
  ('prizes_3', '[{"label":"15% en jeans","weight":30},{"label":"10% en chaquetas","weight":25},{"label":"20% segunda prenda","weight":20},{"label":"Accesorio gratis","weight":15},{"label":"Premio sorpresa","weight":10}]'),
  ('prizes_4', '[{"label":"15% en jeans","weight":30},{"label":"10% en chaquetas","weight":25},{"label":"20% segunda prenda","weight":20},{"label":"Accesorio gratis","weight":15},{"label":"Premio sorpresa","weight":10}]'),
  ('email_code_2', ''),
  ('email_code_3', ''),
  ('email_code_4', '');
