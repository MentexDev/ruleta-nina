import {
  Env,
  getEmailCode,
  getPrizes,
  json,
  normalizeEmailCode,
  normalizeWheel,
  PRIZE_LIMITS,
  requireAdmin,
  safeParsePrizes,
} from "../../_shared/utils";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const unauth = requireAdmin(request, env);
  if (unauth) return unauth;

  const url = new URL(request.url);
  const wheel = normalizeWheel(url.searchParams.get("wheel"));
  if (!wheel) return json({ error: "Ruleta inválida" }, 400);

  const [prizes, emailCode] = await Promise.all([
    getPrizes(env, wheel),
    getEmailCode(env, wheel),
  ]);
  return json({ prizes, emailCode, limits: PRIZE_LIMITS, wheel });
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const unauth = requireAdmin(request, env);
  if (unauth) return unauth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const wheel = normalizeWheel((body as { wheel?: unknown })?.wheel);
  if (!wheel) return json({ error: "Ruleta inválida (wheel=2|3|4)" }, 400);

  const incoming = (body as { prizes?: unknown })?.prizes;
  const prizes = safeParsePrizes(incoming);
  if (!prizes) {
    return json(
      {
        error: `Lista inválida. Entre ${PRIZE_LIMITS.min} y ${PRIZE_LIMITS.max} premios; cada uno con label (1–${PRIZE_LIMITS.labelMax} caracteres) y weight (0–${PRIZE_LIMITS.weightMax}). La suma de pesos debe ser > 0. Las imágenes deben ser PNG/JPG/WEBP en data URL y < ${Math.round(PRIZE_LIMITS.imageMax / 1024)} KB.`,
      },
      400
    );
  }

  const incomingCode = (body as { emailCode?: unknown })?.emailCode;
  const emailCode = normalizeEmailCode(incomingCode);
  if (emailCode === null) {
    return json(
      {
        error: `Código de correo inválido. Solo letras/números/guión bajo/guión, máximo ${PRIZE_LIMITS.codeMax} caracteres.`,
      },
      400
    );
  }

  const value = JSON.stringify(prizes);
  await env.DB.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  )
    .bind(`prizes_${wheel}`, value)
    .run();

  await env.DB.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  )
    .bind(`email_code_${wheel}`, emailCode)
    .run();

  return json({ ok: true, wheel, prizes, emailCode });
};
