import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Truck, Package, XCircle } from 'lucide-react';
import orderService from '../../services/orderService';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatPrice, formatDate } from '../../utils/formatPrice';

const ALLOWED_NEXT_STATUSES = {
  PENDING: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'SHIPPED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const TIMELINE_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

const AdminOrderDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [targetStatus, setTargetStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await orderService.getOrderById(id);
      setOrder(data);
      const nexts = ALLOWED_NEXT_STATUSES[data.status] || [];
      setTargetStatus(nexts[0] || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger la commande.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!targetStatus) return;
    setUpdating(true);
    try {
      const updated = await orderService.updateOrderStatus(id, targetStatus, statusNote);
      setOrder(updated);
      setStatusNote('');
      const nexts = ALLOWED_NEXT_STATUSES[updated.status] || [];
      setTargetStatus(nexts[0] || '');
      toast.success(`Statut mis à jour vers ${updated.status}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transition de statut non autorisée.');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelOrder = async () => {
    setUpdating(true);
    try {
      const updated = await orderService.cancelOrder(id);
      setOrder(updated);
      setCancelOpen(false);
      toast.success('Commande annulée et stock restauré.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible d’annuler cette commande.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading && !order) return <LoadingSkeleton variant="table" rows={6} />;
  if (error && !order) return <ErrorState message={error} onRetry={loadOrder} />;
  if (!order) return null;

  const allowedNext = ALLOWED_NEXT_STATUSES[order.status] || [];
  const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={() => navigate('/admin/orders')}>
            Retour
          </Button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 className="page-title">Commande #{order.id}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="page-subtitle">Passée le {formatDate(order.createdAt, true)}</p>
          </div>
        </div>
        {allowedNext.includes('CANCELLED') && (
          <Button variant="danger" size="sm" icon={XCircle} onClick={() => setCancelOpen(true)}>
            Annuler la commande
          </Button>
        )}
      </div>

      {/* Visual Stepper Timeline */}
      <div className="ef-card">
        <div className="ef-card-header">
          <h3 className="ef-card-title">Suivi visuel de la commande</h3>
        </div>
        <div className="ef-card-body">
          {order.status === 'CANCELLED' ? (
            <div className="ef-alert ef-alert-danger">
              Cette commande a été annulée. Les quantités commandées ont été restituées au stock.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 10 }}>
              {TIMELINE_STEPS.map((step, idx) => {
                const completed = currentStepIdx >= idx;
                const Icon = idx === 0 ? Clock : idx === 3 ? Truck : idx === 4 ? CheckCircle2 : Package;
                return (
                  <div
                    key={step}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: `1px solid ${completed ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: completed ? 'var(--color-primary-light)' : '#fff',
                      textAlign: 'center',
                    }}
                  >
                    <Icon
                      size={18}
                      color={completed ? 'var(--color-primary)' : 'var(--color-text-muted)'}
                      style={{ margin: '0 auto 6px' }}
                    />
                    <div style={{ fontSize: 12, fontWeight: 600, color: completed ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}>
                      {step}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {order.timeline?.length > 0 && (
            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {order.timeline.map((evt) => (
                <div
                  key={evt.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: 'var(--color-bg)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <StatusBadge status={evt.status} />
                    <span style={{ fontSize: 13.5 }}>{evt.note}</span>
                  </div>
                  <span className="text-muted" style={{ fontSize: 12 }}>
                    {evt.changedBy || 'système'} • {formatDate(evt.createdAt, true)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid-sidebar-split">
        {/* Ordered Items */}
        <div className="ef-card" style={{ overflow: 'hidden' }}>
          <div className="ef-card-header">
            <h3 className="ef-card-title">Produits commandés</h3>
          </div>
          <div className="ef-table-wrap">
            <table className="ef-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Prix unitaire</th>
                  <th>Quantité</th>
                  <th className="text-right">Sous-total</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.productName}</strong></td>
                    <td>{formatPrice(item.price)}</td>
                    <td>{item.quantity}</td>
                    <td className="text-right"><strong>{formatPrice(item.subtotal)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ef-card-body" style={{ borderTop: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Sous-total</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Frais de livraison</span>
              <span>{Number(order.shippingCost || 0) === 0 ? 'Gratuit' : formatPrice(order.shippingCost)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
              <strong>Total</strong>
              <strong style={{ color: 'var(--color-primary)' }}>{formatPrice(order.totalAmount)}</strong>
            </div>
          </div>
        </div>

        {/* Customer, Delivery, Payment, Status Update */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {allowedNext.length > 0 && (
            <div className="ef-card">
              <div className="ef-card-header">
                <h3 className="ef-card-title">Mettre à jour le statut</h3>
              </div>
              <form onSubmit={handleUpdateStatus} className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="ef-field">
                  <label className="ef-label">Nouveau statut autorisé</label>
                  <select className="ef-select" value={targetStatus} onChange={(e) => setTargetStatus(e.target.value)}>
                    {allowedNext.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div className="ef-field">
                  <label className="ef-label">Note (optionnelle)</label>
                  <input
                    type="text"
                    className="ef-input"
                    placeholder="Ex: Colis remis au transporteur"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="primary" loading={updating}>
                  Enregistrer le statut
                </Button>
              </form>
            </div>
          )}

          <div className="ef-card">
            <div className="ef-card-header">
              <h3 className="ef-card-title">Client &amp; Livraison</h3>
            </div>
            <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
              <div><strong>Client :</strong> {order.customerFullName || order.username}</div>
              <div><strong>Email :</strong> {order.customerEmail || '—'}</div>
              <div><strong>Destinataire :</strong> {order.shippingName || '—'}</div>
              <div><strong>Téléphone :</strong> {order.shippingPhone || '—'}</div>
              <div><strong>Adresse :</strong> {order.shippingAddress || '—'}</div>
              <div><strong>Ville / CP :</strong> {[order.shippingCity, order.shippingPostalCode].filter(Boolean).join(' ') || '—'}</div>
              {order.notes && <div><strong>Notes :</strong> {order.notes}</div>}
            </div>
          </div>

          <div className="ef-card">
            <div className="ef-card-header">
              <h3 className="ef-card-title">Paiement</h3>
              <StatusBadge status={order.paymentStatus || 'PENDING'} />
            </div>
            <div className="ef-card-body" style={{ fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div><strong>Méthode :</strong> {order.paymentMethod || 'CASH_ON_DELIVERY'}</div>
              <p className="text-muted" style={{ fontSize: 12.5 }}>
                Aucune passerelle de paiement en ligne n&apos;est connectée : le statut reste en attente jusqu&apos;à encaissement réel.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelOrder}
        title="Annuler la commande"
        message={`Confirmez-vous l'annulation de la commande #${order.id} ? Le stock des articles sera restauré.`}
        confirmLabel="Annuler la commande"
        loading={updating}
      />
    </div>
  );
};

export default AdminOrderDetailsPage;
