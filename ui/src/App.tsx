import { useEffect, useState } from "react";

type Product = {
  product_id: string;
  product_name: string;
  brand_name: string;
  category: string;
  price: number;
  colour: string;
  size: string;
  deeplink: string;
  image_url: string;
  score: number;
  reasons: string[];
};

type Measurements = {
  bust_cm: number;
  waist_cm: number;
  hips_cm: number;
  height_cm: number;
  top_size: string;
  bottom_size: string;
};

type Preference = {
  dimension: string;
  value: string;
  points: number;
};

type Profile = {
  measurements: Measurements;
  preferences: Preference[];
};

// Form inputs are held as strings so partial entries like "-" don't get clobbered while typing
type FormMeasurements = Record<keyof Measurements, string>;
type FormPreference = { dimension: string; value: string; points: string };

const MEASUREMENT_FIELDS: { key: keyof Measurements; label: string }[] = [
  { key: "bust_cm", label: "Bust (cm)" },
  { key: "waist_cm", label: "Waist (cm)" },
  { key: "hips_cm", label: "Hips (cm)" },
  { key: "height_cm", label: "Height (cm)" },
  { key: "top_size", label: "Top size" },
  { key: "bottom_size", label: "Bottom size" },
];

const DIMENSIONS = ["waistline", "silhouette", "neckline", "sleeve", "length"];

