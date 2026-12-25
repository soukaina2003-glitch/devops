import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  FolderTree,
  ShoppingCart,
  Banknote,
  AlertTriangle,
  XCircle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import adminService from '../../services/adminService';
import StatCard from '../../components/admin/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import Button from '../../components/common/Button';
import { AreaLineChart, SimpleBarChart, DonutChart } from '../../components/common/Charts';
import { formatPrice, formatDate } from '../../utils/formatPrice';

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getDashboardAnalytics({ period: '12m' });
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les indicateurs du tableau de bord.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <div className="page-stack">
        <LoadingSkeleton variant="cards" rows={6} />
        <LoadingSkeleton variant="table" rows={5} />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const statusCounts = data?.orderStatusCounts || {};
  const orderStatsSegments = [
    { label: 'En attente', value: statusCounts.PENDING || 0, color: '#f59e0b' },
    { label: 'Confirmées', value: statusCounts.CONFIRMED || 0, color: '#0284c7' },
    { label: 'En traitement', value: statusCounts.PROCESSING || 0, color: '#2563eb' },
    { label: 'Expédiées', value: statusCounts.SHIPPED || 0, color: '#6366f1' },
    { label: 'Livrées', value: statusCounts.DELIVERED || 0, color: '#16a34a' },
    { label: 'Annulées', value: statusCounts.CANCELLED || 0, color: '#dc2626' },
  ];

  const inventorySegments = [
    { label: 'En stock', value: data?.inStockProductsCount || 0, color: '#16a34a' },
    { label: 'Stock faible', value: data?.lowStockProductsCount || 0, color: '#f59e0b' },
    { label: 'Rupture de stock', value: data?.outOfStockProductsCount || 0, color: '#dc2626' },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">
            Vue d&apos;ensemble en temps réel de votre catalogue, vos stocks et vos commandes.
          </p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" size="sm" onClick={loadDashboard} loading={loading} icon={RefreshCw}>
            Actualiser
          </Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/admin/products')}>
            Gérer les produits
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-kpi">
        <StatCard
          title="Total Produits"
          value={data?.totalProducts ?? 0}
          meta={`${data?.totalStockUnits ?? 0} unités en stock`}
          icon={Package}
          tone="primary"
          onClick={() => navigate('/admin/products')}
        />
        <StatCard
          title="Total Catégories"
          value={data?.totalCategories ?? 0}
          meta="Catalogue structuré"
          icon={FolderTree}
          tone="info"
          onClick={() => navigate('/admin/categories')}
        />
        <StatCard
          title="Total Commandes"
          value={data?.totalOrders ?? 0}
          meta={`Panier moyen : ${formatPrice(data?.averageOrderValue)}`}
          icon={ShoppingCart}
          tone="primary"
          onClick={() => navigate('/admin/orders')}
        />
        <StatCard
          title="Chiffre d'affaires"
          value={formatPrice(data?.totalRevenue)}
          meta="Hors commandes annulées"
          icon={Banknote}
          tone="success"
          onClick={() => navigate('/admin/reports')}
        />
        <StatCard
          title="Stock Faible"
          value={data?.lowStockProductsCount ?? 0}
          meta="Sous le seuil d'alerte"
          icon={AlertTriangle}
          tone="warning"
          onClick={() => navigate('/admin/inventory')}
        />
        <StatCard
          title="Rupture de Stock"
          value={data?.outOfStockProductsCount ?? 0}
          meta="Réapprovisionnement requis"
          icon={XCircle}
          tone="danger"
          onClick={() => navigate('/admin/inventory')}
        />
      </div>

      {/* Revenue Overview & Sales Performance */}
      <div className="grid-2">
        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Revenue Overview</h3>
              <p className="ef-card-subtitle">Évolution mensuelle du chiffre d&apos;affaires (12 derniers mois)</p>
            </div>
          </div>
          <div className="ef-card-body">
            <AreaLineChart
              data={data?.revenueByMonth || []}
              valueKey="revenue"
              labelKey="month"
              formatValue={formatPrice}
            />
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Monthly Sales</h3>
              <p className="ef-card-subtitle">Volume de commandes par mois</p>
            </div>
          </div>
          <div className="ef-card-body">
            <SimpleBarChart
              data={data?.revenueByMonth || []}
              valueKey="orders"
              labelKey="month"
              color="#0284c7"
              formatValue={(v) => `${v} commande(s)`}
            />
          </div>
        </div>
      </div>

      {/* Orders Statistics, Inventory Distribution, Category Performance */}
      <div className="grid-3">
        <div className="ef-card">
          <div className="ef-card-header">
            <h3 className="ef-card-title">Orders Statistics</h3>
          </div>
          <div className="ef-card-body">
            <DonutChart segments={orderStatsSegments} />
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <h3 className="ef-card-title">Inventory Distribution</h3>
          </div>
          <div className="ef-card-body">
            <DonutChart segments={inventorySegments} />
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Sales Performance</h3>
              <p className="ef-card-subtitle">Ventes par catégorie</p>
            </div>
          </div>
          <div className="ef-card-body">
            <SimpleBarChart
              data={data?.salesByCategory || []}
              valueKey="revenue"
              labelKey="categoryName"
              color="#16a34a"
              formatValue={formatPrice}
              height={185}
            />
          </div>
        </div>
      </div>

      {/* Recent Orders & Top Selling Products */}
      <div className="grid-sidebar-split">
        <div className="ef-card" style={{ overflow: 'hidden' }}>
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Commandes récentes</h3>
              <p className="ef-card-subtitle">Dernières commandes enregistrées</p>
            </div>
            <Link to="/admin/orders" className="ef-btn ef-btn-ghost ef-btn-sm">
              Tout voir <ArrowRight size={14} />
            </Link>
          </div>
          <div className="ef-table-wrap">
            <table className="ef-table">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentOrders || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 28 }}>
                      Aucune commande récente.
                    </td>
                  </tr>
                ) : (
                  data.recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => navigate(`/admin/orders/${order.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td className="font-mono">#{order.id}</td>
                      <td>{order.username}</td>
                      <td className="text-muted">{formatDate(order.createdAt)}</td>
                      <td><strong>{formatPrice(order.totalAmount)}</strong></td>
                      <td><StatusBadge status={order.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Top Selling Products</h3>
              <p className="ef-card-subtitle">Meilleures ventes du catalogue</p>
            </div>
          </div>
          <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {(data?.topSellingProducts || []).length === 0 ? (
              <p className="text-muted">Aucune donnée de vente disponible.</p>
            ) : (
              data.topSellingProducts.map((item) => (
                <div
                  key={item.productId}
                  onClick={() => navigate(`/admin/products/${item.productId}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--color-border)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }} className="truncate">{item.productName}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      {item.unitsSold} vendu(s) • {item.categoryName}
                    </div>
                  </div>
                  <strong style={{ fontSize: 13.5, whiteSpace: 'nowrap' }}>{formatPrice(item.revenue)}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts & Recent Activities */}
      <div className="grid-2">
        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Alertes de stock faible</h3>
              <p className="ef-card-subtitle">Produits sous le seuil d&apos;alerte configuré</p>
            </div>
            <Link to="/admin/inventory" className="ef-btn ef-btn-ghost ef-btn-sm">
              Gérer le stock <ArrowRight size={14} />
            </Link>
          </div>
          <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(data?.lowStockAlerts || []).length === 0 ? (
              <p className="text-muted">Tous les produits ont un niveau de stock suffisant.</p>
            ) : (
              data.lowStockAlerts.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: item.stockQuantity === 0 ? 'var(--color-danger-bg)' : 'var(--color-warning-bg)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      {item.categoryName} • Seuil : {item.lowStockThreshold}
                    </div>
                  </div>
                  <StatusBadge
                    status={item.stockQuantity === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK'}
                    label={`${item.stockQuantity} unité(s)`}
                  />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Activités récentes</h3>
              <p className="ef-card-subtitle">Derniers mouvements de stock enregistrés</p>
            </div>
            <Link to="/admin/stock-movements" className="ef-btn ef-btn-ghost ef-btn-sm">
              Historique <ArrowRight size={14} />
            </Link>
          </div>
          <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(data?.recentActivities || []).length === 0 ? (
              <p className="text-muted">Aucun mouvement de stock enregistré.</p>
            ) : (
              data.recentActivities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 500 }} className="truncate">
                      {act.productName} — <span className="text-muted">{act.reason}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      Par {act.performedBy || 'système'} • {formatDate(act.createdAt, true)}
                    </div>
                  </div>
                  <StatusBadge status={act.movementType} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
