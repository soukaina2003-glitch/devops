import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShoppingCart, Clock, Settings, CheckCircle2, XCircle, Download, Eye } from 'lucide-react';
import orderService from '../../services/orderService';
import adminService from '../../services/adminService';
import { useToast } from '../../hooks/useToast';
import StatCard from '../../components/admin/StatCard';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ErrorState from '../../components/common/ErrorState';
import { formatPrice, formatDate } from '../../utils/formatPrice';
import { exportToCsv } from '../../utils/csvUtils';

const OrdersPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [orders, setOrders] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 10;

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordersPage, analytics] = await Promise.all([
        orderService.getAllOrders(page, pageSize, {
          status: statusFilter,
          search,
          startDate,
          endDate,
        }),
        adminService.getDashboardAnalytics({}),
      ]);
      setOrders(ordersPage.content || []);
      setTotalPages(ordersPage.totalPages || 0);
      setTotalElements(ordersPage.totalElements || 0);
      setStatusCounts(analytics?.orderStatusCounts || {});
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les commandes.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search, startDate, endDate]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadOrders(), 250);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const handleExport = () => {
    exportToCsv(
      `ecomflow-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Order ID', 'Customer', 'Email', 'Date', 'Total (MAD)', 'Payment Status', 'Order Status'],
      orders.map((o) => [
        o.id,
        o.username,
        o.customerEmail || '',
        o.createdAt || '',
        o.totalAmount,
        o.paymentStatus || 'PENDING',
        o.status,
      ])
    );
    toast.success('Export CSV des commandes généré.');
  };

  const totalAll = Object.values(statusCounts).reduce((a, b) => a + b, 0);
  const pendingCount = statusCounts.PENDING || 0;
  const processingCount = (statusCounts.CONFIRMED || 0) + (statusCounts.PROCESSING || 0) + (statusCounts.SHIPPED || 0);
  const completedCount = statusCounts.DELIVERED || 0;
  const cancelledCount = statusCounts.CANCELLED || 0;

  const columns = [
    { key: 'id', label: 'Commande', render: (o) => <strong className="font-mono">#{o.id}</strong> },
    {
      key: 'username',
      label: 'Client',
      render: (o) => (
        <div>
          <div style={{ fontWeight: 500 }}>{o.customerFullName || o.username}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>{o.customerEmail || o.username}</div>
        </div>
      ),
    },
    { key: 'createdAt', label: 'Date', render: (o) => <span className="text-muted">{formatDate(o.createdAt, true)}</span> },
    { key: 'items', label: 'Articles', render: (o) => `${o.items?.length || 0} article(s)` },
    { key: 'totalAmount', label: 'Total', render: (o) => <strong>{formatPrice(o.totalAmount)}</strong> },
    { key: 'paymentStatus', label: 'Paiement', render: (o) => <StatusBadge status={o.paymentStatus || 'PENDING'} /> },
    { key: 'status', label: 'Statut', render: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (o) => (
        <Button
          variant="secondary"
          size="sm"
          icon={Eye}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/admin/orders/${o.id}`);
          }}
        >
          Détails
        </Button>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Gestion des commandes</h1>
          <p className="page-subtitle">Suivez, mettez à jour et exportez les commandes clients.</p>
        </div>
        <Button variant="secondary" size="sm" icon={Download} onClick={handleExport} disabled={orders.length === 0}>
          Exporter CSV
        </Button>
      </div>

      <div className="grid-kpi">
        <StatCard title="Total Commandes" value={totalAll} icon={ShoppingCart} tone="primary" />
        <StatCard title="En attente" value={pendingCount} icon={Clock} tone="warning" />
        <StatCard title="En cours" value={processingCount} icon={Settings} tone="info" />
        <StatCard title="Livrées" value={completedCount} icon={CheckCircle2} tone="success" />
        <StatCard title="Annulées" value={cancelledCount} icon={XCircle} tone="danger" />
      </div>

      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            <div style={{ width: 250, maxWidth: '100%' }}>
              <SearchBar
                value={search}
                onChange={(v) => { setSearch(v); setPage(0); }}
                placeholder="Rechercher par #ID ou client..."
              />
            </div>

            <select
              className="ef-select"
              style={{ width: 175 }}
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
            >
              <option value="ALL">Tous les statuts</option>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="SHIPPED">SHIPPED</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>

            <input
              type="date"
              className="ef-input"
              style={{ width: 155 }}
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(0); }}
              aria-label="Date de début"
            />
            <input
              type="date"
              className="ef-input"
              style={{ width: 155 }}
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(0); }}
              aria-label="Date de fin"
            />
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : (
        <DataTable
          columns={columns}
          data={orders}
          loading={loading}
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
          onRowClick={(row) => navigate(`/admin/orders/${row.id}`)}
          emptyTitle="Aucune commande trouvée"
          emptyDescription="Aucune commande ne correspond à vos critères de recherche."
        />
      )}
    </div>
  );
};

export default OrdersPage;
