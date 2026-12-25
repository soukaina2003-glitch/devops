import { useState, useEffect, useCallback } from 'react';
import { Download } from 'lucide-react';
import inventoryService from '../../services/inventoryService';
import { useToast } from '../../hooks/useToast';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ErrorState from '../../components/common/ErrorState';
import { formatDate } from '../../utils/formatPrice';
import { exportToCsv } from '../../utils/csvUtils';

const StockMovementsPage = () => {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 15;
  const toast = useToast();

  const loadMovements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await inventoryService.getMovements(page, pageSize, {
        type: typeFilter,
        search,
        startDate,
        endDate,
      });
      setMovements(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les mouvements de stock.');
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, search, startDate, endDate]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadMovements(), 250);
    return () => window.clearTimeout(timer);
  }, [loadMovements]);

  const handleExport = () => {
    exportToCsv(
      `ecomflow-stock-movements-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Movement ID', 'Product', 'SKU', 'Type', 'Quantity', 'Previous Stock', 'New Stock', 'User', 'Reason', 'Date'],
      movements.map((m) => [
        m.id,
        m.productName,
        m.productSku || '',
        m.movementType,
        m.quantity,
        m.previousStock,
        m.newStock,
        m.performedBy || 'system',
        m.reason || '',
        m.createdAt || '',
      ])
    );
    toast.success('Export CSV des mouvements généré.');
  };

  const columns = [
    { key: 'id', label: 'ID', render: (m) => <span className="font-mono">#{m.id}</span> },
    {
      key: 'productName',
      label: 'Produit',
      render: (m) => (
        <div>
          <div style={{ fontWeight: 600 }}>{m.productName}</div>
          <div className="font-mono text-muted" style={{ fontSize: 11.5 }}>{m.productSku || '—'}</div>
        </div>
      ),
    },
    { key: 'movementType', label: 'Type', render: (m) => <StatusBadge status={m.movementType} /> },
    { key: 'quantity', label: 'Quantité', render: (m) => <strong>{m.quantity}</strong> },
    { key: 'previousStock', label: 'Stock avant' },
    { key: 'newStock', label: 'Nouveau stock', render: (m) => <strong>{m.newStock}</strong> },
    { key: 'performedBy', label: 'Utilisateur', render: (m) => m.performedBy || 'système' },
    { key: 'reason', label: 'Raison', render: (m) => <span className="text-muted">{m.reason || '—'}</span> },
    { key: 'createdAt', label: 'Date', render: (m) => <span className="text-muted">{formatDate(m.createdAt, true)}</span> },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Mouvements de stock</h1>
          <p className="page-subtitle">Traçabilité complète des entrées, sorties, ventes et ajustements.</p>
        </div>
        <Button variant="secondary" size="sm" icon={Download} onClick={handleExport} disabled={movements.length === 0}>
          Exporter CSV
        </Button>
      </div>

      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            <div style={{ width: 250, maxWidth: '100%' }}>
              <SearchBar
                value={search}
                onChange={(v) => { setSearch(v); setPage(0); }}
                placeholder="Produit, motif ou utilisateur..."
              />
            </div>

            <select
              className="ef-select"
              style={{ width: 175 }}
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
            >
              <option value="ALL">Tous les types</option>
              <option value="STOCK_IN">Stock IN</option>
              <option value="STOCK_OUT">Stock OUT</option>
              <option value="ADJUSTMENT">Adjustment</option>
              <option value="SALE">Sale</option>
              <option value="RETURN">Return</option>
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
        <ErrorState message={error} onRetry={loadMovements} />
      ) : (
        <DataTable
          columns={columns}
          data={movements}
          loading={loading}
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
          emptyTitle="Aucun mouvement de stock"
          emptyDescription="Les mouvements sont créés automatiquement lors des ventes, retours et ajustements."
        />
      )}
    </div>
  );
};

export default StockMovementsPage;
