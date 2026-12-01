import { useEffect, useState } from 'react';
import { api } from './api.js';
import { isListed } from '../../shared/shop.js';

// One request per page load, shared by every component that needs the catalogue
let request = null;

export function useProducts() {
  const [state, setState] = useState({ products: [], loading: true, error: null });

  useEffect(() => {
    let alive = true;
    request = request || api('/products')
      .then((list) => {
        if (!Array.isArray(list)) throw new Error('API_UNAVAILABLE');
        return list;
      })
      .catch((err) => { request = null; throw err; });
    request
      .then((products) => alive && setState({ products, loading: false, error: null }))
      .catch((error) => alive && setState({ products: [], loading: false, error }));
    return () => { alive = false; };
  }, []);

  // `products`: what the shop lists; `all`: also the unlisted test piece (product page and cart)
  return { ...state, products: state.products.filter(isListed), all: state.products };
}
