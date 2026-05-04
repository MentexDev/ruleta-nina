import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import Brand from "../components/Brand";

interface Stored {
  nombre: string;
  premio: string;
  image: string | null;
}

const NINA_URL = "https://nina.com.co/";

function fireConfetti() {
  const duration = 1500;
  const end = Date.now() + duration;
  const colors = ["#ffffff", "#fafafa", "#d4d4d4", "#a3a3a3"];

  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 60,
      origin: { x: 0, y: 0.7 },
      colors,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 60,
      origin: { x: 1, y: 0.7 },
      colors,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();

  confetti({
    particleCount: 80,
    spread: 100,
    origin: { y: 0.5 },
    colors,
  });
}

export default function Result() {
  const navigate = useNavigate();
  const [data, setData] = useState<Stored | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("nina:result");
    if (!raw) {
      navigate("/", { replace: true });
      return;
    }
    try {
      const parsed = JSON.parse(raw) as Stored;
      setData(parsed);
      if (parsed.image) {
        // Pequeño delay para dejar que la pantalla se monte y luego soltar el confeti.
        setTimeout(fireConfetti, 200);
      }
    } catch {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  function handleDone() {
    sessionStorage.removeItem("nina:result");
    window.location.href = NINA_URL;
  }

  if (!data) return null;

  const firstName = data.nombre.split(" ")[0];

  return (
    <main className="screen screen--center">
      <Brand size="sm" tag={null} />

      <div className="confetti">🎉</div>
      <h1 className="title">¡Felicidades, {firstName}!</h1>
      <p className="subtitle">Ganaste:</p>

      {data.image && (
        <div className="prize-image">
          <img src={data.image} alt={data.premio} />
        </div>
      )}

      <div className="prize-card">
        <p className="prize-card__label">{data.premio}</p>
      </div>

      <p className="instruction">
        Pasa al stand para reclamar tu premio.
      </p>

      <button className="btn btn--primary btn--lg" onClick={handleDone}>
        Entendido
      </button>
    </main>
  );
}
