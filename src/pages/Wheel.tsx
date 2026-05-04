import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import RouletteWheel, { rotationForPrize } from "../components/RouletteWheel";
import Brand from "../components/Brand";
import {
  fetchPrizes,
  play,
  WHEEL_LABELS,
  type Prize,
  type WheelId,
} from "../lib/api";

interface Stored {
  nombre: string;
  email: string;
  celular: string;
  wheel: WheelId;
}

const SPIN_MS = 5000;

export default function Wheel() {
  const navigate = useNavigate();
  const [participant, setParticipant] = useState<Stored | null>(null);
  const [prizes, setPrizes] = useState<Prize[] | null>(null);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const guardRef = useRef(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("nina:participant");
    if (!raw) {
      navigate("/", { replace: true });
      return;
    }
    try {
      setParticipant(JSON.parse(raw));
    } catch {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!participant) return;
    fetchPrizes(participant.wheel).then(({ ok, data }) => {
      if (ok && Array.isArray(data) && data.length > 0) {
        setPrizes(data);
      } else {
        setLoadError("No se pudieron cargar los premios.");
      }
    });
  }, [participant]);

  async function handleSpin() {
    if (!participant || !prizes || spinning || guardRef.current) return;
    guardRef.current = true;
    setError(null);
    setSpinning(true);

    const { ok, data } = await play(
      participant.nombre,
      participant.email,
      participant.celular,
      participant.wheel
    );

    if (!ok || !("prizeIndex" in data)) {
      setSpinning(false);
      guardRef.current = false;
      setError(data.error ?? "Error al girar la ruleta.");
      return;
    }

    const target = rotationForPrize(
      data.prizeIndex,
      data.totalPrizes,
      rotation
    );
    setRotation(target);

    setTimeout(() => {
      sessionStorage.setItem(
        "nina:result",
        JSON.stringify({
          nombre: data.nombre,
          premio: data.premio,
          image: data.image,
        })
      );
      sessionStorage.removeItem("nina:participant");
      navigate("/result", { replace: true });
    }, SPIN_MS + 200);
  }

  return (
    <main className="screen screen--center">
      <Brand size="sm" tag={null} />

      {participant && (
        <span className="badge">
          Ruleta · {WHEEL_LABELS[participant.wheel]}
        </span>
      )}

      <h1 className="title">
        {participant?.nombre ? `¡Hola, ${participant.nombre}!` : "¡Hola!"}
      </h1>
      <p className="subtitle">Toca el botón para girar la ruleta.</p>

      {loadError && <div className="alert alert--error">{loadError}</div>}

      {prizes && (
        <RouletteWheel
          prizes={prizes}
          rotation={rotation}
          spinning={spinning}
        />
      )}

      {error && <div className="alert alert--error">{error}</div>}

      <button
        className="btn btn--primary btn--lg"
        onClick={handleSpin}
        disabled={!prizes || spinning}
      >
        {spinning ? "Girando…" : "Girar ruleta"}
      </button>
    </main>
  );
}
