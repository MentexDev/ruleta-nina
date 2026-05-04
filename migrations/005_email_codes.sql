-- Migración 005: código de descuento por ruleta para enviar por correo.
-- El código del correo es independiente del premio que muestra la ruleta:
-- la ruleta es entrega física en el stand; el correo es siempre el cupón
-- de descuento configurado por la marca (uno por ruleta).
-- Aplicar: wrangler d1 execute ruleta-nina --remote --file=./migrations/005_email_codes.sql

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('email_code_2', ''),
  ('email_code_3', ''),
  ('email_code_4', '');
