import type { Env } from "./utils";

const NINA_LOGO_URL =
  "https://cdn.shopify.com/s/files/1/0711/0259/5285/files/image_53.png?v=1774554680";
const NINA_SITE = "https://nina.com.co/";

interface EmailArgs {
  to: string;
  nombre: string;
  code?: string;
}

/**
 * Envía un correo de agradecimiento al participante con su código de
 * descuento (si la ruleta lo tiene configurado). Sale silenciosamente
 * si no hay RESEND_API_KEY o EMAIL_FROM configurados.
 */
export async function sendParticipationEmail(
  env: Env,
  args: EmailArgs
): Promise<void> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return;
  }

  const subject = subjectFor(args.code);
  const html = renderHtml(args);
  const text = renderText(args);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [args.to],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("Resend error", res.status, body);
    }
  } catch (err) {
    console.error("Resend fetch failed", err);
  }
}

/* ─── Plantillas ─────────────────────────────────────────── */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function subjectFor(code?: string): string {
  return code
    ? `Tu código de descuento NINA: ${code}`
    : `Gracias por participar en NINA`;
}

function renderHtml({ nombre, code }: Omit<EmailArgs, "to">): string {
  const firstName = escapeHtml(nombre.split(" ")[0] || nombre);
  const safeCode = code ? escapeHtml(code) : null;

  const codeBlock = safeCode
    ? `
        <p style="margin:0 0 8px;font-size:13px;color:#777;text-transform:uppercase;letter-spacing:0.12em;font-weight:700;">Tu código de descuento</p>
        <div style="background:#0a0a0a;color:#ffffff;border-radius:14px;padding:24px 16px;font-family:ui-monospace,'SF Mono','Roboto Mono',Menlo,Consolas,monospace;font-weight:900;font-size:30px;letter-spacing:0.18em;text-align:center;">${safeCode}</div>
        <p style="margin:14px 0 0;font-size:14px;color:#444;line-height:1.55;">
          Úsalo al hacer tu compra en
          <a href="${NINA_SITE}" style="color:#0a0a0a;font-weight:700;text-decoration:underline;">nina.com.co</a>.
        </p>
      `
    : `
        <p style="margin:0;font-size:15px;color:#444;line-height:1.55;">
          Gracias por ser parte de la comunidad NINA. Te esperamos pronto.
        </p>
      `;

  const ctaLabel = safeCode ? "Comprar en NINA" : "Visitar nina.com.co";

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(subjectFor(code))}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f4f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,Arial,sans-serif;color:#0a0a0a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f4;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.08);">
            <!-- Header -->
            <tr>
              <td style="background:#0a0a0a;padding:28px 24px;text-align:center;">
                <img src="${NINA_LOGO_URL}" alt="NINA" width="120" style="display:inline-block;height:auto;filter:brightness(0) invert(1);" />
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td style="padding:32px 28px 28px;">
                <p style="margin:0 0 6px;font-size:13px;color:#777;text-transform:uppercase;letter-spacing:0.14em;font-weight:700;">¡Hola, ${firstName}!</p>
                <h1 style="margin:0 0 18px;font-size:26px;line-height:1.15;font-weight:900;color:#0a0a0a;">Gracias por participar</h1>
                <p style="margin:0 0 24px;font-size:15px;color:#444;line-height:1.55;">
                  Como detalle por participar en la ruleta, te dejamos un beneficio exclusivo en
                  <a href="${NINA_SITE}" style="color:#0a0a0a;font-weight:700;">nina.com.co</a>.
                </p>
                ${codeBlock}
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px auto 4px;">
                  <tr>
                    <td style="border-radius:999px;background:#0a0a0a;">
                      <a href="${NINA_SITE}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:800;font-size:15px;letter-spacing:0.04em;">${ctaLabel}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td style="padding:18px 28px 28px;border-top:1px solid #eee;">
                <p style="margin:0;font-size:11px;color:#999;line-height:1.55;text-align:center;">
                  Recibes este correo porque participaste en la ruleta de NINA y autorizaste el uso de tus datos para la entrega del premio y comunicaciones comerciales (Ley 1581 de 2012).
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderText({ nombre, code }: Omit<EmailArgs, "to">): string {
  const firstName = nombre.split(" ")[0] || nombre;
  const lines = [
    `¡Hola, ${firstName}!`,
    "",
    "Gracias por participar en la ruleta NINA.",
    "",
  ];
  if (code) {
    lines.push(`Tu código de descuento: ${code}`);
    lines.push(`Úsalo al hacer tu compra en ${NINA_SITE}`);
  } else {
    lines.push(`Visítanos en ${NINA_SITE}`);
  }
  lines.push("");
  lines.push("— Equipo NINA");
  return lines.join("\n");
}
