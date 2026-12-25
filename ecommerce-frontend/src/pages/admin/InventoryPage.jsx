import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, AlertTriangle, XCircle, Banknote, Plus, Minus, SlidersHorizontal, History } from 'lucide-react';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import inventoryService from '../../services/inventoryService';
import { useToast } from '../../hooks/useToast';
import StatCard from '../../components/admin/StatCard';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ErrorState from '../../components/common/ErrorState';
import { formatPrice } from '../../utils/formatPrice';

const InventoryPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const toast = useToast();

  // Adjustment modal
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ type: 'STOCK_IN', quantity: '10', reason: '' });
  const [submitting, setSubmitting] = useState(false);

  // Threshold modal
  const [thresholdTarget, setThresholdTarget] = useState(null);
  const [thresholdVal, setThresholdVal] = useState('10');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodPage, summaryData, catList] = await Promise.all([
        productService.getAdminProducts(0, 500, { sortBy: 'stockQuantity', sortDir: 'ASC' }),
        inventoryService.getSummary(),
        categoryService.getAll(),
      ]);
      setProducts(prodPage.content || []);
      setSummary(summaryData);
      setCategories(catList || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les données d’inventaire.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdjustModal = (product, defaultType = 'STOCK_IN') => {
    setAdjustTarget(product);
    setAdjustForm({
      type: defaultType,
      quantity: defaultType === 'ADJUSTMENT' ? String(product.stockQuantity ?? 0) : '5',
      reason: '',
    });
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSubmitting(true);
    try {
      await inventoryService.adjustStock(adjustTarget.id, {
        type: adjustForm.type,
        quantity: parseInt(adjustForm.quantity, 10),
        reason: adjustForm.reason || 'Mise à jour manuelle',
      });
      toast.success(`Stock mis à jour pour ${adjustTarget.name}.`);
      setAdjustTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de modifier le stock.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleThresholdSubmit = async (e) => {
    e.preventDefault();
    if (!thresholdTarget) return;
    setSubmitting(true);
    try {
      await inventoryService.updateThreshold(thresholdTarget.id, parseInt(thresholdVal, 10));
      toast.success(`Seuil d'alerte mis à jour pour ${thresholdTarget.name}.`);
      setThresholdTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la mise à jour du seuil.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStockStatus = (p) => {
    const qty = Number(p.stockQuantity ?? 0);
    const thresh = Number(p.lowStockThreshold ?? 10);
    if (qty === 0) return 'OUT_OF_STOCK';
    if (qty <= thresh) return 'LOW_STOCK';
    return 'IN_STOCK';
  };

  const filteredProducts = products.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q);
    const matchesCat = !categoryFilter || String(p.categoryId) === String(categoryFilter);
    const status = getStockStatus(p);
    const matchesStatus = statusFilter === 'ALL' || status === statusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  });

  const columns = [
    {
      key: 'name',
      label: 'Produit',
      render: (p) => (
        <div>
          <Link to={`/admin/products/${p.id}`} style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
            {p.name}
          </Link>
          <div className="font-mono text-muted" style={{ fontSize: 11.5 }}>{p.sku || `#${p.id}`}</div>
        </div>
      ),
    },
    { key: 'categoryName', label: 'Catégorie' },
    {
      key: 'stockQuantity',
      label: 'Stock disponible',
      render: (p) => <strong>{p.stockQuantity} unité(s)</strong>,
    },
    {
      key: 'lowStockThreshold',
      label: "Seuil d'alerte",
      render: (p) => (
        <button
          type="button"
          className="ef-btn ef-btn-ghost ef-btn-sm"
          onClick={() => {
            setThresholdTarget(p);
            setThresholdVal(String(p.lowStockThreshold ?? 10));
          }}
        >
          <SlidersHorizontal size={13} /> {p.lowStockThreshold ?? 10}
        </button>
      ),
    },
    {
      key: 'value',
      label: 'Valeur stock',
      render: (p) => formatPrice(Number(p.price) * Number(p.stockQuantity || 0)),
    },
    {
      key: 'status',
      label: 'État',
      render: (p) => <StatusBadge status={getStockStatus(p)} />,
    },
    {
      key: 'actions',
      label: 'Mouvements rapides',
      render: (p) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => openAdjustModal(p, 'STOCK_IN')}>
            Entrée
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Minus}
            disabled={Number(p.stockQuantity) === 0}
            onClick={() => openAdjustModal(p, 'STOCK_OUT')}
          >
            Sortie
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Gestion des stocks</h1>
          <p className="page-subtitle">Surveillez les niveaux de stock, seuils d&apos;alerte et valorisation.</p>
        </div>
        <Link to="/admin/stock-movements" className="ef-btn ef-btn-secondary ef-btn-sm">
          <History size={16} /> Historique des mouvements
        </Link>
      </div>

      <div className="grid-kpi">
        <StatCard title="Stock Total" value={summary?.totalStockUnits ?? 0} meta="Unités en entrepôt" icon={Boxes} tone="primary" />
        <StatCard title="Stock Faible" value={summary?.lowStockCount ?? 0} meta="Sous le seuil d'alerte" icon={AlertTriangle} tone="warning" />
        <StatCard title="Rupture de Stock" value={summary?.outOfStockCount ?? 0} meta="Produits à 0 unité" icon={XCircle} tone="danger" />
        <StatCard title="Valeur d'Inventaire" value={formatPrice(summary?.inventoryValue)} meta="Valorisation actuelle" icon={Banknote} tone="success" />
      </div>

      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            <div style={{ width: 260, maxWidth: '100%' }}>
              <SearchBar value={search} onChange={setSearch} placeholder="Rechercher produit ou SKU..." />
            </div>
            <select className="ef-select" style={{ width: 180 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">Toutes les catégories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="ef-select" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">Tous les états</option>
              <option value="IN_STOCK">En stock</option>
              <option value="LOW_STOCK">Stock faible</option>
              <option value="OUT_OF_STOCK">Rupture</option>
            </select>
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <DataTable columns={columns} data={filteredProducts} loading={loading} emptyTitle="Aucun produit correspondant" />
      )}

      {/* Stock Adjustment Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Mouvement de stock — ${adjustTarget?.name || ''}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdjustTarget(null)}>Annuler</Button>
            <Button variant="primary" onClick={handleAdjustSubmit} loading={submitting}>Valider</Button>
          </>
        }
      >
        <form onSubmit={handleAdjustSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ef-alert ef-alert-info">
            Stock actuel : <strong>{adjustTarget?.stockQuantity} unité(s)</strong>
          </div>
          <div className="ef-field">
            <label className="ef-label">Opération</label>
            <select className="ef-select" value={adjustForm.type} onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}>
              <option value="STOCK_IN">Entrée de stock (STOCK IN)</option>
              <option value="STOCK_OUT">Sortie de stock (STOCK OUT)</option>
              <option value="ADJUSTMENT">Ajustement exact (ADJUSTMENT)</option>
            </select>
          </div>
          <div className="ef-field">
            <label className="ef-label">Quantité *</label>
            <input
              type="number"
              min={adjustForm.type === 'ADJUSTMENT' ? '0' : '1'}
              className="ef-input"
              value={adjustForm.quantity}
              onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
              required
            />
          </div>
          <div className="ef-field">
            <label className="ef-label">Raison / Motif</label>
            <input
              type="text"
              className="ef-input"
              placeholder="Ex: Réception fournisseur #124"
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Threshold Modal */}
      <Modal
        open={Boolean(thresholdTarget)}
        onClose={() => setThresholdTarget(null)}
        title={`Seuil d'alerte — ${thresholdTarget?.name || ''}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setThresholdTarget(null)}>Annuler</Button>
            <Button variant="primary" onClick={handleThresholdSubmit} loading={submitting}>Enregistrer</Button>
          </>
        }
      >
        <form onSubmit={handleThresholdSubmit} className="ef-field">
          <label className="ef-label">Seuil d&apos;alerte stock faible</label>
          <input
            type="number"
            min="0"
            className="ef-input"
            value={thresholdVal}
            onChange={(e) => setThresholdVal(e.target.value)}
            required
          />
        </form>
      </Modal>
    </div>
  );
};

export default InventoryPage;
