import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import productService from '../../services/productService';
import { useCart } from '../../hooks/useCart';
import { useSettings } from '../../hooks/useSettings';
import { useToast } from '../../hooks/useToast';
import CartSummary from '../../components/storefront/CartSummary';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import { formatPrice } from '../../utils/formatPrice';

const CartPage = () => {
  const { items, subtotal, updateQuantity, removeItem, syncProducts } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const toast = useToast();
  const syncedIdsRef = useRef('');

  // Synchronize live prices & stock quantities from backend
  useEffect(() => {
    const ids = items.map((item) => item.productId);
    const key = ids.join(',');
    if (!key || syncedIdsRef.current === key) return;
    syncedIdsRef.current = key;

    let active = true;
    Promise.all(ids.map((id) => productService.getProductById(id).catch(() => null))).then((results) => {
      if (!active) return;
      const freshMap = new Map();
      results.forEach((p) => {
        if (p) freshMap.set(p.id, p);
      });
      if (freshMap.size > 0) syncProducts(freshMap);
    });
    return () => {
      active = false;
    };
  }, [items, syncProducts]);

  const handleQty = (productId, nextQty) => {
    const res = updateQuantity(productId, nextQty);
    if (res && !res.ok && res.message) {
      toast.warning(res.message);
    }
  };

  if (items.length === 0) {
    return (
      <div className="ef-card">
        <EmptyState
          icon={ShoppingBag}
          title="Votre panier est vide"
          description="Parcourez notre catalogue pour ajouter des articles à votre panier."
          action={
            <Link to="/shop" className="ef-btn ef-btn-primary">
              Découvrir la boutique
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Panier d&apos;achat</h1>
          <p className="page-subtitle">Vérifiez les quantités avant de finaliser votre commande.</p>
        </div>
        <Link to="/shop" className="ef-btn ef-btn-secondary btn-sm">
          Continuer mes achats
        </Link>
      </div>

      <div className="grid-sidebar-split">
        <div className="ef-card" style={{ overflow: 'hidden' }}>
          <div className="ef-table-wrap">
            <table className="ef-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Prix unitaire</th>
                  <th>Quantité</th>
                  <th>Sous-total</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const stock = Number(item.product?.stockQuantity ?? 0);
                  const lineTotal = Number(item.product?.price ?? 0) * item.quantity;
                  return (
                    <tr key={item.productId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <ImageWithFallback
                            src={item.product?.imageUrl}
                            alt={item.product?.name}
                            style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover' }}
                          />
                          <div>
                            <Link to={`/products/${item.productId}`} style={{ fontWeight: 600 }}>
                              {item.product?.name}
                            </Link>
                            <div className="text-muted" style={{ fontSize: 12 }}>
                              Stock disponible : {stock}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{formatPrice(item.product?.price)}</td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--color-border-strong)', borderRadius: 8 }}>
                          <button
                            type="button"
                            className="ef-btn ef-btn-ghost ef-btn-sm"
                            onClick={() => handleQty(item.productId, item.quantity - 1)}
                            aria-label="Diminuer"
                          >
                            <Minus size={14} />
                          </button>
                          <span style={{ padding: '0 10px', fontWeight: 600 }}>{item.quantity}</span>
                          <button
                            type="button"
                            className="ef-btn ef-btn-ghost ef-btn-sm"
                            onClick={() => handleQty(item.productId, item.quantity + 1)}
                            disabled={item.quantity >= stock}
                            aria-label="Augmenter"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </td>
                      <td><strong>{formatPrice(lineTotal)}</strong></td>
                      <td className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Trash2}
                          onClick={() => removeItem(item.productId)}
                          style={{ color: 'var(--color-danger)' }}
                          aria-label="Retirer"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <CartSummary
            subtotal={subtotal}
            shippingCost={settings.shippingFee}
            freeShippingThreshold={settings.freeShippingThreshold}
          >
            <Button
              variant="primary"
              size="lg"
              block
              onClick={() => navigate('/checkout')}
            >
              Passer la commande <ArrowRight size={16} />
            </Button>
          </CartSummary>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
