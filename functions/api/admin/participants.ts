import { Env, json, normalizeId, requireAdmin } from "../../_shared/utils";

interface ParticipantRow {
  id: string;
  nombre: string;
  email: string;
  celular: string;
  wheel: "2" | "3" | "4";
  premio: string;
  estado: "pendiente" | "redimido";
  fecha: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const unauth = requireAdmin(request, env);
  if (unauth) return unauth;

  const url = new URL(request.url);
  const limitParam = parseInt(url.searchParams.get("limit") ?? "500", 10);
  const limit = Math.min(
    Math.max(Number.isFinite(limitParam) ? limitParam : 500, 1),
    2000
  );

  const rows = await env.DB.prepare(
    `SELECT id, nombre, email, celular, wheel, premio, estado, fecha
       FROM participants
       ORDER BY fecha DESC
       LIMIT ?`
  )
    .bind(limit)
    .all<ParticipantRow>();

  return json({ participants: rows.results ?? [] });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  const unauth = requireAdmin(request, env);
  if (unauth) return unauth;

  const url = new URL(request.url);
  const id = normalizeId(url.searchParams.get("id"));
  if (!id) return json({ error: "ID inválido" }, 400);

  const result = await env.DB.prepare(
    "DELETE FROM participants WHERE id = ?"
  )
    .bind(id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Participante no encontrado" }, 404);
  }
  return json({ ok: true, id });
};
