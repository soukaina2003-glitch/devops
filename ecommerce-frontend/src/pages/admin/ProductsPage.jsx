import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Download, Upload, Eye, Edit2, Trash2 } from 'lucide-react';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import { useToast } from '../../hooks/useToast';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ErrorState from '../../components/common/ErrorState';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import { formatPrice, formatDate } from '../../utils/formatPrice';
import { exportToCsv, parseCsvText } from '../../utils/csvUtils';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  stockQuantity: '',
  categoryId: '',
  sku: '',
  barcode: '',
  lowStockThreshold: '10',
  imageUrl: '',
  galleryText: '',
  available: true,
  featured: false,
};

const ProductsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [filters, setFilters] = useState({
    categoryId: '',
    available: '',
    sortBy: 'id',
    sortDir: 'DESC',
  });
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 10;

  // Add/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // CSV Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importResult, setImportResult] = useState(null);
  const [importing, setImporting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await productService.getAdminProducts(page, pageSize, {
        ...filters,
        search,
      });
      setProducts(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les produits.');
    } finally {
      setLoading(false);
    }
  }, [page, filters, search]);

  useEffect(() => {
    categoryService.getAll().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadProducts(), 250);
    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      stockQuantity: String(product.stockQuantity ?? 0),
      categoryId: String(product.categoryId ?? ''),
      sku: product.sku || '',
      barcode: product.barcode || '',
      lowStockThreshold: String(product.lowStockThreshold ?? 10),
      imageUrl: product.imageUrl || '',
      galleryText: (product.galleryImages || []).join(', '),
      available: product.available !== false,
      featured: Boolean(product.featured),
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Le nom du produit est requis.';
    if (!formData.categoryId) errs.categoryId = 'La catégorie est requise.';
    const priceNum = Number(formData.price);
    if (!formData.price || Number.isNaN(priceNum) || priceNum <= 0) {
      errs.price = 'Le prix doit être supérieur à 0.';
    }
    const stockNum = Number(formData.stockQuantity);
    if (formData.stockQuantity === '' || Number.isNaN(stockNum) || stockNum < 0) {
      errs.stockQuantity = 'Le stock doit être >= 0.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: Number(formData.price),
        stockQuantity: parseInt(formData.stockQuantity, 10),
        categoryId: Number(formData.categoryId),
        sku: formData.sku.trim() || null,
        barcode: formData.barcode.trim() || null,
        lowStockThreshold: formData.lowStockThreshold !== '' ? parseInt(formData.lowStockThreshold, 10) : 10,
        imageUrl: formData.imageUrl.trim() || null,
        galleryImages: formData.galleryText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        available: formData.available,
        featured: formData.featured,
      };

      if (editingProduct) {
        await productService.updateProduct(editingProduct.id, payload);
        toast.success('Produit mis à jour avec succès.');
      } else {
        await productService.createProduct(payload);
        toast.success('Produit créé avec succès.');
      }
      setFormOpen(false);
      loadProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l’enregistrement du produit.');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await productService.uploadImage(file);
      setFormData((prev) => ({ ...prev, imageUrl: res.url }));
      toast.success('Image téléversée avec succès.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Échec du téléversement de l’image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productService.deleteProduct(deleteTarget.id);
      toast.success('Produit supprimé.');
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de supprimer ce produit.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const all = await productService.exportProducts();
      exportToCsv(
        `ecomflow-products-${new Date().toISOString().slice(0, 10)}.csv`,
        ['ID', 'SKU', 'Barcode', 'Name', 'Category', 'Price (MAD)', 'Stock', 'Threshold', 'Available', 'CreatedAt'],
        all.map((p) => [
          p.id,
          p.sku || '',
          p.barcode || '',
          p.name,
          p.categoryName,
          p.price,
          p.stockQuantity,
          p.lowStockThreshold ?? 10,
          p.available ? 'YES' : 'NO',
          p.createdAt || '',
        ])
      );
      toast.success('Export CSV généré.');
    } catch {
      toast.error('Impossible d’exporter les produits.');
    }
  };

  const handleCsvFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { rows } = parseCsvText(text);
    setImportRows(rows);
    setImportResult(null);
  };

  const handleImportSubmit = async () => {
    if (importRows.length === 0) return;
    setImporting(true);
    try {
      const result = await productService.importProducts(importRows);
      setImportResult(result);
      if (result.importedCount > 0) {
        toast.success(`${result.importedCount} produit(s) importé(s).`);
        loadProducts();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l’import CSV.');
    } finally {
      setImporting(false);
    }
  };

  const columns = [
    {
      key: 'image',
      label: 'Image',
      render: (p) => (
        <ImageWithFallback
          src={p.imageUrl}
          alt={p.name}
          style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }}
        />
      ),
    },
    {
      key: 'name',
      label: 'Produit',
      render: (p) => (
        <div>
          <div style={{ fontWeight: 600 }}>{p.name}</div>
          <div className="font-mono text-muted" style={{ fontSize: 11.5 }}>{p.sku || `#${p.id}`}</div>
        </div>
      ),
    },
    { key: 'categoryName', label: 'Catégorie' },
    {
      key: 'price',
      label: 'Prix',
      render: (p) => <strong>{formatPrice(p.price)}</strong>,
    },
    {
      key: 'stockQuantity',
      label: 'Stock',
      render: (p) => {
        const stock = Number(p.stockQuantity ?? 0);
        const thresh = Number(p.lowStockThreshold ?? 10);
        const status = stock === 0 ? 'OUT_OF_STOCK' : stock <= thresh ? 'LOW_STOCK' : 'IN_STOCK';
        return <StatusBadge status={status} label={`${stock} unité(s)`} />;
      },
    },
    {
      key: 'available',
      label: 'Statut',
      render: (p) => <StatusBadge status={p.available ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'createdAt',
      label: 'Créé le',
      render: (p) => <span className="text-muted">{formatDate(p.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (p) => (
        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/admin/products/${p.id}`)}
            aria-label="Voir détails"
            icon={Eye}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openEditModal(p)}
            aria-label="Modifier"
            icon={Edit2}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(p)}
            aria-label="Supprimer"
            icon={Trash2}
            style={{ color: 'var(--color-danger)' }}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Gestion des produits</h1>
          <p className="page-subtitle">{totalElements} produit(s) dans votre catalogue</p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" size="sm" icon={Upload} onClick={() => { setImportRows([]); setImportResult(null); setImportOpen(true); }}>
            Importer CSV
          </Button>
          <Button variant="secondary" size="sm" icon={Download} onClick={handleExportCsv}>
            Exporter CSV
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={openCreateModal}>
            Nouveau produit
          </Button>
        </div>
      </div>

      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            <div style={{ width: 260, maxWidth: '100%' }}>
              <SearchBar
                value={search}
                onChange={(val) => { setSearch(val); setPage(0); }}
                placeholder="Rechercher par nom ou SKU..."
              />
            </div>

            <select
              className="ef-select"
              style={{ width: 180 }}
              value={filters.categoryId}
              onChange={(e) => { setFilters((f) => ({ ...f, categoryId: e.target.value })); setPage(0); }}
            >
              <option value="">Toutes les catégories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              className="ef-select"
              style={{ width: 160 }}
              value={filters.available}
              onChange={(e) => { setFilters((f) => ({ ...f, available: e.target.value })); setPage(0); }}
            >
              <option value="">Tous les statuts</option>
              <option value="true">Actifs uniquement</option>
              <option value="false">Inactifs uniquement</option>
            </select>

            <select
              className="ef-select"
              style={{ width: 180 }}
              value={`${filters.sortBy}-${filters.sortDir}`}
              onChange={(e) => {
                const [sortBy, sortDir] = e.target.value.split('-');
                setFilters((f) => ({ ...f, sortBy, sortDir }));
                setPage(0);
              }}
            >
              <option value="id-DESC">Plus récents</option>
              <option value="price-ASC">Prix croissant</option>
              <option value="price-DESC">Prix décroissant</option>
              <option value="stockQuantity-ASC">Stock croissant</option>
              <option value="name-ASC">Nom (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : (
        <DataTable
          columns={columns}
          data={products}
          loading={loading}
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
          onRowClick={(row) => navigate(`/admin/products/${row.id}`)}
          emptyTitle="Aucun produit trouvé"
          emptyDescription="Ajustez vos filtres ou ajoutez un nouveau produit au catalogue."
          emptyAction={<Button variant="primary" size="sm" onClick={openCreateModal}>Ajouter un produit</Button>}
        />
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProduct ? `Modifier : ${editingProduct.name}` : 'Ajouter un nouveau produit'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={handleSaveProduct} loading={saving}>
              {editingProduct ? 'Mettre à jour' : 'Créer le produit'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ef-form-grid">
            <div className="ef-field">
              <label className="ef-label">Nom du produit *</label>
              <input
                type="text"
                className={`ef-input ${formErrors.name ? 'ef-input-error' : ''}`}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              {formErrors.name && <span className="ef-error-text">{formErrors.name}</span>}
            </div>

            <div className="ef-field">
              <label className="ef-label">Catégorie *</label>
              <select
                className={`ef-select ${formErrors.categoryId ? 'ef-input-error' : ''}`}
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              >
                <option value="">Sélectionner une catégorie</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {formErrors.categoryId && <span className="ef-error-text">{formErrors.categoryId}</span>}
            </div>
          </div>

          <div className="ef-field">
            <label className="ef-label">Description</label>
            <textarea
              className="ef-textarea"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="ef-form-grid">
            <div className="ef-field">
              <label className="ef-label">Prix (MAD) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className={`ef-input ${formErrors.price ? 'ef-input-error' : ''}`}
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
              {formErrors.price && <span className="ef-error-text">{formErrors.price}</span>}
            </div>

            <div className="ef-field">
              <label className="ef-label">Quantité en stock *</label>
              <input
                type="number"
                min="0"
                className={`ef-input ${formErrors.stockQuantity ? 'ef-input-error' : ''}`}
                value={formData.stockQuantity}
                onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
              />
              {formErrors.stockQuantity && <span className="ef-error-text">{formErrors.stockQuantity}</span>}
            </div>
          </div>

          <div className="ef-form-grid">
            <div className="ef-field">
              <label className="ef-label">SKU (auto-généré si vide)</label>
              <input
                type="text"
                className="ef-input"
                placeholder="ex: SKU-ELEC-001"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              />
            </div>

            <div className="ef-field">
              <label className="ef-label">Code-barres</label>
              <input
                type="text"
                className="ef-input"
                placeholder="ex: 6110001000011"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
              />
            </div>
          </div>

          <div className="ef-form-grid">
            <div className="ef-field">
              <label className="ef-label">Seuil d&apos;alerte stock faible</label>
              <input
                type="number"
                min="0"
                className="ef-input"
                value={formData.lowStockThreshold}
                onChange={(e) => setFormData({ ...formData, lowStockThreshold: e.target.value })}
              />
            </div>

            <div className="ef-field">
              <label className="ef-label">Image principale (URL ou Upload)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="ef-input"
                  placeholder="https://..."
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                />
                <label className="ef-btn ef-btn-secondary ef-btn-sm" style={{ cursor: 'pointer' }}>
                  {uploadingImage ? '...' : 'Upload'}
                  <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                </label>
              </div>
            </div>
          </div>

          <div className="ef-field">
            <label className="ef-label">Galerie d&apos;images (URLs séparées par des virgules)</label>
            <input
              type="text"
              className="ef-input"
              placeholder="https://.../img1.jpg, https://.../img2.jpg"
              value={formData.galleryText}
              onChange={(e) => setFormData({ ...formData, galleryText: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: 20 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.available}
                onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
              />
              <span>Disponible en boutique</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
              />
              <span>Produit mis en avant (Featured)</span>
            </label>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Supprimer le produit"
        message={`Voulez-vous vraiment supprimer « ${deleteTarget?.name} » ? Cette action est irréversible.`}
        confirmLabel="Supprimer"
        loading={deleting}
      />

      {/* CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Importer des produits depuis un fichier CSV"
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(false)}>Fermer</Button>
            <Button
              variant="primary"
              onClick={handleImportSubmit}
              disabled={importRows.length === 0}
              loading={importing}
            >
              Importer ({importRows.length} ligne{importRows.length > 1 ? 's' : ''})
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p className="text-muted" style={{ fontSize: 13 }}>
            Colonnes attendues : <code>name,price,stockQuantity,categoryName,description,sku,barcode,lowStockThreshold,imageUrl</code>
          </p>
          <input type="file" accept=".csv,text/csv" onChange={handleCsvFileSelect} className="ef-input" />

          {importRows.length > 0 && !importResult && (
            <div className="ef-alert ef-alert-info">
              {importRows.length} ligne(s) détectée(s) et prête(s) pour validation serveur.
            </div>
          )}

          {importResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="ef-alert ef-alert-success">
                Import terminé : {importResult.importedCount} importé(s), {importResult.skippedCount} ignoré(s).
              </div>
              {importResult.errors?.length > 0 && (
                <div className="ef-alert ef-alert-warning" style={{ flexDirection: 'column' }}>
                  <strong>Erreurs détectées :</strong>
                  <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                    {importResult.errors.map((er, i) => (
                      <li key={i}>Ligne {er.row} : {er.message}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default ProductsPage;
