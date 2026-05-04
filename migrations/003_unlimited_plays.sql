-- Migración 003:
--   • Permitir que un mismo usuario juegue cuantas veces quiera.
--     → quitamos UNIQUE de email.
--   • Añadir columna celular (NOT NULL).
-- Aplicar: wrangler d1 execute ruleta-nina --remote --file=./migrations/003_unlimited_plays.sql

DROP TABLE IF EXISTS participants;

CREATE TABLE participants (
  id      TEXT PRIMARY KEY,
  nombre  TEXT NOT NULL,
  email   TEXT NOT NULL,
  celular TEXT NOT NULL,
  premio  TEXT NOT NULL,
  codigo  TEXT NOT NULL UNIQUE,
  estado  TEXT NOT NULL DEFAULT 'pendiente'
            CHECK (estado IN ('pendiente','redimido')),
  fecha   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_participants_email   ON participants(email);
CREATE INDEX idx_participants_celular ON participants(celular);
CREATE INDEX idx_participants_codigo  ON participants(codigo);
CREATE INDEX idx_participants_estado  ON participants(estado);
CREATE INDEX idx_participants_fecha   ON participants(fecha);
