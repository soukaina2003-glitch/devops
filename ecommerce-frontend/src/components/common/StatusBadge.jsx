const STATUS_STYLES = {
  // Orders
  PENDING: { label: 'En attente', tone: 'warning' },
  CONFIRMED: { label: 'Confirmée', tone: 'info' },
  PROCESSING: { label: 'En traitement', tone: 'primary' },
  SHIPPED: { label: 'Expédiée', tone: 'info' },
  DELIVERED: { label: 'Livrée', tone: 'success' },
  CANCELLED: { label: 'Annulée', tone: 'danger' },

  // Payments
  SUCCESS: { label: 'Payé', tone: 'success' },
  FAILED: { label: 'Échoué', tone: 'danger' },
  REFUNDED: { label: 'Remboursé', tone: 'neutral' },

  // Stock
  IN_STOCK: { label: 'En stock', tone: 'success' },
  LOW_STOCK: { label: 'Stock faible', tone: 'warning' },
  OUT_OF_STOCK: { label: 'Rupture', tone: 'danger' },

  // Stock movements
  STOCK_IN: { label: 'Entrée (IN)', tone: 'success' },
  STOCK_OUT: { label: 'Sortie (OUT)', tone: 'warning' },
  ADJUSTMENT: { label: 'Ajustement', tone: 'info' },
  SALE: { label: 'Vente', tone: 'primary' },
  RETURN: { label: 'Retour', tone: 'neutral' },

  // Generic
  ACTIVE: { label: 'Actif', tone: 'success' },
  INACTIVE: { label: 'Inactif', tone: 'neutral' },
  APPROVED: { label: 'Approuvé', tone: 'success' },
  HIDDEN: { label: 'Masqué', tone: 'neutral' },
};

const StatusBadge = ({ status, label }) => {
  const key = String(status || '').toUpperCase();
  const cfg = STATUS_STYLES[key] || { label: status || '—', tone: 'neutral' };
  return <span className={`ef-badge ef-badge-${cfg.tone}`}>{label || cfg.label}</span>;
};

export default StatusBadge;
