import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bell, CheckCheck, AlertTriangle, XCircle, ShoppingBag, Info } from 'lucide-react';
import adminService from '../../services/adminService';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import { formatDate } from '../../utils/formatPrice';

const TYPES = [
  { key: 'ALL', label: 'Toutes' },
  { key: 'LOW_STOCK', label: 'Stock faible' },
  { key: 'OUT_OF_STOCK', label: 'Rupture de stock' },
  { key: 'NEW_ORDER', label: 'Nouvelles commandes' },
  { key: 'ORDER_CANCELLED', label: 'Commandes annulées' },
  { key: 'SYSTEM', label: 'Système' },
];

const NotificationsPage = () => {
  const outletCtx = useOutletContext();
  const [notifications, setNotifications] = useState([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getNotifications(typeFilter, unreadOnly);
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les notifications.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await adminService.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      outletCtx?.refreshUnreadCount?.();
    } catch {
      toast.error('Impossible de marquer la notification comme lue.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await adminService.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      outletCtx?.refreshUnreadCount?.();
      toast.success('Toutes les notifications ont été marquées comme lues.');
    } catch {
      toast.error('Impossible de marquer toutes les notifications comme lues.');
    }
  };

  const renderIcon = (type) => {
    switch (type) {
      case 'LOW_STOCK':
        return <AlertTriangle size={18} color="#f59e0b" />;
      case 'OUT_OF_STOCK':
      case 'ORDER_CANCELLED':
        return <XCircle size={18} color="#dc2626" />;
      case 'NEW_ORDER':
        return <ShoppingBag size={18} color="#16a34a" />;
      default:
        return <Info size={18} color="#2563eb" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Centre de notifications</h1>
          <p className="page-subtitle">{unreadCount} notification(s) non lue(s)</p>
        </div>
        <Button variant="secondary" size="sm" icon={CheckCheck} onClick={handleMarkAllRead} disabled={unreadCount === 0}>
          Tout marquer comme lu
        </Button>
      </div>

      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            {TYPES.map((t) => (
              <Button
                key={t.key}
                variant={typeFilter === t.key ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setTypeFilter(t.key)}
              >
                {t.label}
              </Button>
            ))}
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
            Non lues uniquement
          </label>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : notifications.length === 0 ? (
        <div className="ef-card">
          <EmptyState
            icon={Bell}
            title="Aucune notification"
            description="Les alertes de stock faible, ruptures et nouvelles commandes apparaîtront ici."
          />
        </div>
      ) : (
        <div className="ef-card" style={{ overflow: 'hidden' }}>
          {notifications.map((n, idx) => (
            <div
              key={n.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 16,
                padding: '16px 20px',
                background: n.read ? '#ffffff' : '#eff6ff',
                borderBottom: idx < notifications.length - 1 ? '1px solid var(--color-border)' : 'none',
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ marginTop: 2 }}>{renderIcon(n.type)}</div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>{n.title}</strong>
                    {!n.read && <span className="ef-badge ef-badge-primary">Nouveau</span>}
                  </div>
                  <p style={{ color: 'var(--color-text-secondary)', fontSize: 13.5, marginTop: 4 }}>{n.message}</p>
                  <div className="text-muted" style={{ fontSize: 12, marginTop: 6 }}>{formatDate(n.createdAt, true)}</div>
                </div>
              </div>

              {!n.read && (
                <Button variant="secondary" size="sm" onClick={() => handleMarkRead(n.id)}>
                  Marquer comme lue
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
