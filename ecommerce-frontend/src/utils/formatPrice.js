const madFormatter = new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export function formatPrice(amount) {
    const numeric = Number(amount ?? 0);
    if (Number.isNaN(numeric)) {
        return madFormatter.format(0);
    }
    return madFormatter.format(numeric);
}

export function formatDate(value, withTime = false) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return withTime
        ? date.toLocaleString('fr-MA', { dateStyle: 'medium', timeStyle: 'short' })
        : date.toLocaleDateString('fr-MA', { dateStyle: 'medium' });
}
