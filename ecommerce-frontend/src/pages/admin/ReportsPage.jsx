import { useState, useEffect, useCallback } from 'react';
import { Banknote, ShoppingCart, TrendingUp, Boxes, AlertTriangle, XCircle, Download, Printer } from 'lucide-react';
import adminService from '../../services/adminService';
import { useToast } from '../../hooks/useToast';
import StatCard from '../../components/admin/StatCard';
import Button from '../../components/common/Button';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import { AreaLineChart, SimpleBarChart, DonutChart } from '../../components/common/Charts';
import { formatPrice } from '../../utils/formatPrice';
import { exportToCsv } from '../../utils/csvUtils';

const PERIODS = [
  { key: 'today', label: "Aujourd'hui" },
  { key: '7d', label: '7 derniers jours' },
  { key: '30d', label: '30 derniers jours' },
  { key: '12m', label: '12 derniers mois' },
  { key: 'custom', label: 'Personnalisé' },
];

const ReportsPage = () => {
  const [period, setPeriod] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const filters = period === 'custom' ? { startDate, endDate } : { period };
      const res = await adminService.getDashboardAnalytics(filters);
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les rapports analytiques.');
    } finally {
      setLoading(false);
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    if (period !== 'custom' || (startDate && endDate)) {
      loadReports();
    }
  }, [period, startDate, endDate, loadReports]);

  const handleExportCsv = () => {
    if (!data) return;
    exportToCsv(
      `ecomflow-analytics-${period}-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Month', 'Revenue (MAD)', 'Orders'],
      (data.revenueByMonth || []).map((m) => [m.month, m.revenue, m.orders])
    );
    toast.success('Rapport analytique exporté en CSV.');
  };

  if (loading && !data) {
    return (
      <div className="page-stack">
        <LoadingSkeleton variant="cards" rows={6} />
        <LoadingSkeleton variant="table" rows={5} />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={loadReports} />;
  }

  const inventorySegments = [
    { label: 'En stock', value: data?.inStockProductsCount || 0, color: '#16a34a' },
    { label: 'Stock faible', value: data?.lowStockProductsCount || 0, color: '#f59e0b' },
    { label: 'Rupture', value: data?.outOfStockProductsCount || 0, color: '#dc2626' },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Rapports &amp; Analytique</h1>
          <p className="page-subtitle">Indicateurs financiers et performance de l&apos;inventaire basés sur les données réelles.</p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" size="sm" icon={Download} onClick={handleExportCsv}>
            Exporter CSV
          </Button>
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
            Imprimer / PDF
          </Button>
        </div>
      </div>

      {/* Period Filters */}
      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            {PERIODS.map((p) => (
              <Button
                key={p.key}
                variant={period === p.key ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setPeriod(p.key)}
              >
                {p.label}
              </Button>
            ))}
            {period === 'custom' && (
              <>
                <input type="date" className="ef-input" style={{ width: 155 }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                <input type="date" className="ef-input" style={{ width: 155 }} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-kpi">
        <StatCard title="Chiffre d'affaires" value={formatPrice(data?.totalRevenue)} icon={Banknote} tone="success" />
        <StatCard title="Total Commandes" value={data?.totalOrders ?? 0} icon={ShoppingCart} tone="primary" />
        <StatCard title="Panier Moyen" value={formatPrice(data?.averageOrderValue)} icon={TrendingUp} tone="info" />
        <StatCard title="Valeur d'Inventaire" value={formatPrice(data?.inventoryValue)} icon={Boxes} tone="primary" />
        <StatCard title="Stock Faible" value={data?.lowStockProductsCount ?? 0} icon={AlertTriangle} tone="warning" />
        <StatCard title="Rupture de Stock" value={data?.outOfStockProductsCount ?? 0} icon={XCircle} tone="danger" />
      </div>

      {/* Charts */}
      <div className="grid-2">
        <div className="ef-card">
          <div className="ef-card-header">
            <h3 className="ef-card-title">Revenue by Month</h3>
          </div>
          <div className="ef-card-body">
            <AreaLineChart data={data?.revenueByMonth || []} valueKey="revenue" labelKey="month" formatValue={formatPrice} />
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <h3 className="ef-card-title">Orders by Month</h3>
          </div>
          <div className="ef-card-body">
            <SimpleBarChart data={data?.revenueByMonth || []} valueKey="orders" labelKey="month" color="#0284c7" />
          </div>
        </div>
      </div>

      <div className="grid-3">
        <div className="ef-card">
          <div className="ef-card-header"><h3 className="ef-card-title">Sales by Category</h3></div>
          <div className="ef-card-body">
            <SimpleBarChart
              data={data?.salesByCategory || []}
              valueKey="revenue"
              labelKey="categoryName"
              color="#16a34a"
              formatValue={formatPrice}
            />
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header"><h3 className="ef-card-title">Top Products</h3></div>
          <div className="ef-card-body">
            <SimpleBarChart
              data={data?.topSellingProducts || []}
              valueKey="unitsSold"
              labelKey="productName"
              color="#2563eb"
            />
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header"><h3 className="ef-card-title">Inventory Statistics</h3></div>
          <div className="ef-card-body">
            <DonutChart segments={inventorySegments} />
          </div>
        </div>
      </div>

      {/* Best & Least Selling Tables */}
      <div className="grid-2">
        <div className="ef-card" style={{ overflow: 'hidden' }}>
          <div className="ef-card-header"><h3 className="ef-card-title">Best Selling Products</h3></div>
          <div className="ef-table-wrap">
            <table className="ef-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Unités vendues</th>
                  <th>Revenu</th>
                </tr>
              </thead>
              <tbody>
                {(data?.topSellingProducts || []).map((p) => (
                  <tr key={p.productId}>
                    <td><strong>{p.productName}</strong></td>
                    <td>{p.categoryName}</td>
                    <td>{p.unitsSold}</td>
                    <td><strong>{formatPrice(p.revenue)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ef-card" style={{ overflow: 'hidden' }}>
          <div className="ef-card-header"><h3 className="ef-card-title">Least Selling Products</h3></div>
          <div className="ef-table-wrap">
            <table className="ef-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Stock</th>
                  <th>Unités vendues</th>
                  <th>Revenu</th>
                </tr>
              </thead>
              <tbody>
                {(data?.leastSellingProducts || []).map((p) => (
                  <tr key={p.productId}>
                    <td><strong>{p.productName}</strong></td>
                    <td>{p.stockQuantity}</td>
                    <td>{p.unitsSold}</td>
                    <td>{formatPrice(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
