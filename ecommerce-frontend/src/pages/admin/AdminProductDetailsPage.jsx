import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Trash2, Boxes } from 'lucide-react';
import productService from '../../services/productService';
import inventoryService from '../../services/inventoryService';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import { formatPrice, formatDate } from '../../utils/formatPrice';

const AdminProductDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [movements, setMovements] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockForm, setStockForm] = useState({ type: 'STOCK_IN', quantity: '1', reason: '' });
  const [updatingStock, setUpdatingStock] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prod, movs] = await Promise.all([
        productService.getProductById(id),
        inventoryService.getProductMovements(id),
      ]);
      setProduct(prod);
      setMovements(movs || []);
      setActiveImage(prod.imageUrl || prod.galleryImages?.[0] || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les détails du produit.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    setUpdatingStock(true);
    try {
      await inventoryService.adjustStock(id, {
        type: stockForm.type,
        quantity: parseInt(stockForm.quantity, 10),
        reason: stockForm.reason || 'Ajustement depuis la fiche produit',
      });
      toast.success('Stock mis à jour avec succès.');
      setStockModalOpen(false);
      loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Échec de mise à jour du stock.');
    } finally {
      setUpdatingStock(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await productService.deleteProduct(id);
      toast.success('Produit supprimé.');
      navigate('/admin/products');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de supprimer ce produit.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !product) return <LoadingSkeleton variant="table" rows={6} />;
  if (error && !product) return <ErrorState message={error} onRetry={loadDetails} />;
  if (!product) return null;

  const gallery = [product.imageUrl, ...(product.galleryImages || [])].filter(Boolean);
  const uniqueGallery = [...new Set(gallery)];
  const threshold = product.lowStockThreshold ?? 10;
  const stockStatus = product.stockQuantity === 0 ? 'OUT_OF_STOCK' : product.stockQuantity <= threshold ? 'LOW_STOCK' : 'IN_STOCK';

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={() => navigate('/admin/products')}>
            Retour
          </Button>
          <div>
            <h1 className="page-title">{product.name}</h1>
            <p className="page-subtitle">SKU : {product.sku || '—'} • Catégorie : {product.categoryName}</p>
          </div>
        </div>
        <div className="page-actions">
          <Button variant="secondary" size="sm" icon={Boxes} onClick={() => setStockModalOpen(true)}>
            Mettre à jour le stock
          </Button>
          <Button variant="secondary" size="sm" icon={Edit2} onClick={() => navigate('/admin/products')}>
            Modifier dans Produits
          </Button>
          <Button variant="danger" size="sm" icon={Trash2} onClick={() => setDeleteOpen(true)}>
            Supprimer
          </Button>
        </div>
      </div>

      <div className="grid-sidebar-split">
        <div className="ef-card">
          <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <ImageWithFallback
              src={activeImage}
              alt={product.name}
              style={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 10 }}
            />
            {uniqueGallery.length > 1 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {uniqueGallery.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(url)}
                    style={{
                      padding: 2,
                      borderRadius: 8,
                      border: activeImage === url ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                      background: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <ImageWithFallback src={url} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6 }} />
                  </button>
                ))}
              </div>
            )}
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Description</h3>
              <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                {product.description || 'Aucune description renseignée.'}
              </p>
            </div>
          </div>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <h3 className="ef-card-title">Informations &amp; Stock</h3>
            <StatusBadge status={stockStatus} />
          </div>
          <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Prix unitaire</span>
              <strong style={{ fontSize: 18, color: 'var(--color-primary)' }}>{formatPrice(product.price)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Quantité disponible</span>
              <strong>{product.stockQuantity} unité(s)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Seuil d&apos;alerte</span>
              <strong>{threshold} unité(s)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Code-barres</span>
              <span className="font-mono">{product.barcode || '—'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Statut boutique</span>
              <StatusBadge status={product.available ? 'ACTIVE' : 'INACTIVE'} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Créé le</span>
              <span>{formatDate(product.createdAt, true)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stock History */}
      <div className="ef-card" style={{ overflow: 'hidden' }}>
        <div className="ef-card-header">
          <h3 className="ef-card-title">Historique des mouvements de stock</h3>
        </div>
        <div className="ef-table-wrap">
          <table className="ef-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Quantité</th>
                <th>Avant</th>
                <th>Après</th>
                <th>Utilisateur</th>
                <th>Raison</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>
                    Aucun mouvement enregistré pour ce produit.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id}>
                    <td className="font-mono">#{m.id}</td>
                    <td><StatusBadge status={m.movementType} /></td>
                    <td><strong>{m.quantity}</strong></td>
                    <td>{m.previousStock}</td>
                    <td>{m.newStock}</td>
                    <td>{m.performedBy || 'système'}</td>
                    <td className="text-muted">{m.reason}</td>
                    <td className="text-muted">{formatDate(m.createdAt, true)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={stockModalOpen}
        onClose={() => setStockModalOpen(false)}
        title="Ajuster le stock"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStockModalOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={handleAdjustStock} loading={updatingStock}>Appliquer</Button>
          </>
        }
      >
        <form onSubmit={handleAdjustStock} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ef-field">
            <label className="ef-label">Type de mouvement</label>
            <select
              className="ef-select"
              value={stockForm.type}
              onChange={(e) => setStockForm({ ...stockForm, type: e.target.value })}
            >
              <option value="STOCK_IN">Entrée de stock (+)</option>
              <option value="STOCK_OUT">Sortie de stock (-)</option>
              <option value="ADJUSTMENT">Définir la quantité exacte</option>
            </select>
          </div>
          <div className="ef-field">
            <label className="ef-label">Quantité</label>
            <input
              type="number"
              min="0"
              className="ef-input"
              value={stockForm.quantity}
              onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })}
              required
            />
          </div>
          <div className="ef-field">
            <label className="ef-label">Raison</label>
            <input
              type="text"
              className="ef-input"
              placeholder="Réapprovisionnement, inventaire..."
              value={stockForm.reason}
              onChange={(e) => setStockForm({ ...stockForm, reason: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Supprimer le produit"
        message={`Confirmez-vous la suppression de « ${product.name} » ?`}
        confirmLabel="Supprimer"
        loading={deleting}
      />
    </div>
  );
};

export default AdminProductDetailsPage;
