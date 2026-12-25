import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ProductCard from './storefront/ProductCard';

const product = {
  id: 1,
  name: 'Test Product',
  description: 'A product for testing',
  price: 199.5,
  stockQuantity: 5,
  lowStockThreshold: 10,
  imageUrl: '/product.jpg',
  categoryName: 'Books',
};

describe('ProductCard', () => {
  it('shows product details, MAD price, and low-stock status', () => {
    render(
      <MemoryRouter>
        <ProductCard product={product} onAddToCart={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Test Product' })).toBeInTheDocument();
    expect(screen.getByText(/MAD/)).toBeInTheDocument();
    expect(screen.getByText('Books')).toBeInTheDocument();
    expect(screen.getByText('Low Stock')).toBeInTheDocument();
  });

  it('adds an in-stock product to the cart', () => {
    const onAddToCart = vi.fn();
    render(
      <MemoryRouter>
        <ProductCard product={product} onAddToCart={onAddToCart} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }));

    expect(onAddToCart).toHaveBeenCalledWith(product);
  });

  it('disables adding an out-of-stock product', () => {
    render(
      <MemoryRouter>
        <ProductCard
          product={{ ...product, stockQuantity: 0 }}
          onAddToCart={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Out of Stock' })).toBeDisabled();
  });
});
