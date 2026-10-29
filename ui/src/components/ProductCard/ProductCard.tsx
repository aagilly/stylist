import type { Product } from "../../types";

function ProductCard({ product }: { product: Product }) {
  return (
    <div style={{ flex: 1 }}>
        <div
            key={product.product_id}
            style={{
                background: "#fff",
                border: "0.5px solid #e0ddd4",
                borderRadius: 12,
                padding: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexDirection: "column"
            }}
        >

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <h2 style={{ fontSize: 16, margin: 0 }}>{product.product_name}</h2>
                <span style={{
                    background: "#F5C2D8",
                    color: "#6a2a46",
                    borderRadius: 12,
                    padding: "2px 8px",
                    fontSize: 12,
                    fontWeight: 600
                }}>
                    Score: {product.score}
                </span>
        </div>
        <p style={{ color: "#666", fontSize: 14, margin: "0 0 8px" }}>
            {product.brand_name} · {product.colour} · Size {product.size} · £{product.price}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
            {product.reasons.map((r, i) => (
            <span key={i} style={{
                background: "#D4EDAA",
                borderRadius: 4,
                padding: "2px 6px",
                fontSize: 11,
                color: "#3a5a1a"
            }}>
                {r}
            </span>
            ))}
        </div>
        <a  href={product.deeplink}
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: 13, color: "#6a2a46" }}
        >
            View product →
        </a>
    </div>
    </div>);
}
export default ProductCard;