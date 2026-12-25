import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Package, XCircle } from 'lucide-react';
import orderService from '../../services/orderService';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatPrice, formatDate } from '../../utils/formatPrice';

const MyOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const toast = useToast();

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await orderService.getMyOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger vos commandes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await orderService.cancelOrder(cancelTarget.id);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setCancelTarget(null);
      toast.success(`Commande #${updated.id} annulée.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible d’annuler cette commande.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSkeleton variant="table" rows={5} />;
  if (error) return <ErrorState message={error} onRetry={loadOrders} />;

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Mes commandes</h1>
          <p className="page-subtitle">Consultez l&apos;historique et le suivi de vos commandes.</p>
        </div>
        <Link to="/shop" className="ef-btn ef-btn-primary btn-sm">
          Nouvelle commande
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="ef-card">
          <EmptyState
            icon={Package}
            title="Aucune commande enregistrée"
            description="Vous n'avez pas encore passé de commande sur notre boutique."
            action={<Link to="/shop" className="ef-btn ef-btn-primary">Découvrir les produits</Link>}
          />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map((order) => {
            const expanded = expandedId === order.id;
            const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';

            return (
              <div key={order.id} className="ef-card">
                <div className="ef-card-header" style={{ flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <strong className="font-mono" style={{ fontSize: 16 }}>Commande #{order.id}</strong>
                      <StatusBadge status={order.status} />
                      <StatusBadge status={order.paymentStatus || 'PENDING'} label={`Paiement : ${order.paymentStatus || 'PENDING'}`} />
                    </div>
                    <div className="text-muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                      Passée le {formatDate(order.createdAt, true)} • {order.paymentMethod || 'CASH_ON_DELIVERY'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong style={{ fontSize: 17, color: 'var(--color-primary)' }}>
                      {formatPrice(order.totalAmount)}
                    </strong>
                    {canCancel && (
                      <Button variant="danger" size="sm" icon={XCircle} onClick={() => setCancelTarget(order)}>
                        Annuler
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setExpandedId(expanded ? null : order.id)}
                    >
                      {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      Détails
                    </Button>
                  </div>
                </div>

                {expanded && (
                  <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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
                              <td>{item.productName}</td>
                              <td>{formatPrice(item.price)}</td>
                              <td>{item.quantity}</td>
                              <td className="text-right"><strong>{formatPrice(item.subtotal)}</strong></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {order.shippingAddress && (
                      <div style={{ fontSize: 13.5, background: 'var(--color-bg)', padding: 12, borderRadius: 8 }}>
                        <strong>Livraison :</strong> {order.shippingName} — {order.shippingAddress}, {order.shippingCity} ({order.shippingPhone})
                      </div>
                    )}

                    {order.timeline?.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>Timeline de la commande</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {order.timeline.map((evt) => (
                            <div
                              key={evt.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px 12px',
                                borderRadius: 8,
                                background: 'var(--color-bg)',
                                fontSize: 13,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <StatusBadge status={evt.status} />
                                <span>{evt.note}</span>
                              </div>
                              <span className="text-muted">{formatDate(evt.createdAt, true)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelOrder}
        title="Annuler la commande"
        message={`Voulez-vous vraiment annuler votre commande #${cancelTarget?.id} ?`}
        confirmLabel="Confirmer l'annulation"
        loading={cancelling}
      />
    </div>
  );
};

export default MyOrdersPage;
