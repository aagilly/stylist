import { useCallback, useEffect, useState } from "react";
import type { Product } from "../types";
import { API_BASE_URL } from "../constants";

export function useProducts (){
    const [products, setProducts] = useState<Product[]> ([]); 

    const loadProducts = useCallback(() => {
    fetch(`${API_BASE_URL}/products`)
      .then((res) => res.json())
      .then((data) => setProducts(data));
  },[] ); 

  useEffect(() => {loadProducts()}, [loadProducts]);

  return{products, loadProducts};
}