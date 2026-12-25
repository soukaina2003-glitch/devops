import { useState, useEffect, useCallback, useMemo } from 'react';
import { CartContext } from './contexts';

const CART_STORAGE_KEY = 'cart';

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback(
    (product, quantity = 1) => {
      const stock = Number(product.stockQuantity ?? 0);
      if (stock <= 0) {
        return { ok: false, message: 'Ce produit est en rupture de stock.' };
      }

      const existing = items.find((item) => item.productId === product.id);
      const nextQty = (existing ? existing.quantity : 0) + quantity;
      if (nextQty > stock) {
        return { ok: false, message: `Stock insuffisant : seulement ${stock} unité(s) disponible(s).` };
      }

      setItems((current) => {
        const found = current.find((item) => item.productId === product.id);
        if (found) {
          return current.map((item) =>
            item.productId === product.id ? { ...item, quantity: item.quantity + quantity, product } : item
          );
        }
        return [...current, { productId: product.id, quantity, product }];
      });

      return { ok: true, message: 'Produit ajouté au panier.' };
    },
    [items]
  );

  const updateQuantity = useCallback(
    (productId, quantity) => {
      if (!Number.isInteger(quantity)) return { ok: false };
      if (quantity < 1) {
        setItems((current) => current.filter((item) => item.productId !== productId));
        return { ok: true };
      }

      const existing = items.find((item) => item.productId === productId);
      const stock = Number(existing?.product?.stockQuantity ?? 0);
      if (existing && quantity > stock) {
        return { ok: false, message: `Stock maximum disponible : ${stock} unité(s).` };
      }

      setItems((current) =>
        current.map((item) => (item.productId === productId ? { ...item, quantity } : item))
      );
      return { ok: true };
    },
    [items]
  );

  const removeItem = useCallback((productId) => {
    setItems((current) => current.filter((item) => item.productId !== productId));
  }, []);

  const syncProducts = useCallback((freshProductsMap) => {
    setItems((current) =>
      current.map((item) => {
        const fresh = freshProductsMap.get(item.productId);
        return fresh ? { ...item, product: fresh } : item;
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.product?.price ?? 0) * item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      addItem,
      updateQuantity,
      removeItem,
      syncProducts,
      clearCart,
    }),
    [items, itemCount, subtotal, addItem, updateQuantity, removeItem, syncProducts, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export default CartProvider;
