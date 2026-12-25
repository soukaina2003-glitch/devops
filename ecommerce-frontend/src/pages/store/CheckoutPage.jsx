import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import orderService from '../../services/orderService';
import userService from '../../services/userService';
import { useCart } from '../../hooks/useCart';
import { useSettings } from '../../hooks/useSettings';
import { useToast } from '../../hooks/useToast';
import CartSummary from '../../components/storefront/CartSummary';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { formatPrice } from '../../utils/formatPrice';

const CheckoutPage = () => {
  const { items, subtotal, clearCart } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    shippingName: '',
    shippingPhone: '',
    shippingAddress: '',
    shippingCity: '',
    shippingPostalCode: '',
    notes: '',
    paymentMethod: 'CASH_ON_DELIVERY',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    userService
      .getProfile()
      .then((profile) => {
        setForm((prev) => ({
          ...prev,
          shippingName: prev.shippingName || profile.fullName || profile.username || '',
          shippingPhone: prev.shippingPhone || profile.phone || '',
          shippingAddress: prev.shippingAddress || profile.address || '',
          shippingCity: prev.shippingCity || profile.city || '',
          shippingPostalCode: prev.shippingPostalCode || profile.postalCode || '',
        }));
      })
      .catch(() => {});
  }, []);

  const validate = () => {
    const errs = {};
    if (!form.shippingName.trim()) errs.shippingName = 'Le nom du destinataire est requis.';
    if (!form.shippingPhone.trim()) errs.shippingPhone = 'Le numéro de téléphone est requis.';
    if (!form.shippingAddress.trim()) errs.shippingAddress = "L'adresse de livraison est requise.";
    if (!form.shippingCity.trim()) errs.shippingCity = 'La ville est requise.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const order = await orderService.placeOrder({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        paymentMethod: form.paymentMethod,
        shippingName: form.shippingName.trim(),
        shippingPhone: form.shippingPhone.trim(),
        shippingAddress: form.shippingAddress.trim(),
        shippingCity: form.shippingCity.trim(),
        shippingPostalCode: form.shippingPostalCode.trim(),
        notes: form.notes.trim(),
      });
      clearCart();
      toast.success(`Commande #${order.id} enregistrée (statut : ${order.status}).`);
      navigate('/my-orders');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de valider la commande.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="ef-card">
        <EmptyState
          title="Aucun article dans votre panier"
          description="Ajoutez des produits avant de procéder à la commande."
          action={<Link to="/shop" className="ef-btn ef-btn-primary">Retour à la boutique</Link>}
        />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Finaliser la commande</h1>
          <p className="page-subtitle">Renseignez vos coordonnées de livraison et choisissez le mode de règlement.</p>
        </div>
        <Link to="/cart" className="ef-btn ef-btn-secondary ef-btn-sm">
          <ArrowLeft size={15} /> Retour au panier
        </Link>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid-sidebar-split">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="ef-card">
            <div className="ef-card-header">
              <h3 className="ef-card-title">Informations de livraison</h3>
            </div>
            <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="ef-form-grid">
                <div className="ef-field">
                  <label className="ef-label">Nom complet *</label>
                  <input
                    type="text"
                    className={`ef-input ${errors.shippingName ? 'ef-input-error' : ''}`}
                    value={form.shippingName}
                    onChange={(e) => setForm({ ...form, shippingName: e.target.value })}
                  />
                  {errors.shippingName && <span className="ef-error-text">{errors.shippingName}</span>}
                </div>
                <div className="ef-field">
                  <label className="ef-label">Téléphone *</label>
                  <input
                    type="tel"
                    className={`ef-input ${errors.shippingPhone ? 'ef-input-error' : ''}`}
                    placeholder="+212 6XX XX XX XX"
                    value={form.shippingPhone}
                    onChange={(e) => setForm({ ...form, shippingPhone: e.target.value })}
                  />
                  {errors.shippingPhone && <span className="ef-error-text">{errors.shippingPhone}</span>}
                </div>
              </div>

              <div className="ef-field">
                <label className="ef-label">Adresse complète *</label>
                <input
                  type="text"
                  className={`ef-input ${errors.shippingAddress ? 'ef-input-error' : ''}`}
                  value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                />
                {errors.shippingAddress && <span className="ef-error-text">{errors.shippingAddress}</span>}
              </div>

              <div className="ef-form-grid">
                <div className="ef-field">
                  <label className="ef-label">Ville *</label>
                  <input
                    type="text"
                    className={`ef-input ${errors.shippingCity ? 'ef-input-error' : ''}`}
                    value={form.shippingCity}
                    onChange={(e) => setForm({ ...form, shippingCity: e.target.value })}
                  />
                  {errors.shippingCity && <span className="ef-error-text">{errors.shippingCity}</span>}
                </div>
                <div className="ef-field">
                  <label className="ef-label">Code postal</label>
                  <input
                    type="text"
                    className="ef-input"
                    value={form.shippingPostalCode}
                    onChange={(e) => setForm({ ...form, shippingPostalCode: e.target.value })}
                  />
                </div>
              </div>

              <div className="ef-field">
                <label className="ef-label">Instructions de livraison (optionnel)</label>
                <textarea
                  className="ef-textarea"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="ef-card">
            <div className="ef-card-header">
              <h3 className="ef-card-title">Mode de règlement</h3>
            </div>
            <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: 14,
                  borderRadius: 10,
                  border: `1px solid ${form.paymentMethod === 'CASH_ON_DELIVERY' ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CASH_ON_DELIVERY"
                  checked={form.paymentMethod === 'CASH_ON_DELIVERY'}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                />
                <div>
                  <strong>Paiement à la livraison (Cash on Delivery)</strong>
                  <div className="text-muted" style={{ fontSize: 12.5 }}>
                    Réglez votre commande en espèces au moment de la réception.
                  </div>
                </div>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: 14,
                  borderRadius: 10,
                  border: `1px solid ${form.paymentMethod === 'BANK_TRANSFER' ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="BANK_TRANSFER"
                  checked={form.paymentMethod === 'BANK_TRANSFER'}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                />
                <div>
                  <strong>Virement bancaire</strong>
                  <div className="text-muted" style={{ fontSize: 12.5 }}>
                    Votre commande reste en attente de vérification du virement par notre équipe.
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ef-card">
            <div className="ef-card-header">
              <h3 className="ef-card-title">Articles ({items.length})</h3>
            </div>
            <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {items.map((item) => (
                <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                  <span>
                    {item.product?.name} <span className="text-muted">× {item.quantity}</span>
                  </span>
                  <strong>{formatPrice(Number(item.product?.price ?? 0) * item.quantity)}</strong>
                </div>
              ))}
            </div>
          </div>

          <CartSummary
            subtotal={subtotal}
            shippingCost={settings.shippingFee}
            freeShippingThreshold={settings.freeShippingThreshold}
          >
            <Button type="submit" variant="primary" size="lg" block loading={submitting} icon={CheckCircle2}>
              Confirmer la commande
            </Button>
          </CartSummary>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
