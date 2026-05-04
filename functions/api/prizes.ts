import { Env, getPrizes, json, normalizeWheel } from "../_shared/utils";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const wheel = normalizeWheel(url.searchParams.get("wheel"));
  if (!wheel) return json({ error: "Ruleta inválida (wheel=2|3|4)" }, 400);
  const prizes = await getPrizes(env, wheel);
  return json(prizes);
};
