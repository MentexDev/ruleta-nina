import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Brand from "../components/Brand";
import { compressImage } from "../lib/image";
import {
  deleteParticipant,
  fetchAdminPrizes,
  fetchParticipants,
  fetchStats,
  redeemById,
  saveAdminPrizes,
  WHEEL_LABELS,
  WHEELS,
  type Participant,
  type Prize,
  type PrizeLimits,
  type Stats,
  type WheelId,
} from "../lib/api";

const STORAGE_KEY = "nina:admin-pwd";

type Tab = "participants" | "prizes";

export default function Admin() {
  const [password, setPassword] = useState<string>(() => {
    return sessionStorage.getItem(STORAGE_KEY) ?? "";
  });
  const [authed, setAuthed] = useState<boolean>(() => {
    return Boolean(sessionStorage.getItem(STORAGE_KEY));
  });

  if (!authed) {
    return (
      <Login
        onSuccess={(pwd) => {
          sessionStorage.setItem(STORAGE_KEY, pwd);
          setPassword(pwd);
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <Panel
      password={password}
      onLogout={() => {
        sessionStorage.removeItem(STORAGE_KEY);
        setPassword("");
        setAuthed(false);
      }}
    />
  );
}

function Login({ onSuccess }: { onSuccess: (pwd: string) => void }) {
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pwd) return;
    setLoading(true);
    setErr(null);
    const res = await fetchStats(pwd);
    setLoading(false);
    if (res.status === 401) {
      setErr("Contraseña incorrecta.");
      return;
    }
    if (!res.ok) {
      setErr("Error al iniciar sesión.");
      return;
    }
    onSuccess(pwd);
  }

  return (
    <main className="screen screen--center">
      <Brand size="sm" tag="Panel staff" />
      <h1 className="title">Acceso interno</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            autoFocus
            required
          />
        </label>
        {err && <div className="alert alert--error">{err}</div>}
        <button className="btn btn--primary" disabled={loading}>
          {loading ? "Verificando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}

function Panel({
  password,
  onLogout,
}: {
  password: string;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<Tab>("participants");
  const [stats, setStats] = useState<Stats | null>(null);

  async function loadStats() {
    const { ok, status, data } = await fetchStats(password);
    if (status === 401) {
      onLogout();
      return;
    }
    if (ok && "total" in data) setStats(data);
  }

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <main className="screen admin">
      <header className="admin-header">
        <Brand size="sm" tag="Panel staff" />
        <button className="btn btn--ghost" onClick={onLogout}>
          Salir
        </button>
      </header>

      {stats && (
        <section className="stats">
          <div className="stat">
            <span className="stat__num">{stats.total}</span>
            <span className="stat__label">Participantes</span>
          </div>
          <div className="stat">
            <span className="stat__num">{stats.redimidos}</span>
            <span className="stat__label">Redimidos</span>
          </div>
          <div className="stat">
            <span className="stat__num">{stats.pendientes}</span>
            <span className="stat__label">Pendientes</span>
          </div>
        </section>
      )}

      <nav className="tabs tabs--2">
        <button
          className={"tab " + (tab === "participants" ? "tab--active" : "")}
          onClick={() => setTab("participants")}
        >
          Participantes
        </button>
        <button
          className={"tab " + (tab === "prizes" ? "tab--active" : "")}
          onClick={() => setTab("prizes")}
        >
          Premios
        </button>
      </nav>

      {tab === "participants" && (
        <ParticipantsTab
          password={password}
          onUnauth={onLogout}
          onChange={loadStats}
        />
      )}
      {tab === "prizes" && (
        <PrizesTab password={password} onUnauth={onLogout} />
      )}
    </main>
  );
}

/* ─── Tab: Participantes ─────────────────────────────────── */

function ParticipantsTab({
  password,
  onUnauth,
  onChange,
}: {
  password: string;
  onUnauth: () => void;
  onChange: () => void;
}) {
  const [items, setItems] = useState<Participant[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pendiente" | "redimido">("all");
  const [wheelFilter, setWheelFilter] = useState<"all" | WheelId>("all");
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    const { ok, status, data } = await fetchParticipants(password);
    setLoading(false);
    if (status === 401) {
      onUnauth();
      return;
    }
    if (!ok || !Array.isArray(data.participants)) {
      setError(data.error ?? "Error cargando participantes.");
      return;
    }
    setItems(data.participants);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRedeem(id: string) {
    setRedeemingId(id);
    const { ok, status, data } = await redeemById(id, password);
    setRedeemingId(null);
    if (status === 401) {
      onUnauth();
      return;
    }
    if (!ok) {
      alert(data.error ?? "Error al redimir.");
      return;
    }
    setItems((prev) =>
      prev
        ? prev.map((p) => (p.id === id ? { ...p, estado: "redimido" } : p))
        : prev
    );
    onChange();
  }

  async function handleDelete(p: Participant) {
    const ok = window.confirm(
      `¿Eliminar a ${p.nombre} (${p.email})?\nEsta acción no se puede deshacer.`
    );
    if (!ok) return;
    setDeletingId(p.id);
    const res = await deleteParticipant(p.id, password);
    setDeletingId(null);
    if (res.status === 401) {
      onUnauth();
      return;
    }
    if (!res.ok) {
      alert(res.data.error ?? "Error al eliminar.");
      return;
    }
    setItems((prev) => (prev ? prev.filter((x) => x.id !== p.id) : prev));
    onChange();
  }

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      if (filter !== "all" && p.estado !== filter) return false;
      if (wheelFilter !== "all" && p.wheel !== wheelFilter) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.celular.includes(q) ||
        p.premio.toLowerCase().includes(q)
      );
    });
  }, [items, query, filter, wheelFilter]);

  function exportCSV() {
    if (!items) return;
    const header = [
      "fecha",
      "nombre",
      "email",
      "celular",
      "wheel",
      "premio",
      "estado",
    ];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = items.map((p) =>
      header
        .map((k) =>
          escape(
            String((p as unknown as Record<string, unknown>)[k] ?? "")
          )
        )
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `participantes-nina-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="participants">
      <div className="participants__toolbar">
        <input
          className="participants__search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre, correo, celular o premio…"
          spellCheck={false}
        />
        <select
          className="participants__select"
          value={wheelFilter}
          onChange={(e) =>
            setWheelFilter(e.target.value as "all" | WheelId)
          }
        >
          <option value="all">Todas las ruletas</option>
          {WHEELS.map((w) => (
            <option key={w} value={w}>
              {WHEEL_LABELS[w]}
            </option>
          ))}
        </select>
        <select
          className="participants__select"
          value={filter}
          onChange={(e) =>
            setFilter(e.target.value as "all" | "pendiente" | "redimido")
          }
        >
          <option value="all">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="redimido">Redimidos</option>
        </select>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={load}
          disabled={loading}
        >
          {loading ? "Cargando…" : "Actualizar"}
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={exportCSV}
          disabled={!items || items.length === 0}
        >
          Exportar CSV
        </button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {!error && items && (
        <p className="participants__count">
          {filtered.length} de {items.length}{" "}
          {items.length === 1 ? "participante" : "participantes"}
        </p>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Celular</th>
              <th>Ruleta</th>
              <th>Premio</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && !items && (
              <tr>
                <td colSpan={8} className="table__empty">
                  Cargando…
                </td>
              </tr>
            )}
            {!loading && items && filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="table__empty">
                  Sin resultados.
                </td>
              </tr>
            )}
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="table__date">
                  {new Date(p.fecha + "Z").toLocaleString("es-CO", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td>{p.nombre}</td>
                <td className="table__email">{p.email}</td>
                <td>{p.celular}</td>
                <td>{WHEEL_LABELS[p.wheel]}</td>
                <td>{p.premio}</td>
                <td>
                  <span
                    className={
                      "pill " +
                      (p.estado === "redimido" ? "pill--done" : "pill--pending")
                    }
                  >
                    {p.estado}
                  </span>
                </td>
                <td className="table__actions">
                  {p.estado === "pendiente" && (
                    <button
                      type="button"
                      className="btn btn--success btn--sm"
                      onClick={() => handleRedeem(p.id)}
                      disabled={redeemingId === p.id}
                    >
                      {redeemingId === p.id ? "…" : "Redimir"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    onClick={() => handleDelete(p)}
                    disabled={deletingId === p.id}
                    title="Eliminar participante"
                    aria-label="Eliminar participante"
                  >
                    {deletingId === p.id ? "…" : "✕"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── Tab: Premios ───────────────────────────────────────── */

const EMPTY_ROW: Prize = { label: "", weight: 0 };

function PrizesTab({
  password,
  onUnauth,
}: {
  password: string;
  onUnauth: () => void;
}) {
  const [wheel, setWheel] = useState<WheelId>("2");
  const [rows, setRows] = useState<Prize[]>([]);
  const [emailCode, setEmailCode] = useState<string>("");
  const [limits, setLimits] = useState<PrizeLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load(target: WheelId) {
    setLoading(true);
    setError(null);
    setMessage(null);
    const { ok, status, data } = await fetchAdminPrizes(target, password);
    setLoading(false);
    if (status === 401) {
      onUnauth();
      return;
    }
    if (ok && Array.isArray(data.prizes)) {
      setRows(data.prizes);
      setEmailCode(data.emailCode ?? "");
      setLimits(data.limits);
    } else {
      setError(data.error ?? "Error cargando premios.");
    }
  }

  useEffect(() => {
    load(wheel);
  }, [wheel]);

  function updateRow(i: number, patch: Partial<Prize>) {
    setRows((prev) => prev.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }

  function addRow() {
    if (limits && rows.length >= limits.max) return;
    setRows((prev) => [...prev, { ...EMPTY_ROW }]);
  }

  function removeRow(i: number) {
    setRows((prev) => prev.filter((_, idx) => idx !== i));
  }

  function moveRow(i: number, dir: -1 | 1) {
    setRows((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function handleImageChange(i: number, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await compressImage(file);
      updateRow(i, { image: dataUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error procesando imagen.");
    }
  }

  function clearImage(i: number) {
    updateRow(i, { image: undefined });
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setMessage(null);

    const cleaned: Prize[] = rows.map((r) => {
      const out: Prize = {
        label: r.label.trim(),
        weight: Number.isFinite(r.weight) ? Number(r.weight) : 0,
      };
      if (r.image) out.image = r.image;
      return out;
    });

    const cleanCode = emailCode.trim().toUpperCase();

    const { ok, status, data } = await saveAdminPrizes(
      wheel,
      cleaned,
      cleanCode,
      password
    );
    setSaving(false);
    if (status === 401) {
      onUnauth();
      return;
    }
    if (!ok) {
      setError(data.error ?? "Error al guardar.");
      return;
    }
    if (data.prizes) setRows(data.prizes);
    if (typeof data.emailCode === "string") setEmailCode(data.emailCode);
    setMessage("Premios actualizados.");
  }

  if (loading) return <div className="card">Cargando premios…</div>;

  const totalWeight = rows.reduce(
    (s, r) => s + (Number.isFinite(r.weight) ? Number(r.weight) : 0),
    0
  );

  return (
    <div className="card prizes-editor">
      <div className="wheel-picker">
        <span className="wheel-picker__label">Editando ruleta:</span>
        <div className="wheel-picker__buttons">
          {WHEELS.map((w) => (
            <button
              key={w}
              type="button"
              className={
                "wheel-pill " + (wheel === w ? "wheel-pill--active" : "")
              }
              onClick={() => setWheel(w)}
            >
              {WHEEL_LABELS[w]}
            </button>
          ))}
        </div>
      </div>

      <div className="email-code">
        <label className="email-code__label">
          <span>Código de descuento del correo</span>
          <input
            type="text"
            value={emailCode}
            onChange={(e) =>
              setEmailCode(e.target.value.toUpperCase().replace(/\s+/g, ""))
            }
            placeholder="WEINYNINA"
            maxLength={limits?.codeMax ?? 30}
            spellCheck={false}
            autoCapitalize="characters"
          />
        </label>
        <p className="email-code__hint">
          Este código se envía por correo a <strong>todos</strong> los que
          giren esta ruleta, sin importar el premio que les toque. El premio
          de la ruleta se reclama físicamente en el stand. Déjalo vacío para
          enviar solo un agradecimiento sin código.
        </p>
      </div>

      <p className="prizes-editor__hint">
        Mínimo {limits?.min ?? 2}, máximo {limits?.max ?? 10} premios. La
        probabilidad de cada premio es <code>peso / suma_de_pesos</code>. Los
        premios con imagen muestran la foto al ganador y disparan confeti.
      </p>

      <div className="prizes-list">
        {rows.map((row, i) => {
          const pct =
            totalWeight > 0
              ? ((Number(row.weight) / totalWeight) * 100).toFixed(1)
              : "0.0";
          return (
            <div key={i} className="prize-row">
              <div className="prize-row__top">
                <span className="prize-row__index">{i + 1}</span>
                <input
                  className="prize-row__label"
                  type="text"
                  value={row.label}
                  onChange={(e) => updateRow(i, { label: e.target.value })}
                  placeholder="Nombre del premio"
                  maxLength={limits?.labelMax ?? 50}
                />
              </div>
              <div className="prize-row__bottom">
                <label className="prize-row__weight-wrap">
                  <span>Peso</span>
                  <input
                    className="prize-row__weight"
                    type="number"
                    min={0}
                    max={limits?.weightMax ?? 1000}
                    value={row.weight}
                    onChange={(e) =>
                      updateRow(i, { weight: Number(e.target.value) })
                    }
                  />
                </label>
                <span className="prize-row__pct">{pct}%</span>
                <div className="prize-row__actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => moveRow(i, -1)}
                    disabled={i === 0}
                    aria-label="Subir"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => moveRow(i, 1)}
                    disabled={i === rows.length - 1}
                    aria-label="Bajar"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    onClick={() => removeRow(i)}
                    aria-label="Eliminar"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="prize-row__image">
                {row.image ? (
                  <>
                    <img
                      className="prize-row__thumb"
                      src={row.image}
                      alt={row.label}
                    />
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => clearImage(i)}
                    >
                      Quitar imagen
                    </button>
                  </>
                ) : (
                  <label className="upload-btn">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleImageChange(i, e)}
                    />
                    <span>+ Subir imagen</span>
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {limits && rows.length < limits.max && (
        <button type="button" className="btn btn--ghost" onClick={addRow}>
          + Añadir premio ({rows.length}/{limits.max})
        </button>
      )}

      {error && <div className="alert alert--error">{error}</div>}
      {message && <div className="alert alert--success">{message}</div>}

      <button
        className="btn btn--primary btn--lg"
        onClick={handleSave}
        disabled={saving}
      >
        {saving ? "Guardando…" : `Guardar ruleta de ${WHEEL_LABELS[wheel]}`}
      </button>
    </div>
  );
}
