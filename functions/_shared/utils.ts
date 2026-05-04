export type WheelId = "2" | "3" | "4";
export const WHEELS: WheelId[] = ["2", "3", "4"];

export interface Prize {
  label: string;
  weight: number;
  image?: string; // data URL (image/png|jpeg|webp). Opcional.
  code?: string;  // Código de descuento Shopify enviado por correo. Opcional.
}

export interface Env {
  DB: D1Database;
  ADMIN_PASSWORD: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
}

const DEFAULT_PRIZES: Prize[] = [
  { label: "15% en jeans", weight: 30 },
  { label: "10% en chaquetas", weight: 25 },
  { label: "20% segunda prenda", weight: 20 },
  { label: "Accesorio gratis", weight: 15 },
  { label: "Premio sorpresa", weight: 10 },
];

export const PRIZE_LIMITS = {
  min: 2,
  max: 10,
  labelMax: 50,
  weightMax: 1000,
  // 280 KB de margen para que quepan ~10 imágenes en una sola fila JSON
  imageMax: 280_000,
  codeMax: 30,
};

const CODE_RE = /^[A-Z0-9_-]+$/;

export function normalizeEmailCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const cleaned = input.trim().toUpperCase();
  if (cleaned.length === 0) return ""; // vacío significa "sin código"
  if (cleaned.length > PRIZE_LIMITS.codeMax) return null;
  if (!CODE_RE.test(cleaned)) return null;
  return cleaned;
}

export async function getEmailCode(env: Env, wheel: WheelId): Promise<string> {
  const row = await env.DB.prepare(
    "SELECT value FROM settings WHERE key = ?"
  )
    .bind(`email_code_${wheel}`)
    .first<{ value: string }>();
  if (!row || typeof row.value !== "string") return "";
  return row.value.trim().toUpperCase();
}

const IMAGE_DATA_URL_RE = /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/;

export function normalizeWheel(input: unknown): WheelId | null {
  if (typeof input !== "string" && typeof input !== "number") return null;
  const s = String(input).trim();
  if (s === "2" || s === "3" || s === "4") return s;
  return null;
}

export async function getPrizes(env: Env, wheel: WheelId): Promise<Prize[]> {
  const row = await env.DB.prepare(
    "SELECT value FROM settings WHERE key = ?"
  )
    .bind(`prizes_${wheel}`)
    .first<{ value: string }>();
  if (!row) return DEFAULT_PRIZES;
  const parsed = safeParsePrizes(row.value);
  return parsed ?? DEFAULT_PRIZES;
}

export function safeParsePrizes(raw: unknown): Prize[] | null {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(value)) return null;
    const normalized: Prize[] = [];
    for (const item of value) {
      if (!item || typeof item !== "object") return null;
      const label = (item as Prize).label;
      const weight = (item as Prize).weight;
      const image = (item as Prize).image;
      if (typeof label !== "string" || typeof weight !== "number") return null;
      const trimmed = label.trim();
      if (
        trimmed.length === 0 ||
        trimmed.length > PRIZE_LIMITS.labelMax ||
        weight < 0 ||
        weight > PRIZE_LIMITS.weightMax ||
        !Number.isFinite(weight)
      ) {
        return null;
      }
      const prize: Prize = { label: trimmed, weight };
      if (typeof image === "string" && image.length > 0) {
        if (image.length > PRIZE_LIMITS.imageMax) return null;
        if (!IMAGE_DATA_URL_RE.test(image)) return null;
        prize.image = image;
      }
      const code = (item as Prize).code;
      if (typeof code === "string" && code.trim().length > 0) {
        const cleanCode = code.trim().toUpperCase();
        if (cleanCode.length > PRIZE_LIMITS.codeMax) return null;
        if (!CODE_RE.test(cleanCode)) return null;
        prize.code = cleanCode;
      }
      normalized.push(prize);
    }
    if (
      normalized.length < PRIZE_LIMITS.min ||
      normalized.length > PRIZE_LIMITS.max
    ) {
      return null;
    }
    if (normalized.reduce((s, p) => s + p.weight, 0) <= 0) return null;
    return normalized;
  } catch {
    return null;
  }
}

export function pickWeightedPrize(prizes: Prize[]): {
  prize: Prize;
  index: number;
} {
  const total = prizes.reduce((s, p) => s + p.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < prizes.length; i++) {
    if (r < prizes[i].weight) return { prize: prizes[i], index: i };
    r -= prizes[i].weight;
  }
  return { prize: prizes[0], index: 0 };
}

export function normalizeName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim().replace(/\s+/g, " ");
  if (trimmed.length < 2 || trimmed.length > 60) return null;
  return trimmed;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const cleaned = input.trim().toLowerCase();
  if (cleaned.length < 5 || cleaned.length > 254) return null;
  if (!EMAIL_RE.test(cleaned)) return null;
  return cleaned;
}

export function normalizePhone(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const digits = input.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  return digits;
}

export function normalizeId(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!/^[0-9a-f-]{36}$/i.test(trimmed)) return null;
  return trimmed;
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export function requireAdmin(request: Request, env: Env): Response | null {
  const auth = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${env.ADMIN_PASSWORD}`;
  if (!env.ADMIN_PASSWORD || auth !== expected) {
    return json({ error: "No autorizado" }, 401);
  }
  return null;
}
