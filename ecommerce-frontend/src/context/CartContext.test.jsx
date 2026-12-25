import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CartProvider } from './CartContext';
import { useCart } from '../hooks/useCart';

const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;

describe('CartContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds items and respects available stock limits', () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    const product = { id: 10, name: 'Headphones', price: 200, stockQuantity: 2 };

    act(() => {
      const r1 = result.current.addItem(product, 1);
      expect(r1.ok).toBe(true);
    });
    expect(result.current.itemCount).toBe(1);
    expect(result.current.subtotal).toBe(200);

    act(() => {
      const r2 = result.current.addItem(product, 2);
      expect(r2.ok).toBe(false);
    });
    expect(result.current.itemCount).toBe(1);
  });
});
