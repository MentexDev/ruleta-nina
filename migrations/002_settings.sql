-- Migración 002: configuración dinámica (premios + prefijo) en BD.
-- Permite editar la ruleta desde /admin sin redeploy.
-- Aplicar: wrangler d1 execute ruleta-nina --remote --file=./migrations/002_settings.sql

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('prizes', '[{"label":"15% en jeans","weight":30},{"label":"10% en chaquetas","weight":25},{"label":"20% segunda prenda","weight":20},{"label":"Accesorio gratis","weight":15},{"label":"Premio sorpresa","weight":10}]'),
  ('code_prefix', 'NINA');