const inputStyle = {
  width: "100%",
  padding: "6px 8px",
  border: "1px solid #ccc",
  borderRadius: 4,
  fontSize: 14,
  boxSizing: "border-box" as const,
};

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<string>("All");
  const [showProfile, setShowProfile] = useState(false);
  const [measurements, setMeasurements] = useState<FormMeasurements | null>(null);
  const [preferences, setPreferences] = useState<FormPreference[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string>("");

  function loadProducts() {
    fetch("http://localhost:3000/products")
      .then((res) => res.json())
      .then((data) => setProducts(data));
  }

  function applyProfile(data: Profile) {
    const m = data.measurements;
    setMeasurements({
      bust_cm: String(m.bust_cm),
      waist_cm: String(m.waist_cm),
      hips_cm: String(m.hips_cm),
      height_cm: String(m.height_cm),
      top_size: m.top_size,
      bottom_size: m.bottom_size,
    });
    setPreferences(data.preferences.map((p) => ({ ...p, points: String(p.points) })));
  }

  useEffect(() => {
    loadProducts();
    fetch("http://localhost:3000/profile")
      .then((res) => res.json())
      .then((data) => applyProfile(data));
  }, []);

  function saveProfile() {
    if (!measurements) return;

    const body: Profile = {
      measurements: {
        bust_cm: Number(measurements.bust_cm),
        waist_cm: Number(measurements.waist_cm),
        hips_cm: Number(measurements.hips_cm),
        height_cm: Number(measurements.height_cm),
        top_size: measurements.top_size,
        bottom_size: measurements.bottom_size,
      },
      preferences: preferences.map((p) => ({
        dimension: p.dimension,
        value: p.value,
        points: Math.min(10, Math.max(-99, Math.round(Number(p.points) || 0))),
      })),
    };

    setSaving(true);
    setStatus("");
    fetch("http://localhost:3000/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((res) => res.json().then((data) => {
        if (!res.ok) throw new Error(data.message ?? "Save failed");
        return data;
      }))
      .then((data) => {
        applyProfile(data);
        loadProducts();
        setStatus("Saved");
      })
      .catch((err) => setStatus(`Error: ${err.message}`))
      .finally(() => setSaving(false));
  }

  function updatePoints(index: number, points: string) {
    setPreferences((prev) => prev.map((p, i) => (i === index ? { ...p, points } : p)));
  }

  const categories = ["All", "Dresses", "Shorts", "Tops"];

  // Spec order first, then any other dimensions found in the data
  const dimensions = [
    ...DIMENSIONS,
    ...new Set(preferences.map((p) => p.dimension).filter((d) => !DIMENSIONS.includes(d))),
  ];

  const filtered = filter === "All"
    ? products
    : products.filter((p) => p.category === filter);

  return (
    <div style={{ fontFamily: "sans-serif", textAlign: "left" }}>
      <header style={{ borderBottom: "1px solid #e0e0e0" }}>
        <div style={{
          maxWidth: 800,
          margin: "0 auto",
          padding: "16px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}>
          <div>
            <h1 style={{ fontSize: 24, margin: 0 }}>Personal Stylist</h1>
            <p style={{ color: "#666", fontSize: 13, margin: "4px 0 0" }}>
              Ranked by how well each item suits you
            </p>
          </div>
          <button
            onClick={() => setShowProfile(true)}
            aria-pressed={showProfile}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              borderRadius: 6,
              border: `1px solid ${showProfile ? "#222" : "#ccc"}`,
              background: showProfile ? "#f2f2f2" : "transparent",
              color: "#222",
              fontWeight: showProfile ? 600 : 400,
              fontSize: 14,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 4-7 8-7s8 3 8 7" />
            </svg>
            My profile
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 800, margin: "0 auto", padding: 24 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
        {categories.map((cat) => {
          const active = !showProfile && filter === cat;
          return (
            <button
              key={cat}
              onClick={() => {
                setFilter(cat);
                setShowProfile(false);
              }}
              style={{
                padding: "8px 16px",
                borderRadius: 20,
                border: "1px solid #ccc",
                background: active ? "#222" : "#fff",
                color: active ? "#fff" : "#222",
                cursor: "pointer",
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {showProfile ? (
        <div style={{ border: "1px solid #e0e0e0", borderRadius: 8, padding: 16 }}>
          {!measurements ? (
            <p style={{ color: "#666" }}>Loading profile…</p>
          ) : (
            <>
              <h2 style={{ fontSize: 18, marginTop: 0 }}>Measurements</h2>
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                gap: 12,
                marginBottom: 24,
              }}>
                {MEASUREMENT_FIELDS.map(({ key, label }) => (
                  <label key={key} style={{ fontSize: 13, color: "#555" }}>
                    {label}
                    <input
                      type="number"
                      min={0}
                      value={measurements[key]}
                      onChange={(e) => setMeasurements({ ...measurements, [key]: e.target.value })}
                      style={{ ...inputStyle, marginTop: 4 }}
                    />
                  </label>
                ))}
              </div>

              <h2 style={{ fontSize: 18 }}>Scoring preferences</h2>
              <p style={{ color: "#666", fontSize: 13, marginTop: 0 }}>
                Points from -99 to 10. Items matching a -99 preference are hidden.
              </p>
              {dimensions.map((dim) => {
                const rows = preferences
                  .map((p, index) => ({ ...p, index }))
                  .filter((p) => p.dimension === dim);
                if (rows.length === 0) return null;
                return (
                  <div key={dim} style={{ marginBottom: 16 }}>
                    <h3 style={{ fontSize: 14, textTransform: "capitalize", margin: "0 0 6px" }}>{dim}</h3>
                    {rows.map((p) => (
                      <div
                        key={p.value}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "4px 0",
                          borderBottom: "1px solid #f0f0f0",
                        }}
                      >
                        <span style={{ fontSize: 14 }}>{p.value}</span>
                        <input
                          type="number"
                          min={-99}
                          max={10}
                          step={1}
                          value={p.points}
                          onChange={(e) => updatePoints(p.index, e.target.value)}
                          style={{ ...inputStyle, width: 80 }}
                        />
                      </div>
                    ))}
                  </div>
                );
              })}

              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 20,
                    border: "1px solid #222",
                    background: "#222",
                    color: "#fff",
                    cursor: saving ? "default" : "pointer",
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
                {status && (
                  <span style={{ fontSize: 13, color: status.startsWith("Error") ? "#c00" : "#2a7a2a" }}>
                    {status}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {filtered.map((p) => (
          <div
            key={p.product_id}
            style={{
              border: "1px solid #e0e0e0",
              borderRadius: 8,
              padding: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <h2 style={{ fontSize: 16, margin: 0 }}>{p.product_name}</h2>
                <span style={{
                  background: "#f0f9f0",
                  color: "#2a7a2a",
                  borderRadius: 12,
                  padding: "2px 8px",
                  fontSize: 12,
                  fontWeight: 600
                }}>
                  Score: {p.score}
                </span>
              </div>
              <p style={{ color: "#666", fontSize: 14, margin: "0 0 8px" }}>
                {p.brand_name} · {p.colour} · Size {p.size} · £{p.price}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
                {p.reasons.map((r, i) => (
                  <span key={i} style={{
                    background: "#f5f5f5",
                    borderRadius: 4,
                    padding: "2px 6px",
                    fontSize: 11,
                    color: "#555"
                  }}>
                    {r}
                  </span>
                ))}
              </div>
              <a
                href={p.deeplink}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: 13, color: "#0066cc" }}
              >
                View product →
              </a>
            </div>
          </div>
        ))}
      </div>
      )}
      </main>
    </div>
  );
}

export default App;