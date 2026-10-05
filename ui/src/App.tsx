import { useEffect, useState } from "react";

type Product = {
  product_id: string;
  product_name: string;
  brand_name: string;
  category: string;
  price: number;
  currency: string;
  deeplink: string;
  image_url: string;
  description: string;
  colour: string;
  size: string;
  in_stock: number;
};

function App() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetch("http://localhost:3000/products")
      .then((res) => res.json())
      .then((data) => setProducts(data));
  }, []);

  return (
    <div>
      <h1>Personal Stylist</h1>
      {products.map((p) => (
        <div key={p.product_id}>
          <h2>{p.product_name}</h2>
          <p>{p.brand_name} — £{p.price}</p>
          <p>{p.description}</p>
          <a href={p.deeplink}>View product</a>
        </div>
      ))}
    </div>
  );
}

export default App;