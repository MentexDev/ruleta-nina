-- Migración 001: cambiar columna `celular` a `email`.
-- Solo aplica si la tabla todavía tiene la columna `celular`.
-- Aplicar: wrangler d1 execute ruleta-nina --remote --file=./migrations/001_celular_to_email.sql

DROP TABLE IF EXISTS participants;

CREATE TABLE participants (
  id      TEXT PRIMARY KEY,
  nombre  TEXT NOT NULL,
  email   TEXT NOT NULL UNIQUE,
  premio  TEXT NOT NULL,
  codigo  TEXT NOT NULL UNIQUE,
  estado  TEXT NOT NULL DEFAULT 'pendiente'
            CHECK (estado IN ('pendiente','redimido')),
  fecha   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_participants_email  ON participants(email);
CREATE INDEX idx_participants_codigo ON participants(codigo);
CREATE INDEX idx_participants_estado ON participants(estado);
