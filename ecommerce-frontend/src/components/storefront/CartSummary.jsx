import { formatPrice } from '../../utils/formatPrice';

const CartSummary = ({ subtotal, shippingCost = 0, freeShippingThreshold = 0, children }) => {
  const effectiveShipping =
    freeShippingThreshold > 0 && subtotal >= freeShippingThreshold ? 0 : Number(shippingCost || 0);
  const total = Number(subtotal || 0) + effectiveShipping;

  return (
    <div className="ef-card">
      <div className="ef-card-header">
        <h3 className="ef-card-title">Récapitulatif</h3>
      </div>
      <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
          <span className="text-muted">Sous-total</span>
          <strong>{formatPrice(subtotal)}</strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
          <span className="text-muted">Livraison</span>
          <span>{effectiveShipping === 0 ? 'Gratuite' : formatPrice(effectiveShipping)}</span>
        </div>

        {freeShippingThreshold > 0 && subtotal < freeShippingThreshold && shippingCost > 0 && (
          <div className="ef-alert ef-alert-info" style={{ fontSize: 12.5, padding: '8px 12px' }}>
            Livraison gratuite dès {formatPrice(freeShippingThreshold)} d&apos;achat.
          </div>
        )}

        <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '2px 0' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
          <strong>Total</strong>
          <strong style={{ color: 'var(--color-primary)' }}>{formatPrice(total)}</strong>
        </div>

        {children}
      </div>
    </div>
  );
};

export default CartSummary;
