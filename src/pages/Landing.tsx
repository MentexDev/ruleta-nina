import { FormEvent, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Brand from "../components/Brand";
import { WHEEL_LABELS, WHEELS, type WheelId } from "../lib/api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function parseWheel(value: string | null): WheelId | null {
  if (!value) return null;
  return (WHEELS as string[]).includes(value) ? (value as WheelId) : null;
}

export default function Landing() {
  const [params] = useSearchParams();
  const wheel = parseWheel(params.get("w"));

  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [celular, setCelular] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  if (!wheel) {
    return (
      <main className="screen screen--center">
        <Brand />
        <h1 className="title">Escanea el QR del stand</h1>
        <p className="subtitle">
          Para participar usa uno de los códigos QR disponibles según la
          cantidad de prendas que compraste.
        </p>
        <a className="btn btn--primary" href="https://nina.com.co/">
          Ir a NINA
        </a>
      </main>
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanName = nombre.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = celular.replace(/\D/g, "");

    if (cleanName.length < 2) {
      setError("Ingresa tu nombre completo.");
      return;
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    if (cleanPhone.length < 7) {
      setError("Ingresa un número de celular válido.");
      return;
    }

    sessionStorage.setItem(
      "nina:participant",
      JSON.stringify({
        nombre: cleanName,
        email: cleanEmail,
        celular: cleanPhone,
        wheel,
      })
    );
    navigate(`/play?w=${wheel}`);
  }

  return (
    <main className="screen screen--center">
      <Brand />

      <span className="badge">Ruleta · {WHEEL_LABELS[wheel]}</span>
      <h1 className="title">Gira la ruleta y gana</h1>
      <p className="subtitle">Completa tus datos para participar.</p>

      <form className="card form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Nombre</span>
          <input
            type="text"
            inputMode="text"
            autoComplete="name"
            placeholder="Tu nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={60}
            required
          />
        </label>

        <label className="field">
          <span>Correo electrónico</span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
            required
          />
        </label>

        <label className="field">
          <span>Celular</span>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="3001234567"
            value={celular}
            onChange={(e) => setCelular(e.target.value)}
            maxLength={15}
            required
          />
        </label>

        {error && <div className="alert alert--error">{error}</div>}

        <button type="submit" className="btn btn--primary">
          Participar
        </button>
      </form>

      <p className="footer-note">
        Al participar aceptas los Términos y Condiciones y autorizas a NINA a
        tratar tus datos personales (nombre, correo y celular) para la entrega
        del premio y para el envío de comunicaciones comerciales y de
        marketing, conforme a la Ley 1581 de 2012 de Protección de Datos.
      </p>
    </main>
  );
}
