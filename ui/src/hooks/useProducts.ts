import { useCallback, useEffect, useState } from "react";
import type { Product } from "../types";

export function useProducts (){
    const [products, setProducts] = useState<Product[]> ([]); 

    const loadProducts = useCallback(() => {
    fetch("http://localhost:3000/products")
      .then((res) => res.json())
      .then((data) => setProducts(data));
  },[] ); 

  useEffect(() => {loadProducts()}, [loadProducts]);

  return{products, loadProducts};
}