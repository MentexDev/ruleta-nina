import { sendParticipationEmail } from "../_shared/email";
import {
  Env,
  getEmailCode,
  getPrizes,
  json,
  normalizeEmail,
  normalizeName,
  normalizePhone,
  normalizeWheel,
  pickWeightedPrize,
} from "../_shared/utils";

interface PlayBody {
  nombre?: unknown;
  email?: unknown;
  celular?: unknown;
  wheel?: unknown;
}

export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  const { request, env, waitUntil } = ctx;

  let body: PlayBody;
  try {
    body = (await request.json()) as PlayBody;
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const nombre = normalizeName(body.nombre);
  const email = normalizeEmail(body.email);
  const celular = normalizePhone(body.celular);
  const wheel = normalizeWheel(body.wheel);
  if (!nombre) return json({ error: "Nombre inválido" }, 400);
  if (!email) return json({ error: "Correo electrónico inválido" }, 400);
  if (!celular) return json({ error: "Celular inválido" }, 400);
  if (!wheel) return json({ error: "Ruleta inválida" }, 400);

  const prizes = await getPrizes(env, wheel);
  if (prizes.length === 0) {
    return json(
      { error: "No hay premios configurados para esta ruleta." },
      503
    );
  }

  const { prize, index } = pickWeightedPrize(prizes);
  const id = crypto.randomUUID();

  try {
    await env.DB.prepare(
      `INSERT INTO participants (id, nombre, email, celular, wheel, premio, estado, fecha)
       VALUES (?, ?, ?, ?, ?, ?, 'pendiente', datetime('now'))`
    )
      .bind(id, nombre, email, celular, wheel, prize.label)
      .run();
  } catch {
    return json({ error: "No se pudo registrar el participante." }, 500);
  }

  // Correo de agradecimiento — independiente del premio de la ruleta.
  // El código se obtiene de la configuración por ruleta, no del premio.
  const emailCode = await getEmailCode(env, wheel);
  waitUntil(
    sendParticipationEmail(env, {
      to: email,
      nombre,
      code: emailCode || undefined,
    })
  );

  return json({
    id,
    nombre,
    premio: prize.label,
    image: prize.image ?? null,
    prizeIndex: index,
    totalPrizes: prizes.length,
    wheel,
  });
};
