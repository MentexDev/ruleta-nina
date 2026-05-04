export type WheelId = "2" | "3" | "4";
export const WHEELS: WheelId[] = ["2", "3", "4"];
export const WHEEL_LABELS: Record<WheelId, string> = {
  "2": "2 prendas",
  "3": "3 prendas",
  "4": "4 o más prendas",
};

export interface Prize {
  label: string;
  weight: number;
  image?: string;
  code?: string;
}

export interface PlayResponse {
  id: string;
  nombre: string;
  premio: string;
  image: string | null;
  prizeIndex: number;
  totalPrizes: number;
  wheel: WheelId;
}

export interface Participant {
  id: string;
  nombre: string;
  email: string;
  celular: string;
  wheel: WheelId;
  premio: string;
  estado: "pendiente" | "redimido";
  fecha: string;
}

export interface PrizeLimits {
  min: number;
  max: number;
  labelMax: number;
  weightMax: number;
  imageMax: number;
  codeMax: number;
}

export interface Stats {
  total: number;
  redimidos: number;
  pendientes: number;
  porPremio: { premio: string; c: number }[];
}

async function jsonFetch<T>(
  url: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* sin cuerpo */
  }
  return { ok: res.ok, status: res.status, data: data as T };
}

export function fetchPrizes(wheel: WheelId) {
  return jsonFetch<Prize[]>(`/api/prizes?wheel=${wheel}`);
}

export function play(
  nombre: string,
  email: string,
  celular: string,
  wheel: WheelId
) {
  return jsonFetch<PlayResponse & { error?: string }>("/api/play", {
    method: "POST",
    body: JSON.stringify({ nombre, email, celular, wheel }),
  });
}

export function redeemById(id: string, password: string) {
  return jsonFetch<{ ok?: boolean; error?: string }>("/api/redeem", {
    method: "POST",
    headers: { Authorization: `Bearer ${password}` },
    body: JSON.stringify({ id }),
  });
}

export function fetchStats(password: string) {
  return jsonFetch<Stats & { error?: string }>("/api/stats", {
    headers: { Authorization: `Bearer ${password}` },
  });
}

export function fetchAdminPrizes(wheel: WheelId, password: string) {
  return jsonFetch<{
    prizes: Prize[];
    emailCode: string;
    limits: PrizeLimits;
    wheel: WheelId;
    error?: string;
  }>(`/api/admin/prizes?wheel=${wheel}`, {
    headers: { Authorization: `Bearer ${password}` },
  });
}

export function saveAdminPrizes(
  wheel: WheelId,
  prizes: Prize[],
  emailCode: string,
  password: string
) {
  return jsonFetch<{
    ok?: boolean;
    prizes?: Prize[];
    emailCode?: string;
    wheel?: WheelId;
    error?: string;
  }>("/api/admin/prizes", {
    method: "PUT",
    headers: { Authorization: `Bearer ${password}` },
    body: JSON.stringify({ wheel, prizes, emailCode }),
  });
}

export function fetchParticipants(password: string) {
  return jsonFetch<{ participants: Participant[]; error?: string }>(
    "/api/admin/participants",
    {
      headers: { Authorization: `Bearer ${password}` },
    }
  );
}

export function deleteParticipant(id: string, password: string) {
  return jsonFetch<{ ok?: boolean; error?: string }>(
    `/api/admin/participants?id=${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${password}` },
    }
  );
}
