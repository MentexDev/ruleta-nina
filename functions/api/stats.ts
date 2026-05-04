import { Env, json, requireAdmin } from "../_shared/utils";

interface CountRow { c: number }

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const unauthorized = requireAdmin(request, env);
  if (unauthorized) return unauthorized;

  const total = await env.DB.prepare(
    "SELECT COUNT(*) AS c FROM participants"
  ).first<CountRow>();

  const redimidos = await env.DB.prepare(
    "SELECT COUNT(*) AS c FROM participants WHERE estado = 'redimido'"
  ).first<CountRow>();

  const porPremio = await env.DB.prepare(
    `SELECT premio, COUNT(*) AS c
       FROM participants
       GROUP BY premio
       ORDER BY c DESC`
  ).all<{ premio: string; c: number }>();

  return json({
    total: total?.c ?? 0,
    redimidos: redimidos?.c ?? 0,
    pendientes: (total?.c ?? 0) - (redimidos?.c ?? 0),
    porPremio: porPremio.results ?? [],
  });
};
