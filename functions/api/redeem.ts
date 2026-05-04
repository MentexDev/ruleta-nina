import { Env, json, normalizeId, requireAdmin } from "../_shared/utils";

interface RedeemBody {
  id?: unknown;
}

interface StatusRow {
  estado: "pendiente" | "redimido";
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const unauth = requireAdmin(request, env);
  if (unauth) return unauth;

  let body: RedeemBody;
  try {
    body = (await request.json()) as RedeemBody;
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const id = normalizeId(body.id);
  if (!id) return json({ error: "ID inválido" }, 400);

  const row = await env.DB.prepare(
    "SELECT estado FROM participants WHERE id = ?"
  )
    .bind(id)
    .first<StatusRow>();

  if (!row) return json({ error: "Participante no encontrado" }, 404);
  if (row.estado === "redimido") {
    return json({ error: "Ya fue redimido" }, 409);
  }

  await env.DB.prepare(
    "UPDATE participants SET estado = 'redimido' WHERE id = ?"
  )
    .bind(id)
    .run();

  return json({ ok: true, id, estado: "redimido" });
};
