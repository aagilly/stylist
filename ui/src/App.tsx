import { useState } from "react";
import ProductCard from "./components/ProductCard/ProductCard";
import ProfilePanel from "./components/ProfilePanel/ProfilePanel";
import { useProducts } from "./hooks/useProducts";
import { useProfile } from "./hooks/useProfile";
import { useCalculateStyle } from "./hooks/useCalculateStyle";



function App() {

  const [filter, setFilter] = useState<string>("All");
  const [showProfile, setShowProfile] = useState(false);
  const { products, loadProducts } = useProducts();
  const profile = useProfile(loadProducts);
  const calc = useCalculateStyle(profile);
  // A successful save makes the saved preferences the new baseline, so the calculation can no longer be discarded
  const saveProfile = () => profile.saveProfile(calc.clearPreCalcPreferences);
  const categories = ["All", "Dresses", "Shorts", "Tops"];
  const filtered = filter === "All"
    ? products
    : products.filter((p) => p.category === filter);
 
  return (
    <div style={{ fontFamily: "sans-serif", textAlign: "left" }}>
      <header style={{ background: "#D4EDAA", color: "#2c4a10", borderBottom: "1px solid #e0ddd4" }}>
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
            <h1 style={{ fontSize: 24, margin: 0, color: "#2c4a10" }}>Personal Stylist</h1>
            <p style={{ color: "#2c4a10", fontSize: 13, margin: "4px 0 0" }}>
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
              border: `1px solid ${showProfile ? "#2c4a10" : "rgba(44, 74, 16, 0.3)"}`,
              background: showProfile ? "#FAF8F2" : "transparent",
              color: "#2c4a10",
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
                border: `1px solid ${active ? "#D4EDAA" : "#ccc"}`,
                background: active ? "#D4EDAA" : "#fff",
                color: active ? "#2c4a10" : "#222",
                cursor: "pointer",
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {showProfile ? <ProfilePanel {...profile} {...calc} saveProfile={saveProfile} /> : (    
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {filtered.map((p) => (
          <ProductCard key={p.product_id} product={p} />
        ))}
        </div>
      )}
      </main>
    </div>
  );
}

export default App;