import { describe, expect, it } from 'vitest';
import { formatPrice, formatDate } from './formatPrice';
import { parseCsvText } from './csvUtils';

describe('formatPrice', () => {
  it('formats amounts in MAD currency', () => {
    const formatted = formatPrice(250);
    expect(formatted).toContain('MAD');
    expect(formatted).toContain('250');
  });

  it('handles null or invalid numbers safely', () => {
    expect(formatPrice(null)).toContain('MAD');
    expect(formatDate(null)).toBe('—');
  });
});

describe('parseCsvText', () => {
  it('parses quoted CSV fields correctly', () => {
    const csv = 'name,price,categoryName\n"Laptop Pro, 16",1499.99,Electronics\nBook,25,Books';
    const { headers, rows } = parseCsvText(csv);
    expect(headers).toEqual(['name', 'price', 'categoryName']);
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe('Laptop Pro, 16');
    expect(rows[1].price).toBe('25');
  });
});
